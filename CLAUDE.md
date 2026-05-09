is your project memory — Claude reads it at the start of every session. Paste this:

# Audit Evidence Analyzer — Project Context

## Stack
- Backend: Python 3.11, FastAPI, Anthropic SDK, LangChain, ChromaDB
- Frontend: React 18, Vite, Tailwind CSS, shadcn/ui
- Models: claude-opus-4-5 (analysis), claude-haiku-4-5-20251001 (routing)

## Key conventions
- All Claude API calls use prompt caching (cache_control: ephemeral on system prompt)
- Evidence is compressed before sending (compress_evidence() in evidence_parser.py)
- Images resized to max 1568px, converted to JPEG 85 before base64 encoding
- Two-tier model routing: Haiku for text-only, Opus for images/policies
- Output schema is dynamic — build_output_schema() adds policy fields only when needed
- max_tokens: 700 (no policies), 1000 (with policies), 600 (Haiku)

## Frameworks targeted
SAMA CSF, NCA-ECC, ISO 27001:2022, PCI-DSS v4.0, NIST CSF 2.0, PDPL, COBIT 2019

## Audit domain
IIA Standards language throughout. Risk ratings: Critical/High/Medium/Low/Info.
KSA regulatory context (Riyadh). Financial services + insurance sector.

## Do not
- Never log uploaded evidence files to disk
- Never put ANTHROPIC_API_KEY in frontend code
- Never use verbose system prompts — keep them compressed (see Block 9B)

---

# AI AUDIT EVIDENCE ANALYZER — FULL SPECIFICATION

## BLOCK 1: PROJECT OVERVIEW & ROLE

You are an expert full-stack AI engineer with deep specialization in:
- LLM application development (Python, LangChain, Claude API)
- GRC and IT audit domain knowledge (IIA Standards, COSO, COBIT, ISO 27001)
- Security frameworks: SAMA CSF, NCA-ECC, PDPL, PCI-DSS, NIST CSF
- React + Tailwind UI development
- Multimodal AI (vision + document processing)

Build a production-grade AI Audit Evidence Analyzer web application. This tool will be used by IT and cybersecurity auditors to upload raw evidence (screenshots, config files, logs, policy documents, network diagrams) and automatically receive a structured audit finding assessment — dramatically reducing manual analysis time.

Target user: Senior IT Auditor / Head of Technology Audit working in financial services and insurance in KSA (Saudi Arabia), operating under SAMA CSF, NCA-ECC, PDPL, ISO 27001, and PCI-DSS regulatory frameworks.

---

## BLOCK 2: TECHNICAL STACK

TECH STACK — use exactly these:

Backend:
- Python 3.11+
- FastAPI (REST API server)
- Claude API via anthropic SDK (model: claude-opus-4-5 for analysis, claude-haiku-4-5 for quick classification)
- LangChain for orchestration and prompt chaining
- PyMuPDF (fitz) for PDF text extraction
- Pillow for image preprocessing
- python-docx for Word document parsing
- pydantic v2 for data models and validation
- python-multipart for file uploads

Frontend:
- React 18 with Vite
- Tailwind CSS v3
- shadcn/ui components
- React Query (TanStack) for API state management
- React Dropzone for file upload UX
- Lucide React for icons
- jsPDF + autoTable for export to PDF
- FileSaver.js for download

Dev & Config:
- .env for API key management (ANTHROPIC_API_KEY)
- CORS middleware in FastAPI
- requirements.txt + package.json

---

## BLOCK 3: CORE FEATURES

[1] EVIDENCE UPLOAD MODULE
- Drag-and-drop file upload supporting: PNG, JPG, JPEG, PDF, DOCX, TXT, LOG, CSV, YAML, JSON, XML
- Multi-file upload (up to 10 files per analysis session)
- File type detection and appropriate parser routing
- File size limit: 20MB per file
- Upload progress indicators

