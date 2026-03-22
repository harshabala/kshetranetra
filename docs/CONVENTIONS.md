# KshetraNetra — Conventions

## Python (Backend)
- Python 3.12+
- FastAPI for all endpoints
- SQLAlchemy 2.0 ORM style (mapped_column)
- Pydantic v2 for request/response schemas
- Alembic for migrations — never modify DB manually
- pytest for testing
- snake_case for functions, variables, files

## TypeScript (Frontend)
- Next.js 14 App Router
- TypeScript strict mode
- Tailwind CSS for styling — use design tokens from `hud-theme.ts`
- PascalCase for components, camelCase for functions/variables
- Functional components only

## Git
- Commit after each completed task
- Conventional commits: `feat:`, `fix:`, `chore:`, `docs:`
- One logical change per commit

## Database
- All tables use UUID primary keys
- Versioned tables include SCD fields: valid_from, valid_to, is_current, source
- Timestamps are always UTC
- Use Alembic for all schema changes
