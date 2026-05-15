from pydantic import BaseModel, Field
from typing import Optional
from enum import Enum
from datetime import datetime


class ControlAssessment(str, Enum):
    EFFECTIVE = "EFFECTIVE"
    PARTIALLY_EFFECTIVE = "PARTIALLY_EFFECTIVE"
    INEFFECTIVE = "INEFFECTIVE"


class RiskRating(str, Enum):
    CRITICAL = "Critical"
    HIGH = "High"
    MEDIUM = "Medium"
    LOW = "Low"
    INFORMATIONAL = "Informational"


class ComplianceStatus(str, Enum):
    COMPLIANT = "COMPLIANT"
    NON_COMPLIANT = "NON-COMPLIANT"
    PARTIALLY_COMPLIANT = "PARTIALLY_COMPLIANT"
    NOT_ASSESSED = "NOT_ASSESSED"
    NOT_APPLICABLE = "NOT_APPLICABLE"


class PolicyVerdict(str, Enum):
    COMPLIANT = "COMPLIANT"
    NON_COMPLIANT = "NON-COMPLIANT"
    PARTIALLY_COMPLIANT = "PARTIALLY_COMPLIANT"
    NOT_ASSESSED = "NOT_ASSESSED"


class RegulatoryMapping(BaseModel):
    framework: str = ""
    specific_clause: str = ""
    compliance_gap: str = ""


class PolicyReference(BaseModel):
    policy_name: str = ""
    policy_type: str = ""
    relevant_clause: str = ""
    compliance_status: ComplianceStatus = ComplianceStatus.NOT_ASSESSED
    gap_description: str = ""


class PolicyCompliance(BaseModel):
    policies_referenced: list[PolicyReference] = []
    overall_policy_compliance: PolicyVerdict = PolicyVerdict.NOT_ASSESSED
    policy_gap_summary: str = "No internal policies provided for assessment."


class DualAssessment(BaseModel):
    regulatory_verdict: ControlAssessment = ControlAssessment.PARTIALLY_EFFECTIVE
    policy_verdict: PolicyVerdict = PolicyVerdict.NOT_ASSESSED
    combined_risk_rating: RiskRating = RiskRating.MEDIUM
    escalation_required: bool = False
    escalation_reason: Optional[str] = None


class KSARegulatoryMapping(BaseModel):
    sama_csf_domain: Optional[str] = None
    nca_ecc_control: Optional[str] = None
    pdpl_article: Optional[str] = None
    compliance_status: ComplianceStatus = ComplianceStatus.NOT_APPLICABLE


class AuditorOverride(BaseModel):
    risk_rating: Optional[RiskRating] = None
    control_assessment: Optional[ControlAssessment] = None
    justification: str = ""
    overridden_by: str = ""
    overridden_at: Optional[datetime] = None


class TokenUsage(BaseModel):
    input_tokens: int = 0
    output_tokens: int = 0
    cache_read_tokens: int = 0
    cache_write_tokens: int = 0
    estimated_cost_usd: float = 0.0


class FindingCard(BaseModel):
    control_id: str = ""
    control_objective: str = ""
    framework: str = ""
    audit_area: str = ""
    control_assessment: ControlAssessment = ControlAssessment.PARTIALLY_EFFECTIVE
    risk_rating: RiskRating = RiskRating.MEDIUM
    confidence_score: float = Field(default=0.5, ge=0.0, le=1.0)
    observations: list[str] = []
    root_cause: str = ""
    impact: str = ""
    recommendation: str = ""
    management_action_plan: str = ""
    iia_standard_reference: str = ""
    regulatory_mapping: RegulatoryMapping = RegulatoryMapping()
    evidence_summary: str = ""
    auditor_notes: str = ""
    policy_compliance: PolicyCompliance = PolicyCompliance()
    dual_assessment: Optional[DualAssessment] = None
    ksa_regulatory_mapping: Optional[KSARegulatoryMapping] = None
    token_usage: TokenUsage = TokenUsage()
    auditor_override: Optional[AuditorOverride] = None


class AuditorOverrideRequest(BaseModel):
    risk_rating: Optional[RiskRating] = None
    control_assessment: Optional[ControlAssessment] = None
    justification: str = ""
    overridden_by: str = ""


class AnalysisRequest(BaseModel):
    control_objective: str
    control_id: Optional[str] = ""
    framework: str = "ISO 27001"
    audit_area: str = "Access Management"
    risk_appetite: str = "Medium"
    additional_context: Optional[str] = ""
    policy_doc_ids: list[str] = []


class AnalysisResponse(BaseModel):
    session_id: str
    finding_id: str
    finding: FindingCard
    status: str = "success"
    error: Optional[str] = None