[2] CONTROL CONTEXT INPUT PANEL
User must be able to specify (via form fields):
- Control Objective (free text)
- Control ID (optional, e.g. "SAMA-CSF-3.3.2")
- Framework (dropdown): SAMA CSF | NCA-ECC | ISO 27001 | PCI-DSS | NIST CSF | COBIT 2019 | PDPL | Custom
- Audit Area (dropdown): Access Management | Change Management | Incident Management | BCP | Data Protection | Cloud Security | Network Security | Vendor Management | Physical Security | Custom
- Risk Appetite (dropdown): Low | Medium | High
- Additional context (optional textarea)

[3] AI ANALYSIS ENGINE — multi-stage LangChain pipeline:

Stage 1 — Evidence Extraction:
- Images: Claude vision API → extract visible text, UI elements, config values
- PDFs: PyMuPDF text extraction, intelligent chunking
- Logs/configs: Parse structure, identify key fields
- Output: Normalized text per evidence piece

Stage 2 — Control Assessment:
- Send to Claude claude-opus-4-5 with structured system prompt
- Evaluate: EFFECTIVE | PARTIALLY EFFECTIVE | INEFFECTIVE
- Identify observations, root cause (5-Why), risk rating

Stage 3 — Finding Card JSON output (see schema in Block 3 below)

Finding Card JSON schema:
```json
{
  "control_id": "string",
  "control_objective": "string",
  "framework": "string",
  "audit_area": "string",
  "control_assessment": "EFFECTIVE | PARTIALLY_EFFECTIVE | INEFFECTIVE",
  "risk_rating": "Critical | High | Medium | Low | Informational",
  "confidence_score": "0.0-1.0",
  "observations": ["string"],
  "root_cause": "string (5-Why analysis)",
  "impact": "string",
  "recommendation": "string",
  "management_action_plan": "string (SMART template)",
  "iia_standard_reference": "string",
  "regulatory_mapping": {
    "framework": "string",
    "specific_clause": "string",
    "compliance_gap": "string"
  },
  "evidence_summary": "string",
  "auditor_notes": "string"
}
```

[4] FINDING CARD UI
- Color-coded risk badge (Critical=red, High=orange, Medium=amber, Low=blue, Info=gray)
- Control assessment status with icon
- Confidence score meter (0–100%)
- Expandable sections, evidence thumbnails
- Side-by-side: evidence preview left, finding card right

[5] EXPORT MODULE
- Single finding → PDF (IIA-standard format)
- All findings → consolidated PDF
- Export to DOCX (TeamMate/Archer compatible)
- Export to JSON
- Copy to clipboard per field

[6] SESSION MANAGEMENT
- In-memory session storage (no database for v1)
- Session history of all analyzed evidence
- Edit + regenerate with adjusted context
- Clear session button

---

## BLOCK 4: CLAUDE SYSTEM PROMPT (compressed — Block 9B version)

```
You are a senior IT/Cybersecurity Auditor (IIA, COSO, COBIT, ISO 27001, SAMA CSF,
NCA-ECC, PDPL, PCI-DSS v4, NIST CSF 2.0).

Analyze evidence against the stated control objective. Apply professional skepticism.
Use 5-Why for root cause. Reference IIA Standards where relevant.

Risk ratings:
- Critical: regulatory breach / financial loss >SAR 1M
- High: significant control failure
- Medium: moderate exploitable weakness
- Low: minor gap
- Info: improvement opportunity only

If policy context is provided: assess compliance per clause; flag gaps between policy
mandate and evidenced practice. A control can be regulatory-EFFECTIVE but
policy-NON-COMPLIANT — always surface this.

Output ONLY valid JSON matching the schema. No preamble. No markdown fences.

POLICY & PROCEDURE ASSESSMENT:
When internal policy/procedure context is provided, you have a dual responsibility:
(1) Assess evidence against the stated regulatory/framework control objective
(2) Assess evidence against the specific clauses in the provided internal policies

For each policy clause provided, explicitly state whether the evidence demonstrates
compliance, non-compliance, or partial compliance with that specific clause.
Identify the EXACT gap between what the policy mandates and what the evidence shows.

IMPORTANT: A control can be EFFECTIVE from a regulatory perspective but still be
NON-COMPLIANT with an internal policy. Always flag this dual-layer assessment.

When no internal policies are provided, note in policy_compliance that no internal
policies were available and recommend the auditor obtain relevant P&P documents.
```

