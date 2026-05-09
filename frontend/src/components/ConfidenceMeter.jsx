import { useEffect, useState } from 'react'

/**
 * Animated confidence score progress bar.
 * @param {{ score: number }} props  score is 0.0–1.0
 */
export default function ConfidenceMeter({ score }) {
  const [width, setWidth] = useState(0)
  const pct = Math.round(score * 100)

  useEffect(() => {
    const timer = setTimeout(() => setWidth(pct), 100)
    return () => clearTimeout(timer)
  }, [pct])

  const color =
    pct >= 80 ? 'bg-green-500' :
    pct >= 60 ? 'bg-amber-500' :
    'bg-red-500'

  return (
    <div className="w-full">
      <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400 mb-1">
        <span>Confidence</span>
        <span className="font-semibold">{pct}%</span>
      </div>
      <div className="h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-700 ease-out ${color}`}
          style={{ width: `${width}%` }}
        />
      </div>
    </div>
  )
}
