"""initial schema

Revision ID: 0001
Revises:
Create Date: 2026-08-16
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = "0001"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    # profiles.id references auth.users(id) -- the table Supabase Auth owns.
    # No FK constraint is declared here (auth schema isn't visible to a plain
    # migration on every setup); supabase/schema.sql adds it via SQL editor
    # alongside the RLS policies.
    op.create_table(
        "profiles",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("full_name", sa.String(), nullable=False),
        sa.Column("role", sa.String(), nullable=False, server_default="operator"),
        sa.Column("crew_label", sa.String(), nullable=True),
    )

    op.create_table(
        "benches",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("code", sa.String(), nullable=False, unique=True),
        sa.Column("name", sa.String(), nullable=False),
        sa.Column("polygon", sa.JSON(), nullable=False),
        sa.Column("runout_polygon", sa.JSON(), nullable=False),
    )

    op.create_table(
        "sensor_nodes",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("bench_id", sa.Integer(), sa.ForeignKey("benches.id"), nullable=False),
        sa.Column("code", sa.String(), nullable=False),
        sa.Column("kind", sa.String(), nullable=False),
        sa.Column("x", sa.Float(), nullable=False),
        sa.Column("y", sa.Float(), nullable=False),
        sa.Column("health", sa.String(), nullable=False, server_default="online"),
    )

    op.create_table(
        "scenarios",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("bench_id", sa.Integer(), sa.ForeignKey("benches.id"), nullable=False),
        sa.Column("name", sa.String(), nullable=False, server_default="30-day slope failure event"),
        sa.Column("markers", sa.JSON(), nullable=False),
        sa.Column("generated_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )

    op.create_table(
        "scenario_points",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("scenario_id", sa.Integer(), sa.ForeignKey("scenarios.id"), nullable=False),
        sa.Column("t_days", sa.Float(), nullable=False),
        sa.Column("displacement_mm", sa.Float(), nullable=False),
        sa.Column("velocity_mm_per_day", sa.Float(), nullable=False),
        sa.Column("inv_velocity", sa.Float(), nullable=False),
        sa.Column("pore_pressure_kpa", sa.Float(), nullable=False),
        sa.Column("rainfall_mm_24h", sa.Float(), nullable=False),
        sa.Column("ae_events_per_hr", sa.Float(), nullable=False),
        sa.Column("crack_aperture_mm", sa.Float(), nullable=False),
        sa.Column("tier", sa.String(), nullable=False),
        sa.Column("ttf_window_min_low", sa.Float(), nullable=True),
        sa.Column("ttf_window_min_high", sa.Float(), nullable=True),
        sa.Column("confidence", sa.Float(), nullable=True),
        sa.Column("factor_of_safety", sa.Float(), nullable=False),
        sa.Column("p_failure", sa.Float(), nullable=False),
        sa.Column("drivers", sa.JSON(), nullable=False),
        sa.Column("frame_asset", sa.String(), nullable=True),
    )
    op.create_index("ix_scenario_points_scenario_t", "scenario_points", ["scenario_id", "t_days"])

    op.create_table(
        "crew_members",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("name", sa.String(), nullable=False),
        sa.Column("kind", sa.String(), nullable=False, server_default="person"),
        sa.Column("role_label", sa.String(), nullable=False, server_default=""),
        sa.Column("home_bench_id", sa.Integer(), sa.ForeignKey("benches.id"), nullable=False),
    )

    op.create_table(
        "crew_acks",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("crew_member_id", sa.Integer(), sa.ForeignKey("crew_members.id"), nullable=False),
        sa.Column("scenario_id", sa.Integer(), sa.ForeignKey("scenarios.id"), nullable=False),
        sa.Column("run_token", sa.String(), nullable=False),
        sa.Column("acknowledged", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("in_runout", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )
    op.create_index(
        "ix_crew_acks_unique",
        "crew_acks",
        ["crew_member_id", "scenario_id", "run_token"],
        unique=True,
    )

    op.create_table(
        "incidents",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("scenario_id", sa.Integer(), sa.ForeignKey("scenarios.id"), nullable=False),
        sa.Column("run_token", sa.String(), nullable=False),
        sa.Column("t_days", sa.Float(), nullable=False),
        sa.Column("kind", sa.String(), nullable=False),
        sa.Column("message", sa.String(), nullable=False),
        sa.Column("payload", sa.JSON(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )
    op.create_index("ix_incidents_scenario_run", "incidents", ["scenario_id", "run_token"])


def downgrade() -> None:
    op.drop_table("incidents")
    op.drop_table("crew_acks")
    op.drop_table("crew_members")
    op.drop_table("scenario_points")
    op.drop_table("scenarios")
    op.drop_table("sensor_nodes")
    op.drop_table("benches")
    op.drop_table("profiles")
