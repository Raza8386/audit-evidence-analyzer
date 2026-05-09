import { useState } from 'react'
import { ChevronDown, ChevronUp, Copy, CheckCircle, XCircle, AlertCircle, AlertTriangle } from 'lucide-react'
import RiskBadge from './RiskBadge'
import ConfidenceMeter from './ConfidenceMeter'
import ExportPanel from './ExportPanel'

const ASSESSMENT_ICON = {
  EFFECTIVE: <CheckCircle className="w-5 h-5 text-green-600" />,
  PARTIALLY_EFFECTIVE: <AlertCircle className="w-5 h-5 text-amber-500" />,
  INEFFECTIVE: <XCircle className="w-5 h-5 text-red-600" />,
}

const COMPLIANCE_PILL = {
  COMPLIANT: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
  'NON-COMPLIANT': 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
  PARTIALLY_COMPLIANT: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
  NOT_ASSESSED: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400',
}

function Section({ title, children, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="border-b border-slate-200 dark:border-slate-700 last:border-0">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between py-3 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
      >
        {title}
        {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
      </button>
      {open && <div className="pb-4 text-sm text-slate-700 dark:text-slate-300 space-y-1">{children}</div>}
    </div>
  )
}

function CopyField({ label, value }) {
  const [copied, setCopied] = useState(false)
  const copy = () => {
    navigator.clipboard.writeText(value)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }
  return (
    <div className="flex items-start justify-between gap-2">
      <div className="flex-1">
        <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">{label}</p>
        <p className="text-sm text-slate-700 dark:text-slate-300 mt-0.5 whitespace-pre-wrap">{value || '—'}</p>
      </div>
      <button onClick={copy} className="shrink-0 mt-1 text-slate-400 hover:text-blue-500" title="Copy">
        {copied ? <CheckCircle className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
      </button>
    </div>
  )
}

/**
 * Main audit finding display card.
 * @param {{ finding: object, sessionId: string, findingId: string }} props
 */
export default function FindingCard({ finding, sessionId, findingId }) {
  if (!finding) return null

  const dual = finding.dual_assessment
  const policy = finding.policy_compliance

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden flex flex-col">
      {/* Escalation banner */}
      {dual?.escalation_required && (
        <div className="bg-red-600 text-white px-4 py-2 flex items-center gap-2 text-sm font-medium">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          Escalation Required: {dual.escalation_reason}
        </div>
      )}

      {/* Header */}
      <div className="p-5 border-b border-slate-200 dark:border-slate-700">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex-1">
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mb-1">
              {finding.framework} · {finding.audit_area}
              {finding.control_id && <> · <span className="font-mono">{finding.control_id}</span></>}
            </p>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 leading-snug">
              {finding.control_objective}
            </h2>
          </div>
          <RiskBadge rating={finding.risk_rating} />
        </div>

        {/* Dual assessment chips */}
        <div className="flex flex-wrap gap-2 mb-4">
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-700 text-xs font-medium">
            {ASSESSMENT_ICON[finding.control_assessment]}
            <span>Regulatory: {finding.control_assessment?.replace(/_/g, ' ')}</span>
          </div>
          {dual && (
            <span className={`px-3 py-1 rounded-full text-xs font-medium ${COMPLIANCE_PILL[dual.policy_verdict] || COMPLIANCE_PILL.NOT_ASSESSED}`}>
              Policy: {dual.policy_verdict?.replace(/-/g, ' ')}
            </span>
          )}
        </div>

        <ConfidenceMeter score={finding.confidence_score} />
      </div>

      {/* Sections */}
      <div className="px-5 flex-1 overflow-y-auto">
        <Section title="Evidence Summary" defaultOpen>
          <p className="whitespace-pre-wrap">{finding.evidence_summary || '—'}</p>
        </Section>

        <Section title="Observations" defaultOpen>
          <ul className="list-disc list-inside space-y-1">
            {(finding.observations || []).map((o, i) => <li key={i}>{o}</li>)}
          </ul>
        </Section>

        <Section title="Root Cause Analysis (5-Why)">
          <p className="whitespace-pre-wrap">{finding.root_cause || '—'}</p>
        </Section>

        <Section title="Impact">
          <p className="whitespace-pre-wrap">{finding.impact || '—'}</p>
        </Section>

        <Section title="Recommendation">
          <CopyField label="Recommendation" value={finding.recommendation} />
        </Section>

        <Section title="Management Action Plan">
          <CopyField label="MAP Template" value={finding.management_action_plan} />
        </Section>

        <Section title="Regulatory Mapping">
          <CopyField label="Framework / Clause" value={`${finding.regulatory_mapping?.framework} — ${finding.regulatory_mapping?.specific_clause}`} />
          <CopyField label="Compliance Gap" value={finding.regulatory_mapping?.compliance_gap} />
          <CopyField label="IIA Standard Reference" value={finding.iia_standard_reference} />
        </Section>

        {policy?.policies_referenced?.length > 0 && (
          <Section title={`Policy Compliance (${policy.policies_referenced.length} policies)`}>
            <p className="mb-3 text-xs text-slate-500">{policy.policy_gap_summary}</p>
            {policy.policies_referenced.map((pr, i) => (
              <div key={i} className="mb-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-semibold text-slate-800 dark:text-slate-200 text-xs">{pr.policy_name}</span>
                  <span className="text-xs text-slate-400">[{pr.policy_type}]</span>
                  <span className={`ml-auto text-xs px-2 py-0.5 rounded-full font-medium ${COMPLIANCE_PILL[pr.compliance_status] || ''}`}>
                    {pr.compliance_status?.replace(/-/g, ' ')}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 mb-1"><b>Clause:</b> {pr.relevant_clause}</p>
                <p className="text-xs text-slate-600 dark:text-slate-400"><b>Gap:</b> {pr.gap_description}</p>
              </div>
            ))}
          </Section>
        )}
      </div>

      {/* Footer: token usage + export */}
      <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 space-y-3">
        {finding.token_usage && (
          <p className="text-xs text-slate-400">
            Tokens: {finding.token_usage.input_tokens} in / {finding.token_usage.output_tokens} out
            {' '}(cache hit: {finding.token_usage.cache_read_tokens})
            {' '}· Est. cost: ${finding.token_usage.estimated_cost_usd?.toFixed(4)}
          </p>
        )}
        <ExportPanel sessionId={sessionId} findingId={findingId} />
      </div>
    </div>
  )
}
