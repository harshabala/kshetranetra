# Docker Optimization Review

Current Dockerfiles build the frontend and backend in standard linear instructions. To improve build times, reduce image bloat, and improve security, the following multi-stage build optimizations should be adopted for production environments.

## 1. Frontend (Next.js) Multi-stage Strategy
The current React/Next.js build leaves source maps, `devDependencies`, and raw assets in the final container, creating an image over >1GB.

### Proposed Architecture:
*   **Stage 1: `deps` (Alpine Node):** Run `npm ci` based purely on `package.json` and `package-lock.json` caching.
*   **Stage 2: `builder`:** Copy the fully resolved `node_modules`, the raw source code, and execute `npm run build`.
*   **Stage 3: `runner`:** Use a distroless or ultra-minimal Alpine image. Copy **only** the `.next/standalone` directory, the `.next/static` folder, and `public/`.
*   **Impact:** Reduces the final production container from ~1.2GB down to ~150MB.

## 2. Backend (FastAPI / Python) Multi-stage Strategy
The current backend Dockerfile installs the `virtualenv`, `gcc`, `libpq-dev`, and pip wheels directly into the runtime context.

### Proposed Architecture:
*   **Stage 1: `builder` (Python Slim):** Install heavy compilation targets like `build-essential` and `libpq-dev`. Create the python virtual environment. Execute `pip install -r requirements.txt`. This builds the wheel archives but is heavy.
*   **Stage 2: `runtime` (Python Slim):** Start fresh. Copy **only** the `/opt/venv` constructed in the builder stage. Set `PATH="/opt/venv/bin:$PATH"`.
*   **Impact:** Strips unneeded build tools (gcc, make) from the resulting container, vastly shrinking the attack surface area and removing hundreds of megabytes of OS tooling.

## 3. General `docker-compose.yml` Optimizations
*   **Healthchecks:** Ensure `postgres` uses `pg_isready` check before dependent services boot.
*   **Volumes:** Bind mount `.next/cache` during local development to speed up Webpack hot-reloading. 
*   **Networks:** Separate `db_net` (Postgres, Backend) from `web_net` (Frontend, Backend) so the frontend cannot ping the database directly.