---

## BLOCK 5: PROJECT STRUCTURE

```
audit-evidence-analyzer/
├── backend/
│   ├── main.py
│   ├── config.py
│   ├── models/
│   │   ├── finding.py
│   │   └── session.py
│   ├── services/
│   │   ├── evidence_parser.py
│   │   ├── claude_service.py
│   │   ├── finding_builder.py
│   │   ├── export_service.py
│   │   └── policy_service.py
│   ├── api/
│   │   └── routes.py
│   ├── prompts/
│   │   └── system_prompt.py
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── UploadZone.jsx
│   │   │   ├── ControlForm.jsx
│   │   │   ├── FindingCard.jsx
│   │   │   ├── EvidencePreview.jsx
│   │   │   ├── RiskBadge.jsx
│   │   │   ├── ConfidenceMeter.jsx
│   │   │   ├── ExportPanel.jsx
│   │   │   └── SessionHistory.jsx
│   │   ├── pages/
│   │   │   └── App.jsx
│   │   ├── api/
│   │   │   └── client.js
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
├── .env.example
└── README.md
```

---

## BLOCK 6: UI/UX REQUIREMENTS

Layout: Two-panel desktop (sidebar + main content)
- Left panel (380px): Upload zone + Control Context form
- Right panel (flex): Analysis results (Finding Card)

Color system:
- Critical: #DC2626 | High: #EA580C | Medium: #D97706 | Low: #2563EB | Info: #6B7280
- Pass/Effective: #16A34A | Partial: #CA8A04 | Fail: #DC2626

Key UX behaviors:
- Skeleton loading cards during AI analysis (10–30s)
- Stream Claude response where possible
- Animate confidence meter on load
- Sticky export bar at bottom of Finding Card
- Toast notifications for copy/export
- Error boundaries with user-friendly messages
- Empty state with example evidence types

---

## BLOCK 7: CONSTRAINTS & QUALITY GATES

Security:
- NEVER log or persist uploaded evidence files to disk beyond the active request
- Process evidence in memory only
- Sanitize all file inputs
- API key only in .env, never in frontend
- Rate limiting: max 20 analysis requests/hour/session

Reliability:
- Retry once with JSON repair prompt if Claude returns malformed JSON
- Graceful error on file parsing failure with specific reason
- Fallback: if vision fails on image, attempt pytesseract OCR
- Validate JSON output against Pydantic before returning

Performance:
- Process multiple files concurrently via asyncio.gather
- Cache framework-specific prompt templates
- Frontend: debounce form inputs, lazy-load session history

Build order:
1. Backend models + Claude service
2. FastAPI routes + evidence parser
3. React upload zone + control form
4. Finding card UI
5. Export functionality
6. Session history
7. Polish: animations, dark mode, error states
8. README + example files

---

## BLOCK 8: POLICIES & PROCEDURES CONTEXT MODULE

### 8A. P&P Library Feature

Policy Library tab/panel in left sidebar:

[1] Policy Document Upload
- Formats: PDF, DOCX, TXT, MD — max 50MB total
- Label each doc: name, type (Policy/Procedure/Standard/Guideline/Framework/Regulation),
  domain tags (multi-select), version, effective date
- Persist library in browser localStorage

[2] Policy Selection at Analysis Time
- "Relevant Policies" multi-select per control analysis
- Auto-suggest based on Audit Area (fuzzy match domain tags)
- Selected policies passed to AI pipeline as additional context

### 8B. Backend — RAG Pipeline (backend/services/policy_service.py)

```python
class PolicyService:
    # Initialize ChromaDB in-memory collection ("policy_library")
    # ingest_policy(): extract text → chunk (800/150 overlap) → embed (all-MiniLM-L6-v2) → store
    # retrieve_relevant_clauses(query, doc_ids, top_k=5): semantic search within doc_ids
    # delete_policy(doc_id): remove all chunks
    # list_policies(): return unique doc metadata
```

