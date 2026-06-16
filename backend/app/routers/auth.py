import json
import os
from datetime import datetime

import bcrypt
from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy.orm import Session
from app.config import is_dev_guest_mode_enabled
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
)
from app.services.auth_service import AuthService
from app.services.audit import record_audit
from app.services.user_data_service import build_user_export, delete_user_and_data
from app.dependencies.auth import get_current_user

router = APIRouter(prefix="/api/auth", tags=["auth"])

DEV_GUEST_EMAIL = "guest@local.dev"

AUTH_COOKIE_NAME = "kshetra_token"
AUTH_COOKIE_MAX_AGE = 86400 * 7


def _set_auth_cookie(response: Response, access_token: str) -> None:
    response.set_cookie(
        key=AUTH_COOKIE_NAME,
        value=access_token,
        httponly=True,
        secure=os.getenv("ENVIRONMENT") == "production",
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
    access_token = AuthService.create_access_token(str(new_user.id), new_user.email)
    _set_auth_cookie(response, access_token)

    record_audit(
        db,
        action="auth.register",
        user_id=str(new_user.id),
        detail={"email": new_user.email},
        request=request,
    )

    return TokenResponse(
        access_token=access_token,
        user_id=str(new_user.id),
        email=new_user.email,
        role=new_user.role,
    )

def _get_or_create_dev_guest_user(db: Session) -> User:
    user = db.query(User).filter(User.email == DEV_GUEST_EMAIL).first()
    if user:
        return user

    # Guest accounts are JWT-only; use bcrypt directly (passlib+bcrypt 4.x can fail in Docker).
    guest_hash = bcrypt.hashpw(b"guest-dev-local", bcrypt.gensalt()).decode("utf-8")
    user = User(
        email=DEV_GUEST_EMAIL,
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

    user = _get_or_create_dev_guest_user(db)
    access_token = AuthService.create_access_token(str(user.id), user.email)
    _set_auth_cookie(response, access_token)

    return TokenResponse(
        access_token=access_token,
        user_id=str(user.id),
        email=user.email,
        role=user.role,
    )


@router.post("/login", response_model=TokenResponse)
async def login(credentials: UserLogin, response: Response, request: Request, db: Session = Depends(get_db)):
    """Login user with email and password."""
    user = db.query(User).filter(User.email == credentials.email).first()

    if not user or not AuthService.verify_password(credentials.password, user.hashed_password):
        record_audit(
            db,
            action="auth.login_failed",
            user_id=user.id if user else None,
            detail={"email": credentials.email},
            request=request,
        )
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

    access_token = AuthService.create_access_token(str(user.id), user.email)
    _set_auth_cookie(response, access_token)

    record_audit(
        db,
        action="auth.login",
        user_id=str(user.id),
        detail={"email": user.email},
        request=request,
    )

    return TokenResponse(
        access_token=access_token,
        user_id=str(user.id),
        email=user.email,
        role=user.role,
    )


@router.post("/logout")
async def logout(response: Response):
    """Clear the HttpOnly auth cookie."""
    response.delete_cookie(AUTH_COOKIE_NAME, path="/")
    return {"message": "Logged out successfully"}


@router.get("/me", response_model=CurrentUserResponse)
async def get_current_user_info(current_user: User = Depends(get_current_user)):
    """Get current authenticated user's information."""
    return CurrentUserResponse(
        id=str(current_user.id),
        email=current_user.email,
        display_name=current_user.display_name,
        is_active=current_user.is_active,
        role=current_user.role
    )

@router.post("/change-password", response_model=dict)
async def change_password(
    password_data: ChangePasswordRequest,
    request: Request,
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
    db.commit()

    record_audit(
        db,
        action="auth.password_change",
        user_id=str(current_user.id),
        detail={"email": current_user.email},
        request=request,
    )

    return {"message": "Password changed successfully"}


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
