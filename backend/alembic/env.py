from logging.config import fileConfig

from alembic import context
from sqlalchemy import engine_from_config, pool

from app.config import settings
from app.database import Base
import app.models  # noqa: F401 - ensure all models are registered

target_metadata = Base.metadata


def include_object(object, name, type_, reflected, compare_to):
    """Ignore PostGIS/extension objects that are not application models.

    The CI PostGIS image ships tiger/geocoder tables (loader_lookuptables,
    addrfeat, pagc_lex, cousub, …). Those names are not in Base.metadata, so
    alembic check must not treat them as pending upgrade operations.
    Columns on application tables remain in the comparison.
    """
    if type_ == "table":
        return name in target_metadata.tables

    parent_table = getattr(object, "table", None)
    if parent_table is not None:
        return parent_table.name in target_metadata.tables
    return True


def _configure_alembic() -> None:
    """Load logging and DB URL when Alembic has established a context."""
    config = context.config
    if config.config_file_name is not None:
        fileConfig(config.config_file_name)
    config.set_main_option("sqlalchemy.url", settings.database_url)


def run_migrations_offline() -> None:
    """Run migrations in 'offline' mode."""
    url = context.config.get_main_option("sqlalchemy.url")
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
        include_object=include_object,
    )

    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    """Run migrations in 'online' mode."""
    config = context.config
    connectable = engine_from_config(
        config.get_section(config.config_ini_section, {}),
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )

    with connectable.connect() as connection:
        context.configure(
            connection=connection,
            target_metadata=target_metadata,
            include_object=include_object,
        )

        with context.begin_transaction():
            context.run_migrations()


if getattr(context, "_proxy", None) is not None:
    _configure_alembic()
    if context.is_offline_mode():
        run_migrations_offline()
    else:
        run_migrations_online()