New API routes:
- POST /api/policy/upload
- DELETE /api/policy/{doc_id}
- GET /api/policy/list

### 8C. Policy Context Injection (user prompt section)

```
INTERNAL POLICIES & PROCEDURES CONTEXT:
The following clauses from the organization's internal policies are relevant
to this control assessment. Cross-reference evidence against these clauses
and identify any gaps between what the policy requires and what evidence demonstrates.

[Source: {doc_name} | Type: {doc_type} | Relevance: {similarity_score:.0%}]
{clause_text}
---
```

### 8D. Extended FindingCard Schema (policy fields)

```json
{
  "policy_compliance": {
    "policies_referenced": [
      {
        "policy_name": "string",
        "policy_type": "Policy | Procedure | Standard | Guideline",
        "relevant_clause": "string",
        "compliance_status": "COMPLIANT | NON-COMPLIANT | PARTIALLY_COMPLIANT | NOT_ASSESSED",
        "gap_description": "string"
      }
    ],
    "overall_policy_compliance": "COMPLIANT | NON-COMPLIANT | PARTIALLY_COMPLIANT",
    "policy_gap_summary": "string"
  },
  "dual_assessment": {
    "regulatory_verdict": "EFFECTIVE | PARTIALLY_EFFECTIVE | INEFFECTIVE",
    "policy_verdict": "COMPLIANT | NON-COMPLIANT | PARTIALLY_COMPLIANT",
    "combined_risk_rating": "Critical | High | Medium | Low | Informational",
    "escalation_required": true,
    "escalation_reason": "string"
  }
}
```

### 8E. UI Changes for Policy Context

Finding Card additions:
- "Policy Compliance" tab alongside Observations, Root Cause, etc.
- Each referenced policy: name + type badge, clause (truncated/expandable), status pill, gap text
- "Dual Assessment" section at top: two side-by-side chips (Regulatory / Policy), combined rating, red banner if escalation_required

Policy Library sidebar:
- Collapsible panel above Control Context form
- Count of loaded policies with domain tags
- "Load my standard library" quick button
- Visual indicator: how many policies active for current analysis

### 8F. Example Policy Documents (in /examples/policies/)

1. access_management_policy_sample.txt — IAM governance, passwords, MFA, privileged access, access reviews, SoD; references SAMA CSF + ISO 27001 A.9
2. change_management_procedure_sample.txt — CAB procedure, change classification, approval matrix, testing, rollback
3. cloud_security_standard_sample.txt — approved providers, IaC, least privilege IAM, encryption, logging, CSPM

---

## BLOCK 9: TOKEN OPTIMIZATION

### 9A. Prompt Caching

Structure ALL API calls with cache_control on the system prompt:

```python
response = client.messages.create(
    model="claude-opus-4-5",
    max_tokens=1000,
    system=[
        {
            "type": "text",
            "text": SYSTEM_PROMPT,
            "cache_control": {"type": "ephemeral"}
        }
    ],
    messages=[{"role": "user", "content": user_prompt_blocks}]
)
```

Also cache policy chunks:
```python
policy_cache_block = {
    "type": "text",
    "text": formatted_policy_context,
    "cache_control": {"type": "ephemeral"}
}
```

### 9B. Two-Tier Model Routing (backend/services/claude_service.py)

```python
def select_model(evidence_items: list, has_images: bool, has_policies: bool) -> str:
    if has_images or has_policies or len(evidence_items) > 2:
        return "claude-opus-4-5"
    total_chars = sum(len(e.extracted_text) for e in evidence_items)
    if total_chars > 3000:
        return "claude-opus-4-5"
    return "claude-haiku-4-5-20251001"
```

### 9C. Evidence Pre-Compression (backend/services/evidence_parser.py)

