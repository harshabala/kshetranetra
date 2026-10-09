from fastapi import Depends, HTTPException, status, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from typing import Optional
from sqlalchemy.orm import Session
from app.models.user import User
from app.services.auth_service import AuthService
from app.database import get_db
from app.services.deploy_smoke import SMOKE_ROLE, smoke_role_may_call

security = HTTPBearer(auto_error=False)

def _verify_token_and_get_user(token: str, db: Session, raise_errors: bool = True) -> Optional[User]:
    """Helper to decode token and fetch the user."""
    payload = AuthService.decode_access_token(token)
    
    if payload is None:
        if raise_errors:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid authentication credentials",
                headers={"WWW-Authenticate": "Bearer"},
            )
        return None
    
    user_id: str = payload.get("sub")
    if user_id is None:
        if raise_errors:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid token payload",
                headers={"WWW-Authenticate": "Bearer"},
            )
        return None
    
    user = db.query(User).filter(User.id == user_id).first()
    if user is None:
        if raise_errors:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="User not found",
                headers={"WWW-Authenticate": "Bearer"},
            )
        return None
    
    if not AuthService.token_is_current(payload, user):
        if raise_errors:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Session has been revoked; sign in again",
                headers={"WWW-Authenticate": "Bearer"},
            )
        return None

    if not user.is_active:
        if raise_errors:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="User account is inactive",
            )
        return None
    
    return user

def _extract_token(request: Request, credentials: Optional[HTTPAuthorizationCredentials]) -> Optional[str]:
    """Read JWT from HttpOnly cookie first, then Bearer header (API client compat)."""
    token = request.cookies.get("kshetra_token")
    if token:
        return token
    if credentials:
        return credentials.credentials
    return None


async def get_current_user(
    request: Request,
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security),
    db: Session = Depends(get_db),
) -> User:
    """Get the current authenticated user from cookie or Bearer JWT."""
    token = _extract_token(request, credentials)
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
            headers={"WWW-Authenticate": "Bearer"},
        )
    user = _verify_token_and_get_user(token, db, raise_errors=True)
    if user.role == SMOKE_ROLE and not smoke_role_may_call(request.method, request.url.path):
        # The deploy smoke account is least-privilege: only the smoke checks.
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account may only run deployment smoke checks",
        )
    return user

async def get_optional_user(
    request: Request,
    db: Session = Depends(get_db),
) -> Optional[User]:
    """Get the current user if authenticated, otherwise return None."""
    token = request.cookies.get("kshetra_token")
    if not token:
        authorization = request.headers.get("Authorization")
        if authorization:
            parts = authorization.split(None, 1)
            if len(parts) == 2 and parts[0].lower() == "bearer" and parts[1]:
                token = parts[1]

    if not token:
        return None

    return _verify_token_and_get_user(token, db, raise_errors=False)

async def get_admin_user(current_user: User = Depends(get_current_user)) -> User:
    """Get the current user and verify they have admin role."""
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required",
        )
    return current_user
