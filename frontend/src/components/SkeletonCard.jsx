/**
 * Skeleton loading placeholder shown while Claude is analyzing.
 */
export default function SkeletonCard() {
  const bar = (w) => (
    <div className={`h-3 bg-slate-200 dark:bg-slate-700 rounded animate-pulse ${w}`} />
  )
  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm p-5 space-y-5">
      <div className="flex items-start justify-between">
        <div className="space-y-2 flex-1">
          {bar('w-24')}
          {bar('w-3/4')}
          {bar('w-1/2')}
        </div>
        <div className="w-20 h-7 bg-slate-200 dark:bg-slate-700 rounded-full animate-pulse ml-4" />
      </div>
      <div className="flex gap-2">
        {[1,2].map(i => <div key={i} className="w-40 h-7 bg-slate-200 dark:bg-slate-700 rounded-full animate-pulse" />)}
      </div>
      <div className="h-2 bg-slate-200 dark:bg-slate-700 rounded-full animate-pulse" />
      <div className="space-y-3">
        {[1,2,3,4].map(i => (
          <div key={i} className="border-b border-slate-100 dark:border-slate-700 pb-3 space-y-2">
            {bar('w-32')}
            {bar('w-full')}
            {bar('w-5/6')}
          </div>
        ))}
      </div>
    </div>
  )
}
