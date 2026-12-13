# Security Policy

## Reporting a vulnerability

Please report security issues privately, not in a public issue or pull request.

- Use GitHub's **[Report a vulnerability](https://github.com/harshabala/kshetranetra/security/advisories/new)**
  form (Security tab → Advisories).
- If that form is not available, open an issue that only asks for a private contact, with no
  details of the problem.
- Include what you found, how to reproduce it, and the commit or version you tested.

This is a personal project maintained by one person. I aim to acknowledge reports within a
week; there is no bug bounty.

## Supported versions

Only the latest commit on `main` is supported. There are no maintained release branches.

## Threat model

- **Self-hosted web app.** A Next.js frontend and a FastAPI backend with Postgres/PostGIS, run
  via Docker Compose or Fly.io by whoever deploys it. There is no hosted public instance.
- **Multi-user with JWT auth.** All `/api/*` routes require a JWT (HttpOnly cookie or Bearer)
  except auth, public share links, presets, health, and read-only settings status. Each user's
  wars are isolated; share links are read-only and revocable.
- **Admin-only provider settings.** LLM, image and video provider keys can only be changed by an
  admin. Keys saved from the UI are stored in Postgres encrypted with `SETTINGS_ENCRYPTION_KEY`.
- **LLM output is untrusted.** Every game-master turn is validated against the Scene schema and
  grounding checks before it is shown; provider base URLs and fetched feeds go through SSRF
  guards that reject private, loopback and metadata addresses.
- **Cost controls.** Per-user and service-wide daily caps and per-minute rate limits bound how
  much a single account can spend on model calls (see the README's *Cost and abuse controls*).
- **Dev guest mode** exists for local development only; the backend refuses to start with
  `DEV_GUEST_MODE=true` in production.

## Known limitations

- **An LLM API key is in public git history.** Commit `bc4052b` added
  `backend/data/llm_runtime_config.json` with a real key; it was removed in `7dc6b69` and the
  file is now gitignored, but history was not rewritten. The key must be treated as compromised
  and revoked at the provider. Details: [`docs/SECRET_ROTATION.md`](docs/SECRET_ROTATION.md).
- **Local dev stores provider keys in plain text** in `backend/data/*_runtime_config.json` unless
  `PERSIST_KEYS_TO_DISK=false`. These files are gitignored; production disables this by default.
- **JWT secret rotation logs everyone out.** There is a single `JWT_SECRET`; dual-key
  verification is not implemented.
- **News/intel ingestion host allow-list is opt-in.** With `INTEL_ALLOWED_SOURCE_HOSTS` empty, any
  public HTTPS host is accepted (private and metadata addresses are still blocked). Set it in
  production.
- **Unverified email accounts can log in** (policy choice); production email also needs
  SPF/DKIM/DMARC configured for `SMTP_FROM`.
- **Share tokens are 12 characters** from `secrets.token_urlsafe`; adequate for read-only links,
  but anyone holding the link can view that war.
- **No end-to-end playthrough with a real model has been recorded yet** (see the README's
  status section), so behaviour under real provider failures is tested with fakes only.
