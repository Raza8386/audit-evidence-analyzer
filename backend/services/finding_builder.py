from ..models.finding import FindingCard, AnalysisResponse
from ..models.session import Session, SessionFinding
import uuid


def build_analysis_response(
    finding: FindingCard,
    session: Session,
    file_names: list[str],
) -> AnalysisResponse:
    session_finding = SessionFinding(
        finding=finding,
        file_names=file_names,
    )
    session.findings.append(session_finding)

    return AnalysisResponse(
        session_id=session.session_id,
        finding_id=session_finding.finding_id,
        finding=finding,
        status="success",
    )
