from datetime import datetime, timezone

from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from fastapi.responses import Response

from ..config import get_settings, ALL_ALLOWED_EXTENSIONS
from ..models.finding import AnalysisResponse, AuditorOverride, AuditorOverrideRequest
from ..models.session import Session
from ..services.claude_service import analyze_evidence
from ..services.evidence_parser import parse_evidence_files
from ..services.finding_builder import build_analysis_response
from ..services.policy_service import policy_service
from ..services.export_service import finding_to_pdf, findings_to_pdf, finding_to_json

router = APIRouter()

# In-memory session store
_sessions: dict[str, Session] = {}


def get_or_create_session(session_id: str | None) -> Session:
    if session_id and session_id in _sessions:
        return _sessions[session_id]
    session = Session()
    _sessions[session.session_id] = session
    return session


# ─── Analysis ────────────────────────────────────────────────────────────────

@router.post("/analyze", response_model=AnalysisResponse)
async def analyze(
    files: list[UploadFile] = File(...),
    control_objective: str = Form(...),
    control_id: str = Form(""),
    framework: str = Form("ISO 27001"),
    audit_area: str = Form("Access Management"),
    risk_appetite: str = Form("Medium"),
    additional_context: str = Form(""),
    policy_doc_ids: str = Form(""),   # comma-separated doc IDs
    session_id: str = Form(""),
):
    settings = get_settings()

    if len(files) > settings.max_files_per_session:
        raise HTTPException(400, f"Max {settings.max_files_per_session} files per request.")

    file_data: list[tuple[str, bytes]] = []
    for f in files:
        content = await f.read()
        if len(content) > settings.max_file_size_mb * 1024 * 1024:
            raise HTTPException(400, f"File {f.filename} exceeds {settings.max_file_size_mb}MB limit.")
        from pathlib import Path
        if Path(f.filename).suffix.lower() not in ALL_ALLOWED_EXTENSIONS:
            raise HTTPException(400, f"File type not supported: {f.filename}")
        file_data.append((f.filename, content))

    evidence_blocks, has_images = await parse_evidence_files(file_data)

    doc_ids = [d.strip() for d in policy_doc_ids.split(",") if d.strip()]
    policy_context = None
    if doc_ids:
        chunks = policy_service.retrieve_relevant_clauses(control_objective, doc_ids)
        if chunks:
            policy_context = policy_service.format_policy_context(chunks)

    finding = await analyze_evidence(
        control_objective=control_objective,
        control_id=control_id,
        framework=framework,
        audit_area=audit_area,
        risk_appetite=risk_appetite,
        additional_context=additional_context,
        evidence_blocks=evidence_blocks,
        has_images=has_images,
        policy_context=policy_context,
        policy_doc_ids=doc_ids,
    )

    session = get_or_create_session(session_id or None)
    response = build_analysis_response(finding, session, [f.filename for f in files])
    return response


# ─── Session ─────────────────────────────────────────────────────────────────

@router.get("/session/{session_id}")
async def get_session(session_id: str):
    if session_id not in _sessions:
        raise HTTPException(404, "Session not found.")
    return _sessions[session_id]


@router.delete("/session/{session_id}")
async def clear_session(session_id: str):
    _sessions.pop(session_id, None)
    return {"status": "cleared"}


@router.put("/session/{session_id}/finding/{finding_id}/override")
async def override_finding(session_id: str, finding_id: str, body: AuditorOverrideRequest):
    session = _sessions.get(session_id)
    if not session:
        raise HTTPException(404, "Session not found.")
    sf = next((f for f in session.findings if f.finding_id == finding_id), None)
    if not sf:
        raise HTTPException(404, "Finding not found.")
    sf.finding.auditor_override = AuditorOverride(
        risk_rating=body.risk_rating,
        control_assessment=body.control_assessment,
        justification=body.justification,
        overridden_by=body.overridden_by,
        overridden_at=datetime.now(timezone.utc),
    )
    return {"status": "ok", "auditor_override": sf.finding.auditor_override}


# ─── Export ──────────────────────────────────────────────────────────────────

@router.get("/export/pdf/{session_id}/{finding_id}")
async def export_finding_pdf(session_id: str, finding_id: str):
    session = _sessions.get(session_id)
    if not session:
        raise HTTPException(404, "Session not found.")
    sf = next((f for f in session.findings if f.finding_id == finding_id), None)
    if not sf:
        raise HTTPException(404, "Finding not found.")
    pdf = finding_to_pdf(sf.finding)
    return Response(
        content=pdf,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=finding_{finding_id[:8]}.pdf"},
    )


@router.get("/export/pdf/{session_id}")
async def export_session_pdf(session_id: str):
    session = _sessions.get(session_id)
    if not session:
        raise HTTPException(404, "Session not found.")
    findings = [sf.finding for sf in session.findings]
    pdf = findings_to_pdf(findings)
    return Response(
        content=pdf,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=audit_report_{session_id[:8]}.pdf"},
    )


@router.get("/export/json/{session_id}/{finding_id}")
async def export_finding_json(session_id: str, finding_id: str):
    session = _sessions.get(session_id)
    if not session:
        raise HTTPException(404, "Session not found.")
    sf = next((f for f in session.findings if f.finding_id == finding_id), None)
    if not sf:
        raise HTTPException(404, "Finding not found.")
    data = finding_to_json(sf.finding)
    return Response(
        content=data,
        media_type="application/json",
        headers={"Content-Disposition": f"attachment; filename=finding_{finding_id[:8]}.json"},
    )


# ─── Policy Library ──────────────────────────────────────────────────────────

@router.post("/policy/upload")
async def upload_policy(
    file: UploadFile = File(...),
    doc_type: str = Form("Policy"),
    domain_tags: str = Form(""),
    version: str = Form(""),
    effective_date: str = Form(""),
    doc_name: str = Form(""),
):
    content = await file.read()
    tags = [t.strip() for t in domain_tags.split(",") if t.strip()]
    meta = policy_service.ingest_policy(
        file_bytes=content,
        filename=file.filename,
        doc_type=doc_type,
        domain_tags=tags,
        version=version or None,
        effective_date=effective_date or None,
        doc_name=doc_name or None,
    )
    return {
        "doc_id": meta.doc_id,
        "doc_name": meta.doc_name,
        "doc_type": meta.doc_type,
        "domain_tags": meta.domain_tags,
        "page_count": meta.page_count,
        "chunk_count": meta.chunk_count,
    }


@router.delete("/policy/{doc_id}")
async def delete_policy(doc_id: str):
    policy_service.delete_policy(doc_id)
    return {"status": "deleted", "doc_id": doc_id}


@router.get("/policy/list")
async def list_policies():
    return [
        {
            "doc_id": m.doc_id,
            "doc_name": m.doc_name,
            "doc_type": m.doc_type,
            "domain_tags": m.domain_tags,
            "version": m.version,
            "effective_date": m.effective_date,
            "page_count": m.page_count,
            "chunk_count": m.chunk_count,
        }
        for m in policy_service.list_policies()
    ]
