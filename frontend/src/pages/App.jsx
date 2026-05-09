import { useState, useEffect, useCallback } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Moon, Sun, Trash2, Download, ShieldCheck, AlertCircle } from 'lucide-react'
import UploadZone from '../components/UploadZone'
import ControlForm from '../components/ControlForm'
import FindingCard from '../components/FindingCard'
import SkeletonCard from '../components/SkeletonCard'
import SessionHistory from '../components/SessionHistory'
import PolicyLibrary from '../components/PolicyLibrary'
import { analyzeEvidence, listPolicies, clearSession, exportSessionPdfUrl } from '../api/client'

const DEFAULT_FORM = {
  controlObjective: '',
  controlId: '',
  framework: 'SAMA CSF',
  auditArea: 'Access Management',
  riskAppetite: 'Medium',
  additionalContext: '',
  policyDocIds: [],
}

export default function App() {
  const [dark, setDark] = useState(() => localStorage.getItem('theme') === 'dark')
  const [files, setFiles] = useState([])
  const [form, setForm] = useState(DEFAULT_FORM)
  const [sessionId, setSessionId] = useState(() => localStorage.getItem('session_id') || '')
  const [findings, setFindings] = useState([])
  const [activeFindingId, setActiveFindingId] = useState(null)
  const [toast, setToast] = useState(null)
  const [policies, setPolicies] = useState([])

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    localStorage.setItem('theme', dark ? 'dark' : 'light')
  }, [dark])

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3000)
  }

  const loadPolicies = useCallback(async () => {
    try {
      const data = await listPolicies()
      setPolicies(data)
    } catch {}
  }, [])

  useEffect(() => { loadPolicies() }, [loadPolicies])

  const analysisMutation = useMutation({
    mutationFn: () => analyzeEvidence(files, form, sessionId),
    onSuccess: (data) => {
      setSessionId(data.session_id)
      localStorage.setItem('session_id', data.session_id)
      const sf = { finding_id: data.finding_id, finding: data.finding }
      setFindings(prev => {
        const exists = prev.find(f => f.finding_id === data.finding_id)
        if (exists) return prev.map(f => f.finding_id === data.finding_id ? sf : f)
        return [sf, ...prev]
      })
      setActiveFindingId(data.finding_id)
      showToast('Analysis complete')
    },
    onError: (err) => {
      showToast(err?.response?.data?.detail || 'Analysis failed. Check API key and try again.', 'error')
    },
  })

  const handleAnalyze = () => {
    if (!form.controlObjective.trim()) {
      showToast('Control Objective is required.', 'error')
      return
    }
    if (!files.length) {
      showToast('Upload at least one evidence file.', 'error')
      return
    }
    analysisMutation.mutate()
  }

  const handleClearSession = async () => {
    if (sessionId) await clearSession(sessionId).catch(() => {})
    setSessionId('')
    setFindings([])
    setActiveFindingId(null)
    setFiles([])
    setForm(DEFAULT_FORM)
    localStorage.removeItem('session_id')
    showToast('Session cleared')
  }

  const handleFormChange = (key, value) => setForm(prev => ({ ...prev, [key]: value }))

  const handlePolicyToggle = (docId) => {
    setForm(prev => ({
      ...prev,
      policyDocIds: prev.policyDocIds.includes(docId)
        ? prev.policyDocIds.filter(id => id !== docId)
        : [...prev.policyDocIds, docId],
    }))
  }

  const activeFinding = findings.find(f => f.finding_id === activeFindingId)

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col">
      {/* Navbar */}
      <header className="h-14 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center px-6 gap-4 shrink-0">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-blue-600" />
          <span className="font-bold text-slate-900 dark:text-slate-100 text-sm tracking-tight">
            Audit Evidence Analyzer
          </span>
        </div>
        <div className="ml-auto flex items-center gap-3">
          {sessionId && findings.length > 0 && (
            <a
              href={exportSessionPdfUrl(sessionId)}
              download
              className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-blue-900/20 hover:text-blue-700 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Export All ({findings.length})
            </a>
          )}
          {findings.length > 0 && (
            <button
              onClick={handleClearSession}
              className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-red-600 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear Session
            </button>
          )}
          <button
            onClick={() => setDark(!dark)}
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Main layout */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left sidebar */}
        <aside className="w-[380px] shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col overflow-y-auto">
          <div className="p-5 space-y-5 flex-1">
            <PolicyLibrary policies={policies} onUpdate={loadPolicies} />

            <div>
              <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">Evidence Upload</h3>
              <UploadZone files={files} onChange={setFiles} />
            </div>

            <div>
              <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">Control Context</h3>
              <ControlForm
                form={form}
                onChange={handleFormChange}
                policies={policies}
                onPolicyToggle={handlePolicyToggle}
              />
            </div>

            <button
              onClick={handleAnalyze}
              disabled={analysisMutation.isPending}
              className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-semibold transition-colors"
            >
              {analysisMutation.isPending ? 'Analyzing…' : 'Analyze Evidence'}
            </button>

            <SessionHistory
              findings={findings}
              activeFindingId={activeFindingId}
              onSelect={setActiveFindingId}
            />
          </div>
        </aside>

        {/* Right panel */}
        <main className="flex-1 overflow-y-auto p-6">
          {analysisMutation.isPending ? (
            <SkeletonCard />
          ) : activeFinding ? (
            <FindingCard
              finding={activeFinding.finding}
              sessionId={sessionId}
              findingId={activeFinding.finding_id}
            />
          ) : (
            <EmptyState />
          )}
        </main>
      </div>

      {/* Toast */}
      {toast && (
        <div className={`fixed bottom-6 right-6 flex items-center gap-2 px-4 py-3 rounded-xl shadow-lg text-sm font-medium z-50 transition-all
          ${toast.type === 'error' ? 'bg-red-600 text-white' : 'bg-green-600 text-white'}`}>
          {toast.type === 'error' ? <AlertCircle className="w-4 h-4" /> : <ShieldCheck className="w-4 h-4" />}
          {toast.msg}
        </div>
      )}
    </div>
  )
}

function EmptyState() {
  return (
    <div className="h-full flex flex-col items-center justify-center text-center px-8">
      <ShieldCheck className="w-12 h-12 text-slate-300 dark:text-slate-700 mb-4" />
      <h2 className="text-lg font-semibold text-slate-600 dark:text-slate-400 mb-2">No analysis yet</h2>
      <p className="text-sm text-slate-400 dark:text-slate-500 max-w-sm">
        Upload evidence files (screenshots, logs, configs, PDFs) and fill in the control
        context on the left, then click <strong>Analyze Evidence</strong>.
      </p>
      <div className="mt-6 grid grid-cols-3 gap-3 text-xs text-slate-400">
        {['IAM Screenshots', 'Firewall Configs', 'Access Logs', 'Policy PDFs', 'Network Diagrams', 'Audit Reports'].map(t => (
          <div key={t} className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">{t}</div>
        ))}
      </div>
    </div>
  )
}
