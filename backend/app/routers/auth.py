import json
import os
import secrets
from datetime import datetime, timedelta, timezone

import bcrypt
from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy.orm import Session
from app.config import is_dev_guest_mode_enabled, settings as app_settings
from app.database import get_db
from app.models.user import User
from app.schemas.auth import (
    UserCreate,
    UserLogin,
    TokenResponse,
    UserResponse,
    ChangePasswordRequest,
    CurrentUserResponse,
    DeleteAccountRequest,
    VerifyEmailRequest,
    ForgotPasswordRequest,
    ResetPasswordRequest,
    ChangeEmailRequest,
)
from app.services import ws_tickets
from app.services.auth_service import AuthService
from app.services.audit import record_audit
from app.services.email import (
    send_change_email_verification,
    send_password_reset_email,
    send_verification_email,
)
from app.services.user_data_service import build_user_export, delete_user_and_data
from app.dependencies.auth import get_current_user, get_optional_user

router = APIRouter(prefix="/api/auth", tags=["auth"])

DEV_GUEST_EMAIL_PREFIX = "guest-"
DEV_GUEST_EMAIL_DOMAIN = "local.dev"

AUTH_COOKIE_NAME = "kshetra_token"
AUTH_COOKIE_MAX_AGE = 86400 * 7

# Login lockout — override via env for staging tuning.
LOGIN_LOCKOUT_MAX_ATTEMPTS = int(os.getenv("LOGIN_LOCKOUT_MAX_ATTEMPTS", "5"))
LOGIN_LOCKOUT_MINUTES = int(os.getenv("LOGIN_LOCKOUT_MINUTES", "15"))

# Policy: unverified users MAY log in; the frontend prompts them to verify (launch-friendly).
# To block unverified logins, raise 403 before issuing a token in the login handler.


_DUMMY_PASSWORD_HASH: str | None = None


def _dummy_password_hash() -> str:
    global _DUMMY_PASSWORD_HASH
    if _DUMMY_PASSWORD_HASH is None or not AuthService.hash_identifies(_DUMMY_PASSWORD_HASH):
        _DUMMY_PASSWORD_HASH = AuthService.hash_password(secrets.token_urlsafe(16))
    return _DUMMY_PASSWORD_HASH


def _utcnow() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


def _user_email_verified(user: User) -> bool:
    return user.email_verified_at is not None


def _token_response(user: User, access_token: str) -> TokenResponse:
    return TokenResponse(
        access_token=access_token,
        user_id=str(user.id),
        email=user.email,
        role=user.role,
        email_verified=_user_email_verified(user),
    )


def _current_user_response(user: User) -> CurrentUserResponse:
    return CurrentUserResponse(
        id=str(user.id),
        email=user.email,
        display_name=user.display_name,
        is_active=user.is_active,
        role=user.role,
        email_verified=_user_email_verified(user),
        pending_email=user.pending_email,
    )


def _is_account_locked(user: User) -> bool:
    if user.locked_until is None:
        return False
    return user.locked_until > _utcnow()


def _lockout_message(user: User) -> str:
    if user.locked_until:
        return (
            f"Account temporarily locked due to too many failed login attempts. "
            f"Try again after {user.locked_until.isoformat()} UTC."
        )
    return "Account temporarily locked due to too many failed login attempts."


def _record_failed_login(db: Session, user: User | None, email: str, request: Request) -> None:
    if user is None:
        record_audit(
            db,
            action="auth.login_failed",
            user_id=None,
            detail={"email": email},
            request=request,
        )
        return

    user.failed_login_count = (user.failed_login_count or 0) + 1
    if user.failed_login_count >= LOGIN_LOCKOUT_MAX_ATTEMPTS:
        user.locked_until = _utcnow() + timedelta(minutes=LOGIN_LOCKOUT_MINUTES)
        db.commit()
        record_audit(
            db,
            action="auth.account_locked",
            user_id=str(user.id),
            detail={"email": email, "failed_attempts": user.failed_login_count},
            request=request,
        )
    else:
        db.commit()
        record_audit(
            db,
            action="auth.login_failed",
            user_id=str(user.id),
            detail={"email": email},
            request=request,
        )


def _reset_login_failures(db: Session, user: User) -> None:
    if user.failed_login_count or user.locked_until:
        user.failed_login_count = 0
        user.locked_until = None
        db.commit()


