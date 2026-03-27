import { useResultStore } from '@/stores/resultStore'
import { useFilterStore } from '@/stores/filterStore'
import { truncAddr } from '@/utils/format'
import { getDisplayName } from '@/services/scorer'

export function MatchSummary() {
  const { matchedAddresses, matchedGroups, allTransfers, addrCounts } = useResultStore()
  const { focusAddr, setFocusAddr } = useFilterStore()

  if (matchedAddresses.size === 0) return null

  const matchedCount = allTransfers.filter((t) => t._matched).length

  return (
    <div className="bg-amber-50/50 border-b border-amber-100 px-7 py-2 flex items-center gap-2 text-[12px] text-amber-800 flex-wrap flex-shrink-0">
      <span>⚡</span>
      <strong className="text-[14px] text-amber-600">{matchedAddresses.size}</strong>
      <span>common EOA:</span>
      {[...matchedAddresses].map((addr) => {
        const info = matchedGroups[addr]
        const name = info ? getDisplayName(info.addrObj) : ''
        const count = addrCounts.get(addr) || 0
        const isActive = focusAddr === addr
        return (
          <button
            key={addr}
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-mono text-[11px] cursor-pointer transition-all ${
              isActive
                ? 'bg-amber-200 border-amber-400 text-amber-900'
                : 'bg-amber-50 border border-amber-200 text-amber-700 hover:bg-amber-100'
            }`}
            onClick={() => setFocusAddr(isActive ? null : addr)}
          >
            {truncAddr(addr)}
            {name && name !== 'Unknown' && (
              <span className="text-[9px] opacity-70">({name})</span>
            )}
            <span className="text-[8px] font-bold bg-amber-600 text-white rounded-full px-1 leading-[14px]">
              {count}x
            </span>
          </button>
        )
      })}
      <span>—</span>
      <strong className="text-amber-600">{matchedCount}</strong>
      <span>transfers</span>
    </div>
  )
}
