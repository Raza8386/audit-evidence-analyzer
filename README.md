# Audit Evidence Analyzer

AI-powered IT/cybersecurity audit evidence analysis using Claude claude-opus-4-5.

Upload screenshots, logs, configs, and policy documents — receive a structured IIA-standard audit finding in seconds.

## Quick Start

### 1. Backend

```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS/Linux:
source .venv/bin/activate

pip install -r requirements.txt

# Copy and fill in your API key
cp ../.env.example ../.env
# Edit .env: ANTHROPIC_API_KEY=sk-ant-...

# Start the API server
uvicorn backend.main:app --reload --port 8000
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
# Opens at http://localhost:5173
```

The Vite dev server proxies `/api` → `http://localhost:8000`.

---

## Architecture

```
┌─────────────────────────────────────┐
│  React 18 + Vite (port 5173)        │
│  UploadZone · ControlForm           │
│  FindingCard · PolicyLibrary        │
└──────────────┬──────────────────────┘
               │ /api (proxied)
┌──────────────▼──────────────────────┐
│  FastAPI (port 8000)                │
│  POST /api/analyze                  │
│  GET  /api/export/pdf/:id           │
│  POST /api/policy/upload            │
└──────────────┬──────────────────────┘
               │
┌──────────────▼──────────────────────┐
│  Claude claude-opus-4-5 (analysis)  │
│  Claude claude-haiku-4-5 (routing)  │
│  ChromaDB (policy RAG)              │
│  all-MiniLM-L6-v2 (embeddings)      │
└─────────────────────────────────────┘
```

## Token Optimization

- **Prompt caching**: System prompt cached with `cache_control: ephemeral` (~90% cost reduction on repeated calls)
- **Two-tier routing**: Haiku for simple text-only analysis, Opus for images/policies
- **Evidence compression**: Noise stripping, deduplication, smart truncation before sending
- **Policy RAG budget**: Max 800 token policy context, similarity threshold 0.35

## Supported Evidence Formats

| Type | Formats |
|------|---------|
| Images | PNG, JPG, JPEG, GIF, WebP |
| Documents | PDF, DOCX |
| Text/Logs | TXT, LOG, CSV, YAML, JSON, XML |

Max 10 files · 20MB per file

## Frameworks Supported

SAMA CSF · NCA-ECC · ISO 27001:2022 · PCI-DSS v4.0 · NIST CSF 2.0 · PDPL · COBIT 2019

## Example Evidence Files

- `examples/firewall_config.txt` — Sanitized firewall ruleset with a policy violation (any/any rule without CAB approval)
- `examples/access_log.log` — IAM access log with multiple findings (MFA bypass, terminated user access, overdue access review)
- `examples/policies/access_management_policy_sample.txt` — Full Access Management Policy (SAMA CSF + ISO 27001)
- `examples/policies/change_management_procedure_sample.txt` — CAB procedure
- `examples/policies/cloud_security_standard_sample.txt` — Cloud security standard

## Cost Estimation

| Scenario | Est. cost per analysis |
|----------|----------------------|
| Text-only (Haiku) | ~$0.0003 |
| Text + policies (Opus, cache hit) | ~$0.002 |
| Image evidence (Opus) | ~$0.005–0.015 |

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `ANTHROPIC_API_KEY` | Yes | Anthropic API key |
