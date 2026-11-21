# Cloudflare Deployment Plan — KshetraNetra

Comprehensive production deployment architecture and runbook for running KshetraNetra on the Cloudflare Developer Platform.

---

## 1. Architecture Overview

KshetraNetra's hybrid architecture pairs a Next.js 15 App Router frontend with a high-performance FastAPI/SQLAlchemy simulation backend. Deploying on Cloudflare delivers sub-50ms worldwide edge delivery, built-in DDoS protection, and zero cross-origin CORS overhead when unified under a single domain zone.

```
                           +---------------------------+
                           |     Client / Browser      |
                           +-------------+-------------+
                                         |
                                         v
                         +-------------------------------+
                         |   Cloudflare Edge Network     |
                         |      (kshetranetra.org)       |
                         +---------------+---------------+
                                         |
                +------------------------+------------------------+
                |                                                 |
                v (Path: /*)                                      v (Path: /api/*, /ws/*)
    +-----------------------+                         +-----------------------+
    |   Cloudflare Pages    |                         |   Cloudflare Worker   |
    | (Next.js 15 Frontend) |                         |    (Edge Gateway)     |
    +-----------------------+                         +-----------+-----------+
                |                                                 |
                v                                                 v
    +-----------------------+                         +-----------------------+
    | Edge Assets & Caching |                         | Cloudflare Tunnel     |
    | (Static HTML/JS/CSS)  |                         | (cloudflared / mTLS)  |
    +-----------------------+                         +-----------+-----------+
                                                                  |
                                                                  v
                                                      +-----------------------+
                                                      |  Backend Container    |
                                                      |  (FastAPI + SQLite/   |
                                                      |   PostgreSQL + Celery)|
                                                      +-----------------------+
```

### Component Breakdown
1. **Frontend**: Cloudflare Pages serving statically pre-rendered routes (Codex catalogs, documentation, landing pages) with client-side interactive React components (War Room, Turn adjudication, Hex map).
2. **Edge Gateway**: Cloudflare Worker acting as reverse-proxy and edge router, routing `/api/*` and WebSocket tickets `/ws/*` securely to the backend origin.
3. **Data & Storage at the Edge**:
   - **Cloudflare R2**: High-resolution satellite tiles, scenario asset bundles, and downloadable AAR dossiers (S3-compatible, zero egress fees).
   - **Cloudflare KV**: Scenario metadata and read-heavy Codex entity definitions cached across 300+ edge locations.
   - **Cloudflare D1** *(Optional Edge Persistence)*: Global SQLite read-replicas for public shared game replays.

---

## 2. Prerequisites & Setup

### Required Tools
- Node.js 20+ and npm 10+
- Python 3.12+ and virtualenv
- Wrangler CLI: `npm install -g wrangler` or `npx wrangler`
- Cloudflare Account with an active domain zone

### Authentication
```bash
# Log in to Cloudflare via browser OAuth
npx wrangler login

# Verify active account
npx wrangler whoami
```

---

## 3. Frontend Deployment (Cloudflare Pages)

### Configuration: `frontend/wrangler.toml`
Create `frontend/wrangler.toml` for Pages project management:

```toml
name = "kshetranetra-web"
compatibility_date = "2026-11-20"
compatibility_flags = ["nodejs_compat"]
pages_build_output_dir = ".next"

[vars]
NEXT_PUBLIC_API_URL = "/api"
NEXT_PUBLIC_WS_URL = "wss://kshetranetra.org/ws"
NEXT_PUBLIC_APP_ENV = "production"
```

### Static Build & Export Command
In `frontend/package.json`, configure the build script:
```bash
# Production Pages build
npm run build
```

### Deploying via Direct Upload or Git Integration
```bash
# Direct CLI deployment
cd frontend
npx wrangler pages deploy .next --project-name=kshetranetra-web
```

For continuous deployment, connect the GitHub repository in Cloudflare Dashboard:
- **Build command**: `cd frontend && npm install && npm run build`
- **Build output directory**: `frontend/.next`
- **Root directory**: `frontend`

---

## 4. Edge Routing & Zero-CORS Unified Domain

Running both the frontend and backend under a single apex/subdomain eliminates cross-origin preflight requests (`OPTIONS`), saving 100-300ms of latency per wargame turn.

### Gateway Worker: `edge-gateway/src/index.ts`
A lightweight gateway Worker dispatches requests based on path:

