import { useSearchStore } from '@/stores/searchStore'
import { useResultStore } from '@/stores/resultStore'
import { useFilterStore } from '@/stores/filterStore'
import { LabelCombobox } from '@/components/filters/LabelCombobox'
import { getDisplayName } from '@/services/scorer'
import type { SortKey } from '@/types/search'
import type { RiskLevel } from '@/types/transfer'
import { Search, SlidersHorizontal } from 'lucide-react'
import { useState } from 'react'

const RISK_LEVELS: RiskLevel[] = ['critical', 'high', 'medium', 'low', 'clean']
const RISK_COLORS: Record<RiskLevel, string> = {
  critical: 'bg-red-500',
  high: 'bg-orange-500',
  medium: 'bg-amber-500',
  low: 'bg-green-500',
  clean: 'bg-slate-400',
}

function Pill({ active, onClick, children, variant }: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
  variant?: 'cyan' | 'orange' | 'default'
}) {
  let activeClass = 'bg-blue-600 border-blue-600 text-white'
  if (variant === 'cyan' && active) activeClass = 'bg-cyan-500 border-cyan-500 text-white'
  if (variant === 'orange' && active) activeClass = 'bg-orange-500 border-orange-500 text-white'

  return (
    <button
      className={`h-7 px-3 rounded-lg text-[12px] font-semibold border cursor-pointer ${
        active ? activeClass : 'border-slate-200 text-slate-500 hover:border-slate-300 hover:text-slate-700 bg-white'
      }`}
      onClick={onClick}
    >
      {children}
    </button>
  )
}