def _issue_verification_email(user: User) -> None:
    token = AuthService.create_action_token(
        str(user.id), user.email, "email_verify"
    )
    send_verification_email(user.email, token)


def _set_auth_cookie(response: Response, access_token: str) -> None:
    response.set_cookie(
        key=AUTH_COOKIE_NAME,
        value=access_token,
        httponly=True,
        secure=app_settings.environment == "production",
        samesite="lax",
        max_age=AUTH_COOKIE_MAX_AGE,
        path="/",
    )

@router.post("/register", response_model=TokenResponse)
async def register(user_data: UserCreate, response: Response, request: Request, db: Session = Depends(get_db)):
    """Register a new user."""
    # Check if user already exists
    existing_user = db.query(User).filter(User.email == user_data.email).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )
    
    if not user_data.accept_terms:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You must accept the Terms of Service",
        )

    # Create new user
    hashed_password = AuthService.hash_password(user_data.password)
    new_user = User(
        email=user_data.email,
        hashed_password=hashed_password,
        display_name=user_data.display_name,
        role="user",
        tos_accepted_at=datetime.utcnow(),
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    
    # Generate JWT token
    access_token = AuthService.create_access_token(
        str(new_user.id), new_user.email, token_version=new_user.token_version or 0
    )
    _set_auth_cookie(response, access_token)

    record_audit(
        db,
        action="auth.register",
        user_id=str(new_user.id),
        detail={"email": new_user.email},
        request=request,
    )

    _issue_verification_email(new_user)

    return _token_response(new_user, access_token)

def _create_dev_guest_user(db: Session) -> User:
    """Create an isolated, password-less guest identity for one browser.

    Every guest gets its own user row so guests can never read or modify each
    other's wars through the normal ownership checks. The stored hash is for a
    random secret that is never disclosed, and ``/login`` refuses guest
    accounts outright, so a guest identity can only be used via its JWT.
    """
    unusable_secret = secrets.token_urlsafe(32).encode("ascii")
    # Guest accounts are JWT-only; use bcrypt directly (passlib+bcrypt 4.x can fail in Docker).
    guest_hash = bcrypt.hashpw(unusable_secret, bcrypt.gensalt()).decode("utf-8")
    user = User(
        email=f"{DEV_GUEST_EMAIL_PREFIX}{secrets.token_hex(8)}@{DEV_GUEST_EMAIL_DOMAIN}",
        hashed_password=guest_hash,
        display_name="Guest Analyst",
        role="guest",
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@router.post("/dev-guest", response_model=TokenResponse)
async def dev_guest_login(response: Response, db: Session = Depends(get_db)):
    """Issue a real JWT for local guest War Room sessions (development only)."""
    if not is_dev_guest_mode_enabled():
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Dev guest mode is disabled",
        )

    user = _create_dev_guest_user(db)
    access_token = AuthService.create_access_token(
        str(user.id), user.email, token_version=user.token_version or 0
    )
    _set_auth_cookie(response, access_token)

    return _token_response(user, access_token)


@router.post("/login", response_model=TokenResponse)
async def login(credentials: UserLogin, response: Response, request: Request, db: Session = Depends(get_db)):
    """Login user with email and password."""
    user = db.query(User).filter(User.email == credentials.email).first()

    if user and user.role == "guest":
        # Guest identities are JWT-only and never accept password logins.
        _record_failed_login(db, None, credentials.email, request)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password"
        )

    if user and _is_account_locked(user):
        record_audit(
            db,
            action="auth.login_failed",
            user_id=str(user.id),
            detail={"email": credentials.email, "reason": "locked"},
            request=request,
        )
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=_lockout_message(user),
        )

    if user is None:
        # Spend the same hashing work as a real check so response timing does
        # not reveal whether an email is registered.
        AuthService.verify_password(credentials.password, _dummy_password_hash())
    if not user or not AuthService.verify_password(credentials.password, user.hashed_password):
        _record_failed_login(db, user, credentials.email, request)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password"
        )

    if not user.is_active:
        record_audit(
            db,
            action="auth.login_failed",
            user_id=str(user.id),
            detail={"email": credentials.email, "reason": "inactive"},
            request=request,
        )
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is inactive"
        )

    _reset_login_failures(db, user)

    access_token = AuthService.create_access_token(
        str(user.id), user.email, token_version=user.token_version or 0
    )
    _set_auth_cookie(response, access_token)

    record_audit(
        db,
        action="auth.login",
        user_id=str(user.id),
        detail={"email": user.email},
        request=request,
    )

    return _token_response(user, access_token)


