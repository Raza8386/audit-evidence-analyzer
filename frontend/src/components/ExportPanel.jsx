import { Download, FileJson, FileText } from 'lucide-react'
import { exportPdfUrl, exportJsonUrl } from '../api/client'

/**
 * Export buttons for a single finding.
 * @param {{ sessionId: string, findingId: string }} props
 */
export default function ExportPanel({ sessionId, findingId }) {
  if (!sessionId || !findingId) return null

  const btn = (href, Icon, label) => (
    <a
      href={href}
      download
      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-blue-100 dark:hover:bg-blue-900/30 hover:text-blue-700 dark:hover:text-blue-300 transition-colors"
    >
      <Icon className="w-3.5 h-3.5" />
      {label}
    </a>
  )

  return (
    <div className="flex flex-wrap gap-2">
      {btn(exportPdfUrl(sessionId, findingId), Download, 'PDF')}
      {btn(exportJsonUrl(sessionId, findingId), FileJson, 'JSON')}
    </div>
  )
}
