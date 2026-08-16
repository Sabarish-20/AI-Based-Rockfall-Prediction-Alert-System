import uuid

from sqlalchemy import String
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.db.session import Base


class Profile(Base):
    """Mirrors public.profiles — one row per Supabase auth.users id (see supabase/schema.sql)."""

    __tablename__ = "profiles"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True)
    full_name: Mapped[str] = mapped_column(String, nullable=False)
    role: Mapped[str] = mapped_column(String, nullable=False, default="operator")  # operator | safety_officer
    crew_label: Mapped[str | None] = mapped_column(String, nullable=True)
