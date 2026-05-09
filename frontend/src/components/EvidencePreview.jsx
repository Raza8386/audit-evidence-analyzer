import { FileText, Image, File } from 'lucide-react'

const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/jpg', 'image/gif', 'image/webp']

/**
 * Grid preview of uploaded evidence files.
 * @param {{ files: File[] }} props
 */
export default function EvidencePreview({ files }) {
  if (!files.length) return null

  return (
    <div className="mt-3">
      <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
        Evidence files ({files.length})
      </p>
      <div className="grid grid-cols-2 gap-2">
        {files.map((file, i) => (
          <FileThumb key={i} file={file} />
        ))}
      </div>
    </div>
  )
}

function FileThumb({ file }) {
  const isImage = IMAGE_TYPES.includes(file.type)
  const url = isImage ? URL.createObjectURL(file) : null
  const kb = (file.size / 1024).toFixed(0)

  return (
    <div className="flex items-center gap-2 p-2 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
      {isImage ? (
        <img src={url} alt={file.name} className="w-10 h-10 object-cover rounded" />
      ) : (
        <div className="w-10 h-10 flex items-center justify-center rounded bg-slate-200 dark:bg-slate-700">
          <FileText className="w-5 h-5 text-slate-500" />
        </div>
      )}
      <div className="flex-1 min-w-0">
        <p className="text-xs font-medium truncate text-slate-700 dark:text-slate-300">{file.name}</p>
        <p className="text-xs text-slate-400">{kb} KB</p>
      </div>
    </div>
  )
}
