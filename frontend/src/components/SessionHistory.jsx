import { Clock, ChevronRight } from 'lucide-react'
import RiskBadge from './RiskBadge'

/**
 * Sidebar list of previous findings in the current session.
 * @param {{ findings: object[], activeFindingId: string, onSelect: (id) => void }} props
 */
export default function SessionHistory({ findings, activeFindingId, onSelect }) {
  if (!findings.length) return null

  return (
    <div className="mt-4">
      <div className="flex items-center gap-2 mb-2">
        <Clock className="w-3.5 h-3.5 text-slate-400" />
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Session History ({findings.length})
        </span>
      </div>
      <div className="space-y-1">
        {findings.map((sf) => (
          <button
            key={sf.finding_id}
            onClick={() => onSelect(sf.finding_id)}
            className={`w-full text-left px-3 py-2.5 rounded-lg border transition-colors flex items-center gap-2
              ${activeFindingId === sf.finding_id
                ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                : 'border-transparent hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
          >
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-slate-700 dark:text-slate-300 truncate">
                {sf.finding.control_objective}
              </p>
              <div className="flex items-center gap-2 mt-1">
                <RiskBadge rating={sf.finding.risk_rating} size="sm" />
                <span className="text-xs text-slate-400">{sf.finding.framework}</span>
              </div>
            </div>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          </button>
        ))}
      </div>
    </div>
  )
}
