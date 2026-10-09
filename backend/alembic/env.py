from logging.config import fileConfig

from alembic import context
from sqlalchemy import engine_from_config, pool

from app.config import settings
from app.database import Base
import app.models  # noqa: F401 - ensure all models are registered

config = context.config

if config.config_file_name is not None:
    fileConfig(config.config_file_name)

config.set_main_option("sqlalchemy.url", settings.database_url)

target_metadata = Base.metadata

# PostGIS and its tiger-geocoder/topology extensions create their own tables
# (spatial_ref_sys, loader_variables, addr, edges, ...). They are owned by the
# extensions, not by our models, so autogenerate/`alembic check` must ignore
# them rather than proposing to drop them.
_EXTENSION_SCHEMAS = frozenset({"tiger", "tiger_data", "topology"})
_KNOWN_EXTENSION_TABLES = frozenset({
    "spatial_ref_sys", "topology", "layer",
    "addr", "addrfeat", "bg", "county", "county_lookup", "countysub_lookup",
    "cousub", "direction_lookup", "edges", "faces", "featnames",
    "geocode_settings", "geocode_settings_default", "loader_lookuptables",
    "loader_platform", "loader_variables", "pagc_gaz", "pagc_lex", "pagc_rules",
    "place", "place_lookup", "secondary_unit_lookup", "state", "state_lookup",
    "street_type_lookup", "tabblock", "tabblock20", "tract", "zcta5",
    "zip_lookup", "zip_lookup_all", "zip_lookup_base", "zip_state", "zip_state_loc",
})
_extension_tables: set[str] = set(_KNOWN_EXTENSION_TABLES)


def _load_extension_owned_tables(connection) -> None:
    """Add every relation that an installed extension owns (pg_depend 'e')."""
    if connection.dialect.name != "postgresql":
        return
    rows = connection.exec_driver_sql(
        """
        SELECT c.relname
        FROM pg_depend d
        JOIN pg_class c ON c.oid = d.objid
        WHERE d.classid = 'pg_class'::regclass AND d.deptype = 'e'
        """
    )
    _extension_tables.update(row[0] for row in rows)
    # End the implicit transaction so Alembic opens (and commits) its own;
    # otherwise begin_transaction() would join ours and never commit.
    connection.commit()


def include_name(name, type_, parent_names):
    if type_ == "schema":
        return name not in _EXTENSION_SCHEMAS
    return True


def include_object(obj, name, type_, reflected, compare_to):
    # Only skip objects that exist in the database but not in our models.
    if not reflected or compare_to is not None:
        return True
    if type_ == "table":
        return name not in _extension_tables and obj.schema not in _EXTENSION_SCHEMAS
    table = getattr(obj, "table", None)
    if table is not None and table.name in _extension_tables:
        return False
    return True


def run_migrations_offline() -> None:
    """Run migrations in 'offline' mode."""
    url = config.get_main_option("sqlalchemy.url")
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
        include_name=include_name,
        include_object=include_object,
    )

    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    """Run migrations in 'online' mode."""
    connectable = engine_from_config(
        config.get_section(config.config_ini_section, {}),
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )

    with connectable.connect() as connection:
        _load_extension_owned_tables(connection)
        context.configure(
            connection=connection,
            target_metadata=target_metadata,
            include_name=include_name,
            include_object=include_object,
        )

        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
