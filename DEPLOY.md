# Deploying Activepieces AI-ready on a fresh server

This repo is a self-hosting build of Activepieces that bundles our custom work:

- **Semantic tool-search** (`ap_search_actions` / `ap_search_triggers`, pgvector + OpenAI embeddings)
- **AI-action atomics** — 801 `audience:'ai'` actions across 28 pieces (gmail, google-calendar/docs/sheets/drive/tasks/forms, slack, github, stripe, notion, airtable, clickup, discord, trello, todoist, telegram-bot, firecrawl, apify, serp-api, resend, sendinblue, cody, pubrio, senja, quizell, reoon-verifier, prompthub)
- **AI chat app** wired to use both (search to discover actions, then run them)
- The full ~720-piece catalog + Phase-2 `aiMetadata` on 683 pieces

The stack builds a **custom Docker image from this source** — the public `ghcr.io/activepieces/activepieces` image does **not** contain any of the above.

> **Who runs this:** most steps are shell commands Claude Code can run on the droplet. A few need the human operator: pointing DNS, the first browser sign-up, and pasting the OpenAI/Anthropic API keys. Those are marked **[human]**.

---

## 0. Prerequisites

| Need | Value |
|---|---|
| Droplet | 16 GB RAM / ≥4 vCPU / ≥100 GB SSD, Ubuntu 24.04 LTS (build is RAM-hungry) |
| Domain | An A record pointing at the droplet's public IP (e.g. `automation.example.com`) |
| OpenAI API key | For search embeddings (`text-embedding-3-small`) |
| Anthropic API key | For the chat LLM — **must have access to `claude-sonnet-4.6`, `claude-haiku-4.5`, `claude-opus-4.8`** |
| Ports | 80 + 443 open to the world (Caddy/Let's Encrypt) |

---

## 1. Server prep

```bash
# Add swap (build safety net on a 16 GB box)
sudo fallocate -l 4G /swapfile && sudo chmod 600 /swapfile
sudo mkswap /swapfile && sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab

# Docker Engine + compose plugin
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker "$USER"   # then log out/in, or run docker with sudo

# Firewall
sudo ufw allow OpenSSH && sudo ufw allow 80 && sudo ufw allow 443 && sudo ufw --force enable
```

## 2. DNS  **[human]**

Create an **A record** for your domain → the droplet's public IP. Verify before continuing (TLS issuance in step 4 fails without it):

```bash
dig +short automation.example.com   # must return the droplet IP
```

## 3. Clone + configure

```bash
git clone https://github.com/ibrahim-abuznaid/activepieces-ai-ready.git
cd activepieces-ai-ready

cp deploy/.env.example .env
```

Edit `.env`:

- Set `AP_DOMAIN`, `AP_TLS_EMAIL`, and `AP_FRONTEND_URL=https://<AP_DOMAIN>` (must match).
- Generate the secrets:
  ```bash
  echo "AP_ENCRYPTION_KEY=$(openssl rand -hex 16)"
  echo "AP_JWT_SECRET=$(openssl rand -hex 32)"
  echo "AP_API_KEY=$(openssl rand -hex 64)"
  echo "AP_POSTGRES_PASSWORD=$(openssl rand -hex 32)"
  ```
  Paste the four values in. **`AP_ENCRYPTION_KEY` encrypts stored connections and the AI-provider API keys — keep it stable forever.**
- Leave `AP_EDITION=ee`, `AP_DB_TYPE=POSTGRES`, `AP_QUEUE_MODE=REDIS`, `AP_TOOL_SEARCH_ENABLED=true` as-is.

## 4. Build + bring up

```bash
docker compose -f docker-compose.prod.yml up -d --build
```

First build takes ~10–20 min (frontend + engine + api + worker via turbo/bun). Watch it come up:

```bash
docker compose -f docker-compose.prod.yml ps
docker compose -f docker-compose.prod.yml logs -f app     # wait for "listening" + migrations
```

Migrations (including the pgvector `tool_search_index` table) run automatically on the `app` container's first boot. Caddy obtains the TLS cert once DNS resolves. When healthy, `https://<AP_DOMAIN>` loads the Activepieces UI.

> On this first boot the tool-search backfill runs, finds **no** OpenAI provider yet, and correctly writes nothing (index stays empty). We populate embeddings in step 8.

## 5. Create the admin  **[human]**

Open `https://<AP_DOMAIN>` and **sign up**. On a fresh instance the first sign-up becomes the **platform owner/admin** and a project is created. No email server is required for the initial account.

## 6. Enable the chat app

Chat is edition-gated on two `platform_plan` flags. Seed them directly (no license key):

```bash
docker compose -f docker-compose.prod.yml exec postgres \
  psql -U postgres -d activepieces -c \
  'UPDATE "platform_plan" SET "chatEnabled" = true, "aiProvidersEnabled" = true
   WHERE "platformId" = (SELECT id FROM "platform" LIMIT 1);'
```

Verify:

```bash
docker compose -f docker-compose.prod.yml exec postgres \
  psql -U postgres -d activepieces -c \
  'SELECT "chatEnabled","aiProvidersEnabled" FROM "platform_plan";'
```

## 7. Add AI providers  **[human — needs the API keys]**

Credentials are stored as **encrypted `ai_provider` DB records**, not env vars. Add them via the server so they're encrypted with `AP_ENCRYPTION_KEY`.

**Primary — via the UI** (simplest, correct encryption):

1. Log in as the admin → **Platform Admin → Settings → AI** (`/admin/setup/ai`).
2. Add provider **OpenAI**, paste the OpenAI key. (Used for search embeddings.)
3. Add provider **Anthropic**, paste the Anthropic key, and **enable it for chat** (only one provider can be the chat provider).

**Alternative — via API** (for automation). Get a platform-admin JWT (from the browser dev-tools `Authorization: Bearer …` after signing in, or from the sign-in response), then:

```bash
JWT="<platform-admin-jwt>"
BASE="https://<AP_DOMAIN>/api"

# OpenAI (embeddings)
curl -sS -X POST "$BASE/v1/ai-providers" -H "Authorization: Bearer $JWT" \
  -H 'Content-Type: application/json' \
  -d '{"displayName":"OpenAI Embeddings","provider":"openai","auth":{"apiKey":"sk-..."},"config":{}}'

# Anthropic (chat)
curl -sS -X POST "$BASE/v1/ai-providers" -H "Authorization: Bearer $JWT" \
  -H 'Content-Type: application/json' \
  -d '{"displayName":"Claude Chat","provider":"anthropic","auth":{"apiKey":"sk-ant-..."},"config":{}}'

# Mark Anthropic as the chat provider (use the id returned above)
curl -sS -X POST "$BASE/v1/ai-providers/<anthropic-id>" -H "Authorization: Bearer $JWT" \
  -H 'Content-Type: application/json' -d '{"enabledForChat":true}'
```

## 8. Populate search embeddings

Adding the OpenAI provider does **not** auto-reindex. Restart the app once — `backfillIfEmpty` re-runs, finds the index still empty, and enqueues the reindex with the now-available embedder:

```bash
docker compose -f docker-compose.prod.yml restart app
docker compose -f docker-compose.prod.yml logs -f app | grep -i 'toolSearchReindex'
```

Embeddings populate in a background BullMQ job (all `audience:'ai'|'both'` actions/triggers, ~800+ objects). Confirm rows land with embeddings:

```bash
docker compose -f docker-compose.prod.yml exec postgres \
  psql -U postgres -d activepieces -c \
  'SELECT count(*) total, count(embedding) embedded FROM tool_search_index;'
```

`embedded` climbing toward `total` means semantic search is live. (Until then it serves a keyword floor — degraded, not broken.)

## 9. Smoke test

1. **UI loads** over HTTPS with a valid cert.
2. **Chat appears** in the sidebar and answers a message (uses `claude-sonnet-4.6`).
3. **Search works** — ask the chat something like *"find an action to send a Slack message"*; it should call `ap_search_actions` and surface matching AI actions.
4. **AI action runs** — connect one piece (e.g. Slack) and have the chat execute an action end-to-end.

---

## Troubleshooting

**Build fails at `bun install --frozen-lockfile`** — the bundled `bun.lock` may drift from `package.json`. Edit `Dockerfile`, change `bun install --frozen-lockfile` to `bun install`, and rebuild:
```bash
docker compose -f docker-compose.prod.yml build --no-cache app
docker compose -f docker-compose.prod.yml up -d
```

**Build OOM (killed)** — ensure the 4 GB swap from step 1 is active (`free -h`); build with fewer parallel jobs if needed. Do not run the build alongside other heavy processes.

**Chat missing from the UI** — re-check step 6 (`chatEnabled=true`) and that `AP_EDITION=ee`; hard-refresh the browser.

**Chat errors "no provider"** — an `ai_provider` with `enabledForChat=true` must exist (step 7). Only one provider can hold the chat flag.

**Search only returns keyword matches** — the OpenAI provider is missing or the app wasn't restarted after adding it (step 8). Check `SELECT count(embedding) FROM tool_search_index;` is > 0 and `AP_TOOL_SEARCH_ENABLED=true`.

**TLS cert not issued** — DNS must resolve to the droplet before Caddy can validate; check `dig`, then `docker compose -f docker-compose.prod.yml logs caddy`.

**Workers not scaling** — `deploy.replicas` needs a recent Docker Compose; otherwise force it: `docker compose -f docker-compose.prod.yml up -d --scale worker=2`.

## Operations

```bash
# logs
docker compose -f docker-compose.prod.yml logs -f app worker
# restart everything
docker compose -f docker-compose.prod.yml restart
# stop / start
docker compose -f docker-compose.prod.yml down       # keeps volumes (data safe)
docker compose -f docker-compose.prod.yml up -d
# rebuild after pulling repo changes
git pull && docker compose -f docker-compose.prod.yml up -d --build
```

Data lives in the `postgres_data` / `redis_data` Docker volumes; `down` (without `-v`) preserves them.
