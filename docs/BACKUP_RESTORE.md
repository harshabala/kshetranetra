# Database Backup & Restore Runbook

KshetraNetra uses PostgreSQL with PostGIS. Backups are plain SQL dumps (`pg_dump`) compressed with `gzip`. Restores are tested in a **scratch database** so production data is never overwritten accidentally.

## Scripts

| Script | Purpose |
|--------|---------|
| `scripts/backup-db.sh` | Create a timestamped dump in `backups/` |
| `scripts/restore-db.sh` | Restore a dump into a scratch DB and run verification queries |
| `scripts/verify-restore-drill.sh` | Restore to scratch and assert revision plus critical-table counts match the source DB |

Both scripts load credentials from `.env` (`DB_USER`, `DB_PASSWORD`, `DB_NAME`, optional `DB_HOST`/`DB_PORT`). When the Compose `db` service is running, they use `docker compose exec`; otherwise they fall back to local `pg_dump`/`psql`.

## Quick start

```bash
# From repo root, with stack running:
./scripts/backup-db.sh

# Restore drill (scratch DB — safe):
./scripts/restore-db.sh backups/kshetranetra_<timestamp>.sql.gz --force

# Machine-verifiable quarterly drill (preferred):
./scripts/verify-restore-drill.sh backups/kshetranetra_<timestamp>.sql.gz

# Re-run verification only:
./scripts/restore-db.sh --verify-only --force --target-db kshetranetra_restore_drill
```

Make scripts executable once:

```bash
chmod +x scripts/backup-db.sh scripts/restore-db.sh
```

## Backup schedule

### Development / single host (cron)

Run nightly at 02:15 UTC, keep 14 days of dumps:

```cron
15 2 * * * cd /path/to/KshetraNetra && ./scripts/backup-db.sh >> logs/backup.log 2>&1
30 2 * * * find /path/to/KshetraNetra/backups -name '*.sql.gz' -mtime +14 -delete
```

Ensure `.env` is present on the host and `docker compose` can reach the `db` service (or use host `pg_dump` against `DB_HOST`).

### Production

Prefer **managed snapshots** from your cloud provider (RDS, Cloud SQL, etc.) as the primary DR path, plus logical dumps for portability:

1. Enable automated daily snapshots (7–30 day retention per RPO/RTO).
2. Run `backup-db.sh` on a schedule from a bastion or CI job with DB network access.
3. Copy `backups/*.sql.gz` to object storage (S3/GCS) with versioning and encryption.

## Retention policy

| Tier | Retention | Notes |
|------|-----------|--------|
| Local `backups/` | 14 days | Cron `find … -mtime +14` |
| Object storage | 90 days | Lifecycle rules on bucket |
| Managed snapshots | 30 days | Provider default; align with compliance |

Label important dumps before risky changes:

```bash
./scripts/backup-db.sh --label pre-migration
```

## Restore drill (required quarterly)

**Goal:** Prove a backup can be restored and queried in a scratch environment.

1. **Take a fresh backup**
   ```bash
   ./scripts/backup-db.sh
   ```

2. **Restore to scratch DB and assert recovery** (default: `kshetranetra_restore_drill`)
   ```bash
   ./scripts/verify-restore-drill.sh backups/<latest>.sql.gz
   ```

   The drill passes only when it prints `RESTORE_DRILL_ASSERTION=pass`. It
   compares the source and scratch Alembic revision and row counts for
   `countries`, `scenarios`, `simulation_runs`, `game_sessions`, and
   `wargame_turns`; a mismatch exits non-zero.

3. **Verify** — the script prints:
   - PostGIS version
   - `alembic_version`
   - Row counts for core tables (`countries`, `scenarios`, `simulation_runs`)
   - Top tables by approximate row count

4. **Manual spot checks** (optional)
   ```bash
   docker compose exec db psql -U "$DB_USER" -d kshetranetra_restore_drill \
     -c "SELECT id, title FROM scenarios LIMIT 5;"
   ```

5. **Clean up** scratch DB when done:
   ```bash
   docker compose exec db psql -U "$DB_USER" -d postgres \
     -c 'DROP DATABASE IF EXISTS kshetranetra_restore_drill;'
   ```

6. **Record** the drill date, backup filename, and verification output in your ops log or incident tracker.

### Done-when criteria

- [ ] Backup file is non-empty and named with UTC timestamp
- [ ] Restore completes without `ON_ERROR_STOP` failures
- [ ] `alembic_version` matches production at backup time
- [ ] Core table counts match production (within concurrent-write tolerance)
- [ ] `verify-restore-drill.sh` printed `RESTORE_DRILL_ASSERTION=pass`

## Production restore (incident)

> **Warning:** Restoring over the live database destroys current data. Take a fresh backup first and announce a maintenance window.

1. Stop writers: scale backend to 0 or enable maintenance mode.
2. Backup current state: `./scripts/backup-db.sh --label pre-incident-restore`
3. Restore into production **only** with explicit intent:
   ```bash
   ./scripts/restore-db.sh backups/<file>.sql.gz \
     --target-db kshetranetra \
     --force
   ```
4. Run verification queries against production DB.
5. Restart backend; smoke-test `/api/health` and a read-heavy endpoint.
6. Document root cause and restore time in postmortem.

For managed Postgres, you may instead **promote a snapshot** or use point-in-time recovery; keep logical dumps as a secondary path.

## Troubleshooting

| Symptom | Likely cause | Fix |
|---------|--------------|-----|
| `pg_dump not found` | DB container down, no local client | `docker compose up -d db` |
| Empty backup file | Wrong credentials or DB name | Check `.env`, `docker compose logs db` |
| `permission denied` on restore | Dump includes roles you lack | Scripts use `--no-owner --no-acl` on dump |
| PostGIS errors after restore | Extension missing | Dump should include `CREATE EXTENSION postgis`; re-run `alembic upgrade head` if needed |
| Refused production restore | Safety guard | Use `--target-db` for drills; `--force` only for real incidents |

## Related

- Schema reference: `docs/DATABASE_SCHEMA.md`
- Deploy / ops: `docs/DEPLOY.md`, `docs/LAUNCH_READINESS.md` (task 5.1)
