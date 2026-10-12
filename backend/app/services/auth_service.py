import jwt
from jwt import InvalidSignatureError, PyJWTError
from passlib.context import CryptContext
from datetime import datetime, timedelta, timezone
import os
from typing import Literal, Optional

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

ActionTokenPurpose = Literal["email_verify", "password_reset", "change_email"]


def _get_jwt_secret() -> str:
    secret = os.getenv("JWT_SECRET")
    if not secret:
        raise RuntimeError(
            "JWT_SECRET environment variable is required. "
            'Generate one with: python -c "import secrets; print(secrets.token_urlsafe(32))"'
        )
    return secret


def _get_previous_jwt_secrets() -> tuple[str, ...]:
    """Retired signing secrets that are still accepted for *verification only*.

    Set ``JWT_SECRET_PREVIOUS`` (comma-separated) while rotating ``JWT_SECRET``
    so sessions signed with the old key stay valid until they expire. New
    tokens are always signed with ``JWT_SECRET``. Remove the variable once
    ``JWT_EXPIRATION_HOURS`` has elapsed. See docs/SECRET_ROTATION.md.
    """
    raw = os.getenv("JWT_SECRET_PREVIOUS", "")
    return tuple(part.strip() for part in raw.split(",") if part.strip())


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
    PREVIOUS_SECRET_KEYS = _get_previous_jwt_secrets()
    EXPIRATION_HOURS = int(os.getenv("JWT_EXPIRATION_HOURS", "24"))

    @staticmethod
    def _decode_signed(token: str) -> dict:
        """Verify a token against the current secret, then any retired secrets."""
        last_error: PyJWTError | None = None
        for key in (AuthService.SECRET_KEY, *AuthService.PREVIOUS_SECRET_KEYS):
            try:
                return jwt.decode(
                    token,
                    key,
                    algorithms=[AuthService.ALGORITHM],
                    options={"require": ["exp", "sub"]},
                )
            except InvalidSignatureError as exc:
                last_error = exc
                continue
        assert last_error is not None
        raise last_error

    @staticmethod
    def hash_password(password: str) -> str:
        """Hash a password using bcrypt."""
        return pwd_context.hash(password)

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
        return pwd_context.identify(hashed_password) is not None

    @staticmethod
    def verify_password(plain_password: str, hashed_password: str) -> bool:
        """Verify a plain password against a hashed password."""
        return pwd_context.verify(plain_password, hashed_password)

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
            payload = AuthService._decode_signed(token)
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
            payload = AuthService._decode_signed(token)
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
