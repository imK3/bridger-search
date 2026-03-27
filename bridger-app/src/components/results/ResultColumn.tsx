import { useSearchStore } from '@/stores/searchStore'
import { useResultStore } from '@/stores/resultStore'
import { useFilterStore } from '@/stores/filterStore'
import { TransferCard } from './TransferCard'
import { ColumnFilters } from './ColumnFilters'
import { GROUP_COLORS } from '@/constants/chains'
import { getDisplayName } from '@/services/scorer'
import { isRoundAmount } from '@/utils/format'
import type { ScoredTransfer } from '@/types/transfer'
import type { ColumnFilter } from '@/types/search'

const GROUP_LETTERS = ['A', 'B', 'C']

function applyFilters(
  transfers: ScoredTransfer[],
  groupIdx: number,
  filter: ColumnFilter | undefined,
  excludedChains: Set<string>,
  focusAddr: string | null,
  excludeRound: boolean,
): ScoredTransfer[] {
  let result = transfers.filter((t) => t._group === groupIdx && !excludedChains.has(t.chain))

  if (excludeRound) result = result.filter((t) => !isRoundAmount(t.historicalUSD))
  if (focusAddr) {
    result = result.filter((t) =>
      (t.fromAddress?.address || '').toLowerCase() === focusAddr ||
      (t.toAddress?.address || '').toLowerCase() === focusAddr
    )
  }
  if (!filter) return result

  if (filter.chain !== 'all') result = result.filter((t) => t.chain === filter.chain)
  if (filter.phase !== 'all') result = result.filter((t) => t._phase === filter.phase)
  if (filter.fromLabels.length > 0) {
    result = result.filter((t) => filter.fromLabels.includes(getDisplayName(t.fromAddress)))
  }
  if (filter.toLabels.length > 0) {
    result = result.filter((t) => filter.toLabels.includes(getDisplayName(t.toAddress)))
  }
  if (filter.tokens.length > 0) {
    result = result.filter((t) => filter.tokens.includes(t.tokenSymbol || 'Unknown'))
  }
  if (filter.riskLevels.length > 0) {
    result = result.filter((t) => filter.riskLevels.includes(t._riskLevel))
  }
  if (filter.amountMin) {
    const min = parseFloat(filter.amountMin)
    if (!isNaN(min)) result = result.filter((t) => t.historicalUSD >= min)
  }
  if (filter.amountMax) {
    const max = parseFloat(filter.amountMax)
    if (!isNaN(max)) result = result.filter((t) => t.historicalUSD <= max)
  }
  if (filter.query) {
    const q = filter.query.toLowerCase()
    result = result.filter((t) => {
      const fa = (t.fromAddress?.address || '').toLowerCase()
      const ta = (t.toAddress?.address || '').toLowerCase()
      const fn = (getDisplayName(t.fromAddress) || '').toLowerCase()
      const tn = (getDisplayName(t.toAddress) || '').toLowerCase()
      return fa.includes(q) || ta.includes(q) || fn.includes(q) || tn.includes(q)
    })
  }

  switch (filter.sort) {
    case 'time-asc':
      result.sort((a, b) => new Date(a.blockTimestamp).getTime() - new Date(b.blockTimestamp).getTime())
      break
    case 'time-desc':
      result.sort((a, b) => new Date(b.blockTimestamp).getTime() - new Date(a.blockTimestamp).getTime())
      break
    case 'amount':
      result.sort((a, b) => b.historicalUSD - a.historicalUSD)
      break
    default:
      result.sort((a, b) => {
        if (a._phase !== b._phase) return a._phase === 'after' ? -1 : 1
        return b._score - a._score
      })
  }

  return result
}

export function ResultColumn({ groupIdx, onSelectTransfer, selectedId }: {
  groupIdx: number
  onSelectTransfer: (id: string) => void
  selectedId: string | null
}) {
  const mode = useSearchStore((s) => s.mode)
  const allTransfers = useResultStore((s) => s.allTransfers)
  const colFilter = useFilterStore((s) => s.colFilters[groupIdx])
  const excludedChains = useFilterStore((s) => s.excludedChains)
  const focusAddr = useFilterStore((s) => s.focusAddr)
  const excludeRound = useSearchStore((s) => s.sharedParams.excludeRound)

  const color = GROUP_COLORS[groupIdx]
  const letter = GROUP_LETTERS[groupIdx]

  const allCol = allTransfers.filter((t) => t._group === groupIdx)
  const filtered = applyFilters(allTransfers, groupIdx, colFilter, excludedChains, focusAddr, excludeRound)

  const beforeCount = allCol.filter((t) => t._phase === 'before').length
  const afterCount = allCol.filter((t) => t._phase === 'after').length

  return (
    <div className="flex-1 flex flex-col min-w-0 border-r border-slate-200 last:border-r-0">
      {/* Header */}
      <div className="px-4 py-2.5 bg-white border-b border-slate-200 flex items-center gap-2 flex-shrink-0">
        <div className="w-2.5 h-2.5 rounded" style={{ backgroundColor: color }} />
        <span className="text-[14px] font-extrabold" style={{ color }}>{letter}</span>
        <div className="ml-auto flex gap-3 text-[11px] text-slate-400">
          {mode === 'reverse' ? (
            <>
              <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-cyan-500" /> {beforeCount} pre</span>
              <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-orange-500" /> {afterCount} post</span>
            </>
          ) : (
            <span>{allCol.length} results</span>
          )}
          <span className="text-slate-300 font-medium">({filtered.length} shown)</span>
        </div>
      </div>

      <ColumnFilters groupIdx={groupIdx} />

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-2 flex flex-col gap-1.5 bg-slate-50/50">
        {filtered.length === 0 ? (
          <div className="text-slate-400 text-sm text-center py-12">No results</div>
        ) : (
          filtered.map((t) => (
            <TransferCard
              key={t.id}
              transfer={t}
              onClick={() => onSelectTransfer(t.id)}
              selected={selectedId === t.id}
            />
          ))
        )}
      </div>
    </div>
  )
}
