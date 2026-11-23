import bcrypt
from datetime import datetime, timedelta, timezone
import os
from typing import Literal, Optional

import jwt
from jwt import PyJWTError

ActionTokenPurpose = Literal["email_verify", "password_reset", "change_email"]


def _get_jwt_secret() -> str:
    secret = os.getenv("JWT_SECRET")
    if not secret:
        raise RuntimeError(
            "JWT_SECRET environment variable is required. "
            'Generate one with: python -c "import secrets; print(secrets.token_urlsafe(32))"'
        )
    return secret


# Only symmetric HMAC algorithms are accepted. Decoding always passes this
# explicit single-algorithm list, so "alg: none" and algorithm-confusion
# tokens (e.g. RS256 headers, or another HMAC size) are rejected.
ALLOWED_JWT_ALGORITHMS = frozenset({"HS256", "HS384", "HS512"})


def _get_jwt_algorithm() -> str:
    algorithm = os.getenv("JWT_ALGORITHM", "HS256").strip().upper()
    if algorithm not in ALLOWED_JWT_ALGORITHMS:
        raise RuntimeError(
            f"JWT_ALGORITHM must be one of {', '.join(sorted(ALLOWED_JWT_ALGORITHMS))}"
        )
    return algorithm


class AuthService:
    SECRET_KEY = _get_jwt_secret()
    ALGORITHM = _get_jwt_algorithm()
    EXPIRATION_HOURS = int(os.getenv("JWT_EXPIRATION_HOURS", "24"))

    @staticmethod
    def hash_password(password: str) -> str:
        """Hash a password using bcrypt."""
        pwd_bytes = password.encode("utf-8")
        if len(pwd_bytes) > 72:
            pwd_bytes = pwd_bytes[:72]
        return bcrypt.hashpw(pwd_bytes, bcrypt.gensalt()).decode("utf-8")

    @staticmethod
    def token_is_current(payload: dict, user) -> bool:
        """False once the user's token_version has moved past the token's."""
        try:
            token_version = int(payload.get("tv", 0) or 0)
        except (TypeError, ValueError):
            return False
        return token_version == int(getattr(user, "token_version", 0) or 0)

    @staticmethod
    def hash_identifies(hashed_password: str) -> bool:
        """Return True when the active password context can verify this hash."""
        if not isinstance(hashed_password, str):
            return False
        return hashed_password.startswith(("$2a$", "$2b$", "$2y$"))

    @staticmethod
    def verify_password(plain_password: str, hashed_password: str) -> bool:
        """Verify a plain password against a hashed password."""
        if not hashed_password or not isinstance(hashed_password, str):
            return False
        pwd_bytes = plain_password.encode("utf-8")
        if len(pwd_bytes) > 72:
            pwd_bytes = pwd_bytes[:72]
        try:
            return bcrypt.checkpw(pwd_bytes, hashed_password.encode("utf-8"))
        except (ValueError, TypeError):
            return False

    @staticmethod
    def create_access_token(
        user_id: str,
        email: str,
        expires_delta: Optional[timedelta] = None,
        token_version: int = 0,
    ) -> str:
        """Create a JWT access token bound to the user's current token_version."""
        if expires_delta is None:
            expires_delta = timedelta(hours=AuthService.EXPIRATION_HOURS)

        expire = datetime.now(timezone.utc) + expires_delta
        to_encode = {
            "sub": str(user_id),
            "email": email,
            "exp": expire,
            "iat": datetime.now(timezone.utc),
            "tv": int(token_version or 0),
        }
        encoded_jwt = jwt.encode(
            to_encode, AuthService.SECRET_KEY, algorithm=AuthService.ALGORITHM
        )
        return encoded_jwt

    @staticmethod
    def decode_access_token(token: str) -> Optional[dict]:
        """Decode a JWT access token."""
        try:
            payload = jwt.decode(
                token,
                AuthService.SECRET_KEY,
                algorithms=[AuthService.ALGORITHM],
                options={"require": ["exp", "sub"]},
            )
            if payload.get("purpose"):
                return None
            return payload
        except PyJWTError:
            return None

    @staticmethod
    def create_action_token(
        user_id: str,
        email: str,
        purpose: ActionTokenPurpose,
        *,
        expires_delta: Optional[timedelta] = None,
        extra_claims: Optional[dict] = None,
    ) -> str:
        """Create a signed, expiring token for email verify / password reset / change email."""
        if expires_delta is None:
            if purpose == "password_reset":
                hours = int(os.getenv("PASSWORD_RESET_EXPIRY_HOURS", "1"))
            else:
                hours = int(os.getenv("EMAIL_VERIFY_EXPIRY_HOURS", "24"))
            expires_delta = timedelta(hours=hours)

        expire = datetime.now(timezone.utc) + expires_delta
        to_encode: dict = {
            "sub": str(user_id),
            "email": email,
            "purpose": purpose,
            "exp": expire,
        }
        if extra_claims:
            to_encode.update(extra_claims)
        return jwt.encode(
            to_encode, AuthService.SECRET_KEY, algorithm=AuthService.ALGORITHM
        )

    @staticmethod
    def decode_action_token(
        token: str, expected_purpose: ActionTokenPurpose
    ) -> Optional[dict]:
        """Decode and validate a purpose-scoped action token."""
        try:
            payload = jwt.decode(
                token,
                AuthService.SECRET_KEY,
                algorithms=[AuthService.ALGORITHM],
                options={"require": ["exp", "sub"]},
            )
            if payload.get("purpose") != expected_purpose:
                return None
            if not payload.get("sub") or not payload.get("email"):
                return None
            return payload
        except PyJWTError:
            return None

    @staticmethod
    def is_email_verified(user) -> bool:
        return user.email_verified_at is not None
