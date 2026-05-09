import json
import re
from typing import Optional

import anthropic

from ..config import get_settings, KSA_FRAMEWORKS
from ..models.finding import FindingCard, TokenUsage
from ..prompts.system_prompt import SYSTEM_PROMPT, build_user_prompt


def select_model(
    evidence_count: int,
    has_images: bool,
    has_policies: bool,
    total_text_chars: int,
) -> str:
    if has_images or has_policies or evidence_count > 2 or total_text_chars > 3000:
        return "claude-opus-4-5"
    return "claude-haiku-4-5-20251001"


def select_max_tokens(has_policies: bool, model: str) -> int:
    if has_policies:
        return 6000
    return 4096


def _extract_json(raw: str) -> str:
    """Strip markdown fences and extract the JSON object from Claude's response."""
    raw = raw.strip()
    # Remove opening fence: ```json or ```
    raw = re.sub(r'^```(?:json)?\s*', '', raw)
    # Remove closing fence
    raw = re.sub(r'\s*```\s*$', '', raw)
    raw = raw.strip()
    # If it still doesn't start with {, find the first { to }
    if not raw.startswith('{'):
        match = re.search(r'\{.*\}', raw, re.DOTALL)
        if match:
            return match.group(0)
    return raw


def _calculate_cost(usage: anthropic.types.Usage) -> float:
    input_t = getattr(usage, 'input_tokens', 0)
    output_t = getattr(usage, 'output_tokens', 0)
    cache_read = getattr(usage, 'cache_read_input_tokens', 0)
    cache_write = getattr(usage, 'cache_creation_input_tokens', 0)
    return (
        input_t * 0.000003
        + output_t * 0.000015
        + cache_read * 0.0000003
        + cache_write * 0.00000375
    )


def _parse_finding(
    raw_json: str,
    control_objective: str,
    framework: str,
    audit_area: str,
    usage: anthropic.types.Usage,
) -> FindingCard:
    # Always strip fences first — Claude often wraps output in ```json blocks
    cleaned = _extract_json(raw_json)
    data = json.loads(cleaned)  # raises JSONDecodeError if still invalid

    data.setdefault("control_objective", control_objective)
    data.setdefault("framework", framework)
    data.setdefault("audit_area", audit_area)

    token_usage = TokenUsage(
        input_tokens=getattr(usage, 'input_tokens', 0),
        output_tokens=getattr(usage, 'output_tokens', 0),
        cache_read_tokens=getattr(usage, 'cache_read_input_tokens', 0),
        cache_write_tokens=getattr(usage, 'cache_creation_input_tokens', 0),
        estimated_cost_usd=_calculate_cost(usage),
    )
    data["token_usage"] = token_usage.model_dump()

    return FindingCard.model_validate(data)


async def analyze_evidence(
    control_objective: str,
    control_id: str,
    framework: str,
    audit_area: str,
    risk_appetite: str,
    additional_context: str,
    evidence_blocks: list[dict],
    has_images: bool,
    policy_context: Optional[str] = None,
    policy_doc_ids: Optional[list[str]] = None,
) -> FindingCard:
    settings = get_settings()
    client = anthropic.Anthropic(api_key=settings.anthropic_api_key)

    has_policies = bool(policy_context)
    is_ksa = framework in KSA_FRAMEWORKS

    total_text_chars = sum(
        len(b.get("text", ""))
        for b in evidence_blocks
        if b.get("type") == "text"
    )
    model = select_model(
        evidence_count=len(evidence_blocks),
        has_images=has_images,
        has_policies=has_policies,
        total_text_chars=total_text_chars,
    )
    max_tokens = select_max_tokens(has_policies, model)

    user_blocks = build_user_prompt(
        control_objective=control_objective,
        control_id=control_id,
        framework=framework,
        audit_area=audit_area,
        risk_appetite=risk_appetite,
        additional_context=additional_context,
        evidence_blocks=evidence_blocks,
        policy_context=policy_context,
        has_policies=has_policies,
        is_ksa=is_ksa,
    )

    def _call_claude(blocks: list) -> anthropic.types.Message:
        return client.messages.create(
            model=model,
            max_tokens=max_tokens,
            system=[
                {
                    "type": "text",
                    "text": SYSTEM_PROMPT,
                    "cache_control": {"type": "ephemeral"},
                }
            ],
            messages=[{"role": "user", "content": blocks}],
        )

    import asyncio
    loop = asyncio.get_event_loop()
    response = await loop.run_in_executor(None, _call_claude, user_blocks)

    raw = response.content[0].text

    try:
        return _parse_finding(raw, control_objective, framework, audit_area, response.usage)
    except json.JSONDecodeError:
        # Retry once — tell Claude to return pure JSON only
        repair_blocks = user_blocks + [
            {
                "type": "text",
                "text": (
                    "Your previous response was not valid JSON. "
                    "Respond ONLY with the raw JSON object — no markdown fences, no explanation."
                ),
            }
        ]
        response2 = await loop.run_in_executor(None, _call_claude, repair_blocks)
        raw2 = response2.content[0].text
        return _parse_finding(raw2, control_objective, framework, audit_area, response2.usage)
