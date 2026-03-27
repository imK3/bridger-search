import type { RiskLevel } from '@/types/transfer'

const LEVEL_STYLES: Record<RiskLevel, string> = {
  critical: 'bg-red-50 text-red-600',
  high: 'bg-orange-50 text-orange-600',
  medium: 'bg-amber-50 text-amber-600',
  low: 'bg-green-50 text-green-600',
  clean: 'bg-slate-100 text-slate-400',
}

export function RiskBadge({ score, level }: { score: number; level: RiskLevel }) {
  return (
    <span className={`text-[13px] font-bold font-mono px-2.5 py-1 rounded-md ${LEVEL_STYLES[level]}`}>
      {score}
    </span>
  )
}
