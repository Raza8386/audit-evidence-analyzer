# AI Audit Evidence Analyzer

An AI-powered web application for IT and cybersecurity auditors to upload raw evidence — screenshots, access logs, firewall configs, policy documents — and receive a structured IIA-standard audit finding in seconds.

Built for audit teams operating under **SAMA CSF, NCA-ECC, ISO 27001, PCI-DSS, and PDPL** in the KSA market.

---

## Features

- **Multi-format evidence upload** — PNG, JPG, PDF, DOCX, TXT, LOG, CSV, YAML, JSON, XML (up to 10 files, 20MB each)
- **AI control assessment** — EFFECTIVE / PARTIALLY EFFECTIVE / INEFFECTIVE with confidence score
- **Risk rating** — Critical / High / Medium / Low / Informational with SAR impact framing
- **5-Why root cause analysis** — structured root cause in IIA audit language
- **Regulatory mapping** — auto-mapped to SAMA CSF, NCA-ECC, ISO 27001, PCI-DSS, NIST CSF, PDPL, COBIT 2019
- **Policy compliance module** — upload internal P&P documents, get dual assessment (regulatory verdict vs. policy verdict)
- **Auditor override** — adjust AI risk rating and assessment with justification and timestamp for a defensible audit trail
- **Management Action Plan** — SMART-format MAP template ready to paste into TeamMate / Archer
- **Export** — PDF (IIA-standard format), JSON
- **Token usage tracking** — input/output/cache tokens and estimated cost per analysis
- **Prompt caching** — ~90% cost reduction on repeated analyses via `cache_control: ephemeral`

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Python 3.12, FastAPI, Anthropic SDK |
| AI Models | claude-opus-4-5 (analysis), claude-haiku-4-5 (routing) |
| Policy RAG | sentence-transformers (all-MiniLM-L6-v2), numpy vector store |
| Document parsing | pypdf, python-docx, Pillow |
| Frontend | React 18, Vite, Tailwind CSS, shadcn/ui |
| Export | ReportLab (PDF), FileSaver.js |

---

## Quick Start

### Prerequisites
- Python 3.12
- Node.js 18+
- Anthropic API key — get one at [console.anthropic.com](https://console.anthropic.com)

### 1. Clone

```bash
git clone https://github.com/Raza8386/audit-evidence-analyzer.git
cd audit-evidence-analyzer
```

### 2. Backend

```bash
# Create virtual environment with Python 3.12
py -3.12 -m venv .venv

# Activate (Windows)
.venv\Scripts\activate

# Install dependencies
pip install -r backend/requirements.txt

# Set your API key
copy .env.example .env
# Edit .env and set: ANTHROPIC_API_KEY=sk-ant-...

# Start the API server (from project root)
.venv\Scripts\uvicorn.exe backend.main:app --host 0.0.0.0 --port 8000 --reload
```

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
# App opens at http://localhost:5173
```

The Vite dev server proxies `/api` → `http://localhost:8000` automatically.

---

## Sharing via ngrok (public access)

To share the app externally without deploying:

```bash
# Install ngrok
winget install ngrok.ngrok

# Add your authtoken (from dashboard.ngrok.com)
ngrok config add-authtoken YOUR_TOKEN

# Expose the frontend
ngrok http 5173
```

Your app will be accessible at the generated `https://*.ngrok-free.app` URL.

---

## Architecture

```
┌─────────────────────────────────────┐
│  React 18 + Vite  (port 5173)       │
│  UploadZone · ControlForm           │
│  FindingCard · AuditorOverride      │
│  PolicyLibrary · ExportPanel        │
└──────────────┬──────────────────────┘
               │ /api  (proxied)
┌──────────────▼──────────────────────┐
│  FastAPI  (port 8000)               │
│  POST /api/analyze                  │
│  PUT  /api/session/:id/finding/:id/override
│  GET  /api/export/pdf/:id           │
│  POST /api/policy/upload            │
└──────────────┬──────────────────────┘
               │
┌──────────────▼──────────────────────┐
│  claude-opus-4-5  (analysis)        │
│  claude-haiku-4-5 (routing)         │
│  SimpleVectorStore (policy RAG)     │
│  all-MiniLM-L6-v2 (embeddings)      │
└─────────────────────────────────────┘
```

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/analyze` | Analyze evidence files + control context |
| GET | `/api/session/{id}` | Retrieve session findings |
| DELETE | `/api/session/{id}` | Clear session |
| PUT | `/api/session/{id}/finding/{id}/override` | Submit auditor override |
| GET | `/api/export/pdf/{session_id}/{finding_id}` | Export single finding as PDF |
| GET | `/api/export/pdf/{session_id}` | Export all findings as PDF |
| GET | `/api/export/json/{session_id}/{finding_id}` | Export finding as JSON |
| POST | `/api/policy/upload` | Upload policy document |
| DELETE | `/api/policy/{doc_id}` | Remove policy document |
| GET | `/api/policy/list` | List uploaded policies |

---

## Auditor Override

Every finding card includes an **Auditor Override** panel. Auditors can:
- Adjust the AI-generated risk rating and/or control assessment
- Enter a mandatory justification and their name
- Save — the override is timestamped and stored separately from the AI verdict

Both the AI verdict and the auditor verdict are visible in the UI and preserved in JSON export, creating a defensible audit trail.

---

## Token Optimization

- **Prompt caching** — system prompt cached with `cache_control: ephemeral` (~90% cost reduction)
- **Two-tier model routing** — Haiku for simple text, Opus for images/policies/large evidence
- **Evidence compression** — noise stripping, UUID/address redaction, deduplication before sending
- **Policy RAG budget** — max 800-token policy context window, similarity threshold 0.35

---

## Cost Estimates

| Scenario | Est. cost per analysis |
|----------|----------------------|
| Text-only (Haiku) | ~$0.0003 |
| Text + policies (Opus, cache hit) | ~$0.002 |
| Image evidence (Opus) | ~$0.005–0.05 |

---

## Example Evidence Files

| File | Description |
|------|-------------|
| `examples/firewall_config.txt` | Firewall ruleset with any/any rule (policy violation) |
| `examples/access_log.log` | IAM log with MFA bypass, terminated user access, overdue review |
| `examples/policies/access_management_policy_sample.txt` | Full Access Management Policy (SAMA CSF + ISO 27001 A.9) |
| `examples/policies/change_management_procedure_sample.txt` | CAB procedure with approval matrix |
| `examples/policies/cloud_security_standard_sample.txt` | Cloud security standard (encryption, logging, CSPM) |

---

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `ANTHROPIC_API_KEY` | Yes | Anthropic API key (never commit this) |

---

## Security Notes

- Evidence files are processed in memory only — never written to disk
- API key is server-side only — never exposed to the frontend
- Rate limiting: 20 analysis requests per hour per session
- All file inputs are validated by type and size before processing

---

## Regulatory Frameworks

SAMA CSF · NCA-ECC · ISO 27001:2022 · PCI-DSS v4.0 · NIST CSF 2.0 · PDPL · COBIT 2019

Built for IT and cybersecurity audit teams in the **KSA financial services and insurance** sector.

---

## License

MIT
