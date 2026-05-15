import axios from 'axios'

const api = axios.create({ baseURL: '/api' })

const analysisCache = new Map()

async function buildCacheKey(files, ctx) {
  const str = files.map(f => f.name + f.size).join('') + ctx.controlObjective + ctx.framework
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str))
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('')
}

export async function analyzeEvidence(files, formData, sessionId) {
  const cacheKey = await buildCacheKey(files, formData)
  if (analysisCache.has(cacheKey)) {
    return analysisCache.get(cacheKey)
  }

  const fd = new FormData()
  files.forEach(f => fd.append('files', f))
  fd.append('control_objective', formData.controlObjective)
  fd.append('control_id', formData.controlId || '')
  fd.append('framework', formData.framework)
  fd.append('audit_area', formData.auditArea)
  fd.append('risk_appetite', formData.riskAppetite)
  fd.append('additional_context', formData.additionalContext || '')
  fd.append('policy_doc_ids', (formData.policyDocIds || []).join(','))
  fd.append('session_id', sessionId || '')

  const { data } = await api.post('/analyze', fd, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })

  analysisCache.set(cacheKey, data)
  return data
}

export async function getSession(sessionId) {
  const { data } = await api.get(`/session/${sessionId}`)
  return data
}

export async function clearSession(sessionId) {
  await api.delete(`/session/${sessionId}`)
}

export async function uploadPolicy(file, meta) {
  const fd = new FormData()
  fd.append('file', file)
  fd.append('doc_type', meta.docType || 'Policy')
  fd.append('domain_tags', (meta.domainTags || []).join(','))
  fd.append('version', meta.version || '')
  fd.append('effective_date', meta.effectiveDate || '')
  fd.append('doc_name', meta.docName || file.name)
  const { data } = await api.post('/policy/upload', fd, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return data
}

export async function deletePolicy(docId) {
  await api.delete(`/policy/${docId}`)
}

export async function listPolicies() {
  const { data } = await api.get('/policy/list')
  return data
}

export function exportPdfUrl(sessionId, findingId) {
  return `/api/export/pdf/${sessionId}/${findingId}`
}

export function exportSessionPdfUrl(sessionId) {
  return `/api/export/pdf/${sessionId}`
}

export function exportJsonUrl(sessionId, findingId) {
  return `/api/export/json/${sessionId}/${findingId}`
}

export async function submitAuditorOverride(sessionId, findingId, override) {
  const { data } = await api.put(
    `/session/${sessionId}/finding/${findingId}/override`,
    override,
    { headers: { 'Content-Type': 'application/json' } }
  )
  return data
}
