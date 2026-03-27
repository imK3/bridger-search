import { useFilterStore } from '@/stores/filterStore'
import { useResultStore } from '@/stores/resultStore'
import { truncAddr } from '@/utils/format'

export function FocusBar() {
  const { focusAddr, clearFocusAddr } = useFilterStore()
  const addrCounts = useResultStore((s) => s.addrCounts)

  if (!focusAddr) return null

  const count = addrCounts.get(focusAddr) || 0

  return (
    <div className="bg-blue-50/50 border-b border-blue-100 px-7 py-2 flex items-center gap-2 text-[12px] text-blue-700 flex-shrink-0">
      <span>🔍 Focus:</span>
      <span className="font-mono text-[12px]">{truncAddr(focusAddr)}</span>
      <span className="text-blue-400">— {count}x</span>
      <button
        className="px-2 py-0.5 rounded border border-blue-300 text-blue-500 text-[11px] hover:bg-blue-100 transition-all"
        onClick={clearFocusAddr}
      >
        Show all
      </button>
    </div>
  )
}