```python
def compress_evidence(text: str, max_chars: int = 4000) -> str:
    import re
    text = re.sub(r'[-=*]{3,}', '', text)
    text = re.sub(r'\n{3,}', '\n\n', text)
    text = re.sub(r'\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b', '[UUID]', text)
    text = re.sub(r'\b0x[0-9a-fA-F]{6,}\b', '[ADDR]', text)
    lines = text.splitlines()
    deduped, prev, repeat_count = [], None, 0
    for line in lines:
        stripped = re.sub(r'\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}', '[TS]', line.strip())
        if stripped == prev:
            repeat_count += 1
        else:
            if repeat_count > 2:
                deduped.append(f'[...{repeat_count} similar lines omitted...]')
            deduped.append(line)
            prev = stripped
            repeat_count = 0
    text = '\n'.join(deduped)
    if len(text) > max_chars:
        keep_start = int(max_chars * 0.6)
        keep_end = max_chars - keep_start
        text = text[:keep_start] + f'\n\n[...truncated {len(text)-max_chars} chars...]\n\n' + text[-keep_end:]
    return text.strip()
```

Image compression:
```python
from PIL import Image
import io, base64

def compress_image(file_bytes: bytes, max_dim: int = 1568) -> str:
    img = Image.open(io.BytesIO(file_bytes))
    if max(img.size) > max_dim:
        img.thumbnail((max_dim, max_dim), Image.LANCZOS)
    buf = io.BytesIO()
    img.save(buf, format='JPEG', quality=85)
    return base64.standard_b64encode(buf.getvalue()).decode()
```

### 9D. Policy RAG Token Budget (backend/services/policy_service.py)

```python
POLICY_RETRIEVAL_CONFIG = {
    "top_k": 5,
    "chunk_size": 600,
    "chunk_overlap": 80,
    "max_total_tokens": 800,
    "similarity_threshold": 0.35,
}

def retrieve_relevant_clauses(query, doc_ids, top_k=5):
    results = chromadb_query(query, doc_ids, top_k)
    results = [r for r in results if r.score >= POLICY_RETRIEVAL_CONFIG["similarity_threshold"]]
    budget = POLICY_RETRIEVAL_CONFIG["max_total_tokens"] * 4
    selected, total = [], 0
    for r in results:
        if total + len(r.text) > budget:
            break
        selected.append(r)
        total += len(r.text)
    return selected
```

### 9E. Output Schema Pruning

```python
# max_tokens per call type:
# Standard analysis (no policies): 700
# With policy compliance fields:   1000
# Haiku model calls:               600

def build_output_schema(has_policies: bool, framework: str) -> dict:
    schema = CORE_SCHEMA.copy()
    if has_policies:
        schema.update(POLICY_SCHEMA)
    if framework in ("SAMA CSF", "NCA-ECC", "PDPL"):
        schema.update(KSA_REGULATORY_SCHEMA)
    return schema
```

### 9F. Frontend — Avoid Re-Analysis (frontend/src/api/client.js)

```javascript
const analysisCache = new Map();

async function analyzeEvidence(files, controlContext) {
  const cacheKey = await buildCacheKey(files, controlContext);
  if (analysisCache.has(cacheKey)) {
    return analysisCache.get(cacheKey);
  }
  const result = await callAnalysisAPI(files, controlContext);
  analysisCache.set(cacheKey, result);
  return result;
}

async function buildCacheKey(files, ctx) {
  const str = files.map(f => f.name + f.size).join('') + ctx.controlObjective + ctx.framework;
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2,'0')).join('');
}
```

### 9G. Token Usage Tracking

Add to FindingCard model (backend/models/finding.py):
```python
token_usage: dict = {
    "input_tokens": 0,
    "output_tokens": 0,
    "cache_read_tokens": 0,
    "cache_write_tokens": 0,
    "estimated_cost_usd": 0.0
}
```

Cost calculation:
```python
usage = response.usage
cost = (
    (usage.input_tokens * 0.000003) +
    (usage.output_tokens * 0.000015) +
    (usage.cache_read_input_tokens * 0.0000003) +
    (usage.cache_creation_input_tokens * 0.00000375)
)
```

Display in Finding Card footer:
```
Tokens: {input_tokens} in / {output_tokens} out (cache hit: {cache_read_tokens}) · Est. cost: ${estimated_cost_usd:.4f}
```
