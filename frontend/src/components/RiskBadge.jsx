/**
 * Color-coded risk rating badge.
 * @param {{ rating: string, size?: 'sm'|'md'|'lg' }} props
 */
export default function RiskBadge({ rating, size = 'md' }) {
  const colors = {
    Critical: 'bg-red-600 text-white',
    High: 'bg-orange-600 text-white',
    Medium: 'bg-amber-500 text-white',
    Low: 'bg-blue-600 text-white',
    Informational: 'bg-gray-500 text-white',
  }
  const sizes = {
    sm: 'text-xs px-2 py-0.5',
    md: 'text-sm px-3 py-1',
    lg: 'text-base px-4 py-1.5',
  }
  return (
    <span className={`inline-flex items-center rounded-full font-semibold tracking-wide ${colors[rating] || 'bg-gray-400 text-white'} ${sizes[size]}`}>
      {rating}
    </span>
  )
}