export function ColumnFilters({ groupIdx }: { groupIdx: number }) {
  const mode = useSearchStore((s) => s.mode)
  const allTransfers = useResultStore((s) => s.allTransfers)
  const filter = useFilterStore((s) => s.colFilters[groupIdx])
  const setColFilter = useFilterStore((s) => s.setColFilter)
  const [showAdvanced, setShowAdvanced] = useState(false)

  const groupTransfers = allTransfers.filter((t) => t._group === groupIdx)

  const chains = [...new Set(groupTransfers.map((t) => t.chain).filter(Boolean))].sort()

  // Token options
  const tokenCounts = new Map<string, number>()
  for (const t of groupTransfers) {
    const sym = t.tokenSymbol || 'Unknown'
    tokenCounts.set(sym, (tokenCounts.get(sym) || 0) + 1)
  }
  const tokenOptions = [...tokenCounts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)

  // From/To label options
  const fromLabelCounts = new Map<string, number>()
  const toLabelCounts = new Map<string, number>()
  for (const t of groupTransfers) {
    const fn = getDisplayName(t.fromAddress)
    fromLabelCounts.set(fn, (fromLabelCounts.get(fn) || 0) + 1)
    const tn = getDisplayName(t.toAddress)
    toLabelCounts.set(tn, (toLabelCounts.get(tn) || 0) + 1)
  }
  const fromOptions = [...fromLabelCounts.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count)
  const toOptions = [...toLabelCounts.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count)

  if (!filter) return null

  return (
    <div className="bg-white border-b border-slate-200 flex-shrink-0">
      {/* Row 1: Search + Sort */}
      <div className="flex items-center gap-2 px-3 py-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-300" />
          <input
            className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 bg-slate-50/50 text-[13px] text-slate-800 placeholder:text-slate-400 hover:border-slate-300"
            placeholder="Search address / entity / label..."
            value={filter.query}
            onChange={(e) => setColFilter(groupIdx, 'query', e.target.value)}
          />
        </div>
        <select
          className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-[13px] font-medium text-slate-600 cursor-pointer hover:border-slate-300"
          value={filter.sort}
          onChange={(e) => setColFilter(groupIdx, 'sort', e.target.value as SortKey)}
        >
          <option value="score">Score ↓</option>
          <option value="time-asc">Time ↑</option>
          <option value="time-desc">Time ↓</option>
          <option value="amount">Amount ↓</option>
        </select>
        <button
          className={`h-9 px-3 rounded-lg border text-[13px] font-medium flex items-center gap-1.5 cursor-pointer ${
            showAdvanced ? 'bg-blue-50 border-blue-200 text-blue-600' : 'border-slate-200 text-slate-500 hover:border-slate-300 bg-white'
          }`}
          onClick={() => setShowAdvanced(!showAdvanced)}
        >
          <SlidersHorizontal className="w-4 h-4" />
          Filters
        </button>
      </div>

      {/* Row 2: Quick filters — chain + phase */}
      <div className="flex items-center gap-2 px-3 pb-2 flex-wrap">
        {/* Chain pills */}
        <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Chain</span>
        <Pill active={filter.chain === 'all'} onClick={() => setColFilter(groupIdx, 'chain', 'all')}>All</Pill>
        {chains.map((c) => (
          <Pill key={c} active={filter.chain === c} onClick={() => setColFilter(groupIdx, 'chain', c)}>
            {c.toUpperCase()}
          </Pill>
        ))}

        {/* Phase pills (reverse only) */}
        {mode === 'reverse' && (
          <>
            <div className="h-5 w-px bg-slate-200 mx-1" />
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Phase</span>
            <Pill active={filter.phase === 'all'} onClick={() => setColFilter(groupIdx, 'phase', 'all')}>All</Pill>
            <Pill active={filter.phase === 'before'} onClick={() => setColFilter(groupIdx, 'phase', 'before')} variant="cyan">Before</Pill>
            <Pill active={filter.phase === 'after'} onClick={() => setColFilter(groupIdx, 'phase', 'after')} variant="orange">After</Pill>
          </>
        )}
      </div>

      {/* Row 3: Advanced filters (collapsible) */}
      {showAdvanced && (
        <div className="px-3 pb-3 pt-1 border-t border-slate-100 flex flex-col gap-2.5">
          {/* From / To / Token labels */}
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider w-12">From</span>
              <LabelCombobox label="All Entities" options={fromOptions} selected={filter.fromLabels} onChange={(v) => setColFilter(groupIdx, 'fromLabels', v)} />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider w-12">To</span>
              <LabelCombobox label="All Entities" options={toOptions} selected={filter.toLabels} onChange={(v) => setColFilter(groupIdx, 'toLabels', v)} />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider w-12">Token</span>
              <LabelCombobox label="All Tokens" options={tokenOptions} selected={filter.tokens} onChange={(v) => setColFilter(groupIdx, 'tokens', v)} />
            </div>
          </div>

          {/* Risk + Amount range */}
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider w-12">Risk</span>
              <div className="flex gap-1">
                {RISK_LEVELS.map((level) => {
                  const isOn = filter.riskLevels.includes(level)
                  return (
                    <button
                      key={level}
                      className={`h-7 px-2.5 rounded-lg text-[11px] font-semibold border flex items-center gap-1.5 cursor-pointer ${
                        isOn ? 'bg-slate-800 border-slate-800 text-white' : 'border-slate-200 text-slate-500 hover:border-slate-300 bg-white'
                      }`}
                      onClick={() => {
                        const next = isOn ? filter.riskLevels.filter((r) => r !== level) : [...filter.riskLevels, level]
                        setColFilter(groupIdx, 'riskLevels', next)
                      }}
                    >
                      <span className={`w-2 h-2 rounded-full ${RISK_COLORS[level]}`} />
                      {level}
                    </button>
                  )
                })}
              </div>
            </div>
            <div className="h-5 w-px bg-slate-200" />
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">USD</span>
              <input
                type="number"
                className="w-24 h-7 px-2.5 rounded-lg border border-slate-200 bg-white text-[12px] font-mono text-slate-800 placeholder:text-slate-400 hover:border-slate-300"
                placeholder="Min"
                value={filter.amountMin}
                onChange={(e) => setColFilter(groupIdx, 'amountMin', e.target.value)}
              />
              <span className="text-slate-300">~</span>
              <input
                type="number"
                className="w-24 h-7 px-2.5 rounded-lg border border-slate-200 bg-white text-[12px] font-mono text-slate-800 placeholder:text-slate-400 hover:border-slate-300"
                placeholder="Max"
                value={filter.amountMax}
                onChange={(e) => setColFilter(groupIdx, 'amountMax', e.target.value)}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
