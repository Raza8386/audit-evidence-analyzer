SYSTEM_PROMPT = """You are a senior IT/Cybersecurity Auditor (IIA, COSO, COBIT, ISO 27001, SAMA CSF,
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

When no internal policies are provided, set policy_compliance.overall_policy_compliance
to "NOT_ASSESSED" and policy_gap_summary to "No internal policies provided for assessment."
"""


CORE_SCHEMA = {
    "control_id": "string",
    "control_objective": "string",
    "framework": "string",
    "audit_area": "string",
    "control_assessment": "EFFECTIVE | PARTIALLY_EFFECTIVE | INEFFECTIVE",
    "risk_rating": "Critical | High | Medium | Low | Informational",
    "confidence_score": "float 0.0-1.0",
    "observations": ["string"],
    "root_cause": "string using 5-Why methodology",
    "impact": "string",
    "recommendation": "string",
    "management_action_plan": "string following SMART criteria",
    "iia_standard_reference": "string",
    "regulatory_mapping": {
        "framework": "string",
        "specific_clause": "string",
        "compliance_gap": "string",
    },
    "evidence_summary": "string",
    "auditor_notes": "string",
    "token_usage": {
        "input_tokens": 0,
        "output_tokens": 0,
        "cache_read_tokens": 0,
        "cache_write_tokens": 0,
        "estimated_cost_usd": 0.0,
    },
}

POLICY_SCHEMA = {
    "policy_compliance": {
        "policies_referenced": [
            {
                "policy_name": "string",
                "policy_type": "Policy | Procedure | Standard | Guideline",
                "relevant_clause": "string",
                "compliance_status": "COMPLIANT | NON-COMPLIANT | PARTIALLY_COMPLIANT | NOT_ASSESSED",
                "gap_description": "string",
            }
        ],
        "overall_policy_compliance": "COMPLIANT | NON-COMPLIANT | PARTIALLY_COMPLIANT | NOT_ASSESSED",
        "policy_gap_summary": "string",
    },
    "dual_assessment": {
        "regulatory_verdict": "EFFECTIVE | PARTIALLY_EFFECTIVE | INEFFECTIVE",
        "policy_verdict": "COMPLIANT | NON-COMPLIANT | PARTIALLY_COMPLIANT | NOT_ASSESSED",
        "combined_risk_rating": "Critical | High | Medium | Low | Informational",
        "escalation_required": False,
        "escalation_reason": "string or null",
    },
}

KSA_REGULATORY_SCHEMA = {
    "ksa_regulatory_mapping": {
        "sama_csf_domain": "string or null",
        "nca_ecc_control": "string or null",
        "pdpl_article": "string or null",
        "compliance_status": "COMPLIANT | NON-COMPLIANT | PARTIALLY_COMPLIANT | NOT_APPLICABLE",
    }
}


def build_user_prompt(
    control_objective: str,
    control_id: str,
    framework: str,
    audit_area: str,
    risk_appetite: str,
    additional_context: str,
    evidence_blocks: list,
    policy_context: str | None,
    has_policies: bool,
    is_ksa: bool,
) -> list:
    schema = {**CORE_SCHEMA}
    if has_policies:
        schema.update(POLICY_SCHEMA)
    if is_ksa:
        schema.update(KSA_REGULATORY_SCHEMA)

    import json
    schema_str = json.dumps(schema, indent=2)

    policy_section = ""
    if policy_context:
        policy_section = f"""
INTERNAL POLICIES & PROCEDURES CONTEXT:
The following clauses from the organization's internal policies are relevant
to this control assessment. Cross-reference evidence against these clauses
and identify any gaps between what the policy requires and what the evidence demonstrates.

{policy_context}
---
"""

    text_block = {
        "type": "text",
        "text": f"""CONTROL ASSESSMENT REQUEST

Control Objective: {control_objective}
Control ID: {control_id or 'Not specified'}
Framework: {framework}
Audit Area: {audit_area}
Risk Appetite: {risk_appetite}
Additional Context: {additional_context or 'None'}
{policy_section}
OUTPUT SCHEMA (respond with ONLY this JSON structure, no other text):
{schema_str}

EVIDENCE TO ANALYZE:""",
    }

    return [text_block] + evidence_blocks
