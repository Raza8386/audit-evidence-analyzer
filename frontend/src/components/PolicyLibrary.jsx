import { useState, useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { BookOpen, Trash2, UploadCloud, ChevronDown, ChevronUp } from 'lucide-react'
import { uploadPolicy, deletePolicy } from '../api/client'

const DOC_TYPES = ['Policy', 'Procedure', 'Standard', 'Guideline', 'Framework', 'Regulation']
const DOMAIN_OPTIONS = [
  'Access Management', 'Change Management', 'Incident Response',
  'BCP/DR', 'Data Protection', 'Cloud Security', 'Network Security',
  'Vendor Management', 'Acceptable Use', 'HR Security', 'Physical Security', 'Audit Charter',
]

/**
 * Policy library panel — upload, list, delete P&P documents.
 * @param {{ policies: object[], onUpdate: () => void }} props
 */
export default function PolicyLibrary({ policies, onUpdate }) {
  const [open, setOpen] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [meta, setMeta] = useState({ docType: 'Policy', domainTags: [], version: '', effectiveDate: '' })

  const onDrop = useCallback(async (files) => {
    if (!files.length) return
    setUploading(true)
    try {
      for (const f of files) {
        await uploadPolicy(f, { ...meta, docName: f.name })
      }
      onUpdate()
    } finally {
      setUploading(false)
    }
  }, [meta, onUpdate])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/pdf': ['.pdf'], 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'], 'text/plain': ['.txt', '.md'] },
    multiple: true,
  })

  const handleDelete = async (docId) => {
    await deletePolicy(docId)
    onUpdate()
  }

  const toggleTag = (tag) => {
    setMeta(m => ({
      ...m,
      domainTags: m.domainTags.includes(tag) ? m.domainTags.filter(t => t !== tag) : [...m.domainTags, tag],
    }))
  }

  return (
    <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-4 py-3 bg-slate-50 dark:bg-slate-800 text-sm font-semibold text-slate-700 dark:text-slate-300"
      >
        <div className="flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-blue-500" />
          Policy Library
          {policies.length > 0 && (
            <span className="bg-blue-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">{policies.length}</span>
          )}
        </div>
        {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
      </button>

      {open && (
        <div className="p-4 space-y-4 bg-white dark:bg-slate-900">
          {/* Upload meta */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs text-slate-500 mb-1">Type</label>
              <select
                value={meta.docType}
                onChange={e => setMeta(m => ({ ...m, docType: e.target.value }))}
                className="w-full text-xs border border-slate-300 dark:border-slate-600 rounded-lg px-2 py-1.5 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                {DOC_TYPES.map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">Version</label>
              <input
                type="text"
                value={meta.version}
                onChange={e => setMeta(m => ({ ...m, version: e.target.value }))}
                placeholder="e.g. v2.1"
                className="w-full text-xs border border-slate-300 dark:border-slate-600 rounded-lg px-2 py-1.5 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-500 mb-1">Domain Tags</label>
            <div className="flex flex-wrap gap-1">
              {DOMAIN_OPTIONS.map(tag => (
                <button
                  key={tag}
                  onClick={() => toggleTag(tag)}
                  className={`text-xs px-2 py-0.5 rounded-full border transition-colors ${
                    meta.domainTags.includes(tag)
                      ? 'bg-blue-500 text-white border-blue-500'
                      : 'border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-400 hover:border-blue-400'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>

          {/* Drop zone */}
          <div
            {...getRootProps()}
            className={`border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition-colors text-xs
              ${isDragActive ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' : 'border-slate-300 dark:border-slate-600 hover:border-blue-400'}`}
          >
            <input {...getInputProps()} />
            <UploadCloud className="mx-auto mb-1 w-5 h-5 text-slate-400" />
            {uploading ? (
              <p className="text-blue-600 font-medium">Uploading & indexing…</p>
            ) : (
              <p className="text-slate-500">{isDragActive ? 'Drop policy files…' : 'Drop PDF, DOCX, or TXT policy files here'}</p>
            )}
          </div>

          {/* Policy list */}
          {policies.length > 0 && (
            <div className="space-y-2">
              {policies.map(p => (
                <div key={p.doc_id} className="flex items-start justify-between gap-2 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-slate-700 dark:text-slate-300 truncate">{p.doc_name}</p>
                    <p className="text-xs text-slate-400">{p.doc_type} · {p.page_count} pages · {p.chunk_count} chunks</p>
                    {p.domain_tags?.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1">
                        {p.domain_tags.map(t => (
                          <span key={t} className="text-xs bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 px-1.5 py-0.5 rounded">{t}</span>
                        ))}
                      </div>
                    )}
                  </div>
                  <button
                    onClick={() => handleDelete(p.doc_id)}
                    className="shrink-0 text-slate-400 hover:text-red-500 mt-0.5"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
