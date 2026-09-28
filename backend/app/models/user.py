from sqlalchemy import Column, String, Boolean, DateTime, Integer, UniqueConstraint
from sqlalchemy.dialects.postgresql import UUID
from datetime import datetime, timezone
import uuid
from app.database import Base

class User(Base):
    __tablename__ = "users"
    # The migrated schema has both the implicit users_email_key constraint and
    # the unique ix_users_email index; declare both so autogenerate matches.
    __table_args__ = (UniqueConstraint("email", name="users_email_key"),)

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    email = Column(String(255), unique=True, nullable=False, index=True)
    hashed_password = Column(String(255), nullable=False)
    display_name = Column(String(255), nullable=True)
    is_active = Column(Boolean, default=True, server_default="true", nullable=False)
    role = Column(String(50), default="user", server_default="user", nullable=False)  # user, admin, guest, smoke
    
    tos_accepted_at = Column(DateTime, nullable=True)

    # Account lifecycle (B3.1): verification, lockout, pending email change
    email_verified_at = Column(DateTime, nullable=True)
    pending_email = Column(String(255), nullable=True)
    failed_login_count = Column(Integer, default=0, nullable=False)
    locked_until = Column(DateTime, nullable=True)
    # Bumped on password change/reset and logout; access tokens carry it as
    # "tv" and are rejected once it moves on (server-side JWT revocation).
    token_version = Column(Integer, default=0, server_default="0", nullable=False)

    created_at = Column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False
    )
    updated_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    def __repr__(self):
        return f"<User(id={self.id}, email={self.email}, role={self.role})>"
