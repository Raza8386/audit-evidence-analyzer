import { useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { UploadCloud, X } from 'lucide-react'
import EvidencePreview from './EvidencePreview'

const ACCEPTED = {
  'image/*': ['.png', '.jpg', '.jpeg', '.gif', '.webp'],
  'application/pdf': ['.pdf'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
  'text/plain': ['.txt', '.log', '.csv', '.yaml', '.yml'],
  'application/json': ['.json'],
  'application/xml': ['.xml'],
  'text/xml': ['.xml'],
}

/**
 * Drag-and-drop evidence upload zone.
 * @param {{ files: File[], onChange: (files: File[]) => void }} props
 */
export default function UploadZone({ files, onChange }) {
  const onDrop = useCallback((accepted) => {
    const merged = [...files, ...accepted].slice(0, 10)
    onChange(merged)
  }, [files, onChange])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: ACCEPTED,
    maxSize: 20 * 1024 * 1024,
    multiple: true,
  })

  const remove = (idx) => onChange(files.filter((_, i) => i !== idx))

  return (
    <div className="space-y-3">
      <div
        {...getRootProps()}
        className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors
          ${isDragActive
            ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
            : 'border-slate-300 dark:border-slate-600 hover:border-blue-400 dark:hover:border-blue-500 bg-white dark:bg-slate-800'
          }`}
      >
        <input {...getInputProps()} />
        <UploadCloud className="mx-auto mb-2 w-8 h-8 text-slate-400" />
        {isDragActive ? (
          <p className="text-sm text-blue-600 font-medium">Drop evidence files here…</p>
        ) : (
          <>
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Drag & drop evidence files
            </p>
            <p className="text-xs text-slate-400 mt-1">
              PNG, JPG, PDF, DOCX, TXT, LOG, CSV, YAML, JSON, XML · Max 20MB · Up to 10 files
            </p>
          </>
        )}
      </div>

      {files.length > 0 && (
        <div className="space-y-1">
          {files.map((f, i) => (
            <div key={i} className="flex items-center justify-between text-xs bg-slate-100 dark:bg-slate-800 rounded-lg px-3 py-2">
              <span className="truncate text-slate-700 dark:text-slate-300 max-w-[200px]">{f.name}</span>
              <button onClick={() => remove(i)} className="ml-2 text-slate-400 hover:text-red-500">
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      <EvidencePreview files={files} />
    </div>
  )
}