@router.post("/logout")
async def logout(
    response: Response,
    db: Session = Depends(get_db),
    current_user: User | None = Depends(get_optional_user),
):
    """Clear the auth cookie and revoke outstanding access tokens.

    JWTs are otherwise valid until expiry, and the frontend also keeps one in
    localStorage for WebSocket auth; bumping token_version makes logout
    effective server-side (it signs the account out on every device).
    """
    if current_user is not None:
        current_user.token_version = (current_user.token_version or 0) + 1
        db.commit()
    response.delete_cookie(AUTH_COOKIE_NAME, path="/")
    return {"message": "Logged out successfully"}


@router.post("/ws-ticket")
async def issue_websocket_ticket(current_user: User = Depends(get_current_user)):
    """Single-use, 30-second ticket for opening one authenticated WebSocket."""
    try:
        ticket = await ws_tickets.issue(str(current_user.id), current_user.token_version or 0)
    except ws_tickets.TicketStoreUnavailable as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="WebSocket tickets are temporarily unavailable",
            headers={"Retry-After": "5"},
        ) from exc
    return {"ticket": ticket, "expires_in": ws_tickets.TICKET_TTL_SECONDS}


@router.get("/me", response_model=CurrentUserResponse)
async def get_current_user_info(current_user: User = Depends(get_current_user)):
    """Get current authenticated user's information."""
    return _current_user_response(current_user)


@router.post("/verify-email")
async def verify_email(
    body: VerifyEmailRequest,
    request: Request,
    db: Session = Depends(get_db),
):
    """Verify email from a signed token (initial signup or pending email change)."""
    payload = AuthService.decode_action_token(body.token, "email_verify")
    purpose = "email_verify"
    if payload is None:
        payload = AuthService.decode_action_token(body.token, "change_email")
        purpose = "change_email"

    if payload is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired verification link",
        )

    user = db.query(User).filter(User.id == payload["sub"]).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired verification link",
        )

    if purpose == "change_email":
        new_email = payload.get("new_email")
        if not new_email or user.pending_email != new_email:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid or expired verification link",
            )
        existing = db.query(User).filter(User.email == new_email).first()
        if existing and existing.id != user.id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email address is already in use",
            )
        old_email = user.email
        user.email = new_email
        user.pending_email = None
        user.email_verified_at = _utcnow()
        db.commit()
        record_audit(
            db,
            action="auth.email_changed",
            user_id=str(user.id),
            detail={"old_email": old_email, "new_email": new_email},
            request=request,
        )
        return {"message": "Email address updated and verified"}

    if payload.get("email") != user.email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired verification link",
        )

    if user.email_verified_at is None:
        user.email_verified_at = _utcnow()
        db.commit()
        record_audit(
            db,
            action="auth.email_verified",
            user_id=str(user.id),
            detail={"email": user.email},
            request=request,
        )

    return {"message": "Email verified successfully"}


