from fastapi import Depends, HTTPException, status, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from typing import Optional
from sqlalchemy.orm import Session
from app.models.user import User
from app.services.auth_service import AuthService
from app.database import get_db

security = HTTPBearer()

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
    
    if not user.is_active:
        if raise_errors:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="User account is inactive",
            )
        return None
    
    return user

async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db)
) -> User:
    """Get the current authenticated user from JWT token."""
    return _verify_token_and_get_user(credentials.credentials, db, raise_errors=True)

async def get_optional_user(
    request: Request,
    db: Session = Depends(get_db),
) -> Optional[User]:
    """Get the current user if authenticated, otherwise return None."""
    authorization = request.headers.get("Authorization")
    if not authorization:
        return None

    parts = authorization.split(None, 1)
    if len(parts) != 2 or parts[0].lower() != "bearer" or not parts[1]:
        return None

    return _verify_token_and_get_user(parts[1], db, raise_errors=False)

async def get_admin_user(current_user: User = Depends(get_current_user)) -> User:
    """Get the current user and verify they have admin role."""
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required",
        )
    return current_user