```typescript
export interface Env {
  BACKEND_ORIGIN: string; // e.g. "https://backend-internal.kshetranetra.org"
  AUTH_SECRET: string;
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    // 1. WebSocket Upgrade for Live Wargame Sessions
    if (url.pathname.startsWith('/ws')) {
      const upgradeHeader = request.headers.get('Upgrade');
      if (upgradeHeader === 'websocket') {
        const backendWsUrl = new URL(url.pathname + url.search, env.BACKEND_ORIGIN.replace('http', 'ws'));
        return fetch(backendWsUrl.toString(), {
          headers: request.headers,
        });
      }
    }

    // 2. API Proxy with Edge Security Headers
    if (url.pathname.startsWith('/api')) {
      const targetUrl = new URL(url.pathname + url.search, env.BACKEND_ORIGIN);
      const modifiedRequest = new Request(targetUrl.toString(), {
        method: request.method,
        headers: request.headers,
        body: request.body,
        redirect: 'follow',
      });

      const response = await fetch(modifiedRequest);
      const newResponse = new Response(response.body, response);
      
      // Edge security headers
      newResponse.headers.set('X-Content-Type-Options', 'nosniff');
      newResponse.headers.set('X-Frame-Options', 'DENY');
      newResponse.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
      
      return newResponse;
    }

    // 3. Fallback to Cloudflare Pages static site
    return env.ASSETS.fetch(request);
  },
};
```

---

## 5. Python Backend Deployment Options

Since KshetraNetra's simulation core requires Python 3.12 with NumPy, Pandas, FastAPI, and SQLAlchemy, deployment follows one of two production-ready patterns:

### Option A: Cloudflare Tunnel to Container Origin (Recommended for Scale)
Run the FastAPI backend on a secure origin host (Fly.io, AWS ECS, or bare-metal VPS) with zero open public ports using `cloudflared`:

```bash
# 1. Create a tunnel on the backend host
cloudflared tunnel create kshetranetra-backend

# 2. Configure ~/.cloudflared/config.yml
tunnel: <TUNNEL_ID>
credentials-file: /etc/cloudflared/<TUNNEL_ID>.json

ingress:
  - hostname: api-origin.kshetranetra.org
    service: http://localhost:8000
  - service: http_status:404

# 3. Route DNS through Cloudflare
cloudflared tunnel route dns kshetranetra-backend api-origin.kshetranetra.org

# 4. Run tunnel as a system daemon
sudo cloudflared service install
```

### Option B: Cloudflare Workers with Python (Experimental / Micro-services)
For standalone microservices (e.g. calculation of Lancaster equations or Hadlock biometry formulas), deploy serverless Python Workers:

```toml
# wrangler.toml
name = "kshetranetra-calc-worker"
main = "src/entry.py"
compatibility_date = "2026-11-20"
compatibility_flags = ["python_workers"]
```

---

## 6. Cloudflare Free-Tier Limits & Optimization Strategies

| Service | Free Tier Limit | Production Strategy for KshetraNetra |
|---|---|---|
| **Cloudflare Pages** | Unlimited requests, 500 builds/month | Pre-render static pages (`/codex`, `/treaties`, `/help`) to serve 100% from cache. |
| **Cloudflare Workers** | 100,000 requests/day, 10ms CPU/req | Use edge Worker only for routing & headers; offload heavy simulation to backend container. |
| **Cloudflare R2** | 10 GB storage, 1M Class A, 10M Class B ops/month | Store all satellite map tiles and scenario AAR PDF exports. Set public cache-control to 1 year. |
| **Cloudflare KV** | 100k reads/day, 1k writes/day, 1 GB storage | Cache static Codex entity catalogs (`codex:units`, `codex:missiles`) with 24-hour TTL. |
| **DDoS Protection** | Unlimited unmetered mitigation | Built-in standard Layer 3/4 and Layer 7 protection at no cost. |

---

## 7. Step-by-Step Deployment Runbook

### Step 1: Pre-Deployment Verification
Ensure local test suites pass before pushing:
```bash
# Backend checks
cd backend && .venv/bin/ruff check . && .venv/bin/python -m pytest tests/ -q

# Frontend checks
cd frontend && npm test && npm run build
```

### Step 2: Provision Cloudflare Resources
```bash
# 1. Create R2 bucket for game assets
npx wrangler r2 bucket create kshetranetra-assets

# 2. Create KV namespace for codex caching
npx wrangler kv namespace create KS_CODEX_CACHE

# 3. Bind secrets
npx wrangler secret put GEMINI_API_KEY
npx wrangler secret put JWT_SECRET
```

### Step 3: Deploy Frontend to Pages
```bash
cd frontend
npx wrangler pages project create kshetranetra-web --production-branch=agent/north-star
npx wrangler pages deploy .next --project-name=kshetranetra-web
```

### Step 4: Health Check & Verification
Run automated health verification against the live domain:
```bash
# 1. Edge health check
curl -f https://kshetranetra.org/api/health

# 2. Scenario catalog availability
curl -f https://kshetranetra.org/api/scenarios

# 3. WebSocket ticket negotiation
curl -X POST https://kshetranetra.org/api/ws/ticket -H "Authorization: Bearer <TOKEN>"
```