@router.post("/resend-verification")
async def resend_verification(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Resend verification email to the current or pending address."""
    if _user_email_verified(current_user) and not current_user.pending_email:
        return {"message": "Email is already verified"}

    if current_user.pending_email:
        token = AuthService.create_action_token(
            str(current_user.id),
            current_user.pending_email,
            "change_email",
            extra_claims={"new_email": current_user.pending_email},
        )
        send_change_email_verification(current_user.pending_email, token)
        target = current_user.pending_email
    else:
        token = AuthService.create_action_token(
            str(current_user.id), current_user.email, "email_verify"
        )
        send_verification_email(current_user.email, token)
        target = current_user.email

    record_audit(
        db,
        action="auth.verification_resent",
        user_id=str(current_user.id),
        detail={"email": target},
        request=request,
    )
    return {"message": "Verification email sent"}


@router.post("/forgot-password")
async def forgot_password(
    body: ForgotPasswordRequest,
    request: Request,
    db: Session = Depends(get_db),
):
    """Request a password reset link (always returns the same message)."""
    user = db.query(User).filter(User.email == body.email).first()
    if user and user.is_active and user.role not in ("guest",):
        token = AuthService.create_action_token(
            str(user.id), user.email, "password_reset"
        )
        send_password_reset_email(user.email, token)
        record_audit(
            db,
            action="auth.password_reset_requested",
            user_id=str(user.id),
            detail={"email": user.email},
            request=request,
        )

    return {
        "message": "If an account exists for that email, a password reset link has been sent."
    }


@router.post("/reset-password")
async def reset_password(
    body: ResetPasswordRequest,
    request: Request,
    db: Session = Depends(get_db),
):
    """Reset password using a signed token from the reset email."""
    payload = AuthService.decode_action_token(body.token, "password_reset")
    if payload is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired reset link",
        )

    user = db.query(User).filter(User.id == payload["sub"]).first()
    if not user or payload.get("email") != user.email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired reset link",
        )

    user.hashed_password = AuthService.hash_password(body.new_password)
    user.failed_login_count = 0
    user.locked_until = None
    # Revoke every access token issued before the reset.
    user.token_version = (user.token_version or 0) + 1
    db.commit()

    record_audit(
        db,
        action="auth.password_reset",
        user_id=str(user.id),
        detail={"email": user.email},
        request=request,
    )
    return {"message": "Password reset successfully"}


@router.post("/change-email")
async def change_email(
    body: ChangeEmailRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Start email change — sends verification to the new address."""
    if body.new_email.lower() == current_user.email.lower():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New email must differ from your current email",
        )

    existing = db.query(User).filter(User.email == body.new_email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email address is already in use",
        )

    current_user.pending_email = body.new_email
    db.commit()

    token = AuthService.create_action_token(
        str(current_user.id),
        body.new_email,
        "change_email",
        extra_claims={"new_email": body.new_email},
    )
    send_change_email_verification(body.new_email, token)

    record_audit(
        db,
        action="auth.change_email_requested",
        user_id=str(current_user.id),
        detail={"pending_email": body.new_email},
        request=request,
    )
    return {
        "message": "Verification email sent to the new address",
        "pending_email": body.new_email,
    }

@router.post("/change-password", response_model=dict)
async def change_password(
    password_data: ChangePasswordRequest,
    request: Request,
    response: Response,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Change the current user's password."""
    if not AuthService.verify_password(password_data.current_password, current_user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Current password is incorrect"
        )

    new_hashed_password = AuthService.hash_password(password_data.new_password)
    current_user.hashed_password = new_hashed_password
    # Revoke tokens held by other devices; re-issue one for this session.
    current_user.token_version = (current_user.token_version or 0) + 1
    db.commit()
    access_token = AuthService.create_access_token(
        str(current_user.id),
        current_user.email,
        token_version=current_user.token_version,
    )
    _set_auth_cookie(response, access_token)

    record_audit(
        db,
        action="auth.password_change",
        user_id=str(current_user.id),
        detail={"email": current_user.email},
        request=request,
    )

    return {"message": "Password changed successfully", "access_token": access_token}


@router.get("/export")
async def export_user_data(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Export the authenticated user's personal data as a JSON attachment."""
    export_payload = build_user_export(db, current_user)
    filename = f"kshetranetra-data-export-{current_user.id}.json"
    content = json.dumps(export_payload, indent=2, default=str)

    record_audit(
        db,
        action="account.export",
        user_id=str(current_user.id),
        detail={"email": current_user.email},
        request=request,
    )

    return Response(
        content=content,
        media_type="application/json",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.delete("/account")
async def delete_account(
    body: DeleteAccountRequest,
    response: Response,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Delete the authenticated user's account and all associated personal data."""
    if current_user.role in ("admin", "guest"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account type cannot be deleted through self-service",
        )

    if not AuthService.verify_password(body.password, current_user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Password is incorrect",
        )

    user_id = str(current_user.id)
    user_email = current_user.email

    # Record the audit entry before deleting (user row is gone after delete_user_and_data).
    record_audit(
        db,
        action="account.delete",
        user_id=user_id,
        detail={"email": user_email},
        request=request,
    )

    delete_user_and_data(db, current_user)
    response.delete_cookie(AUTH_COOKIE_NAME, path="/")
    return {"message": "Account deleted successfully", "user_id": user_id}
