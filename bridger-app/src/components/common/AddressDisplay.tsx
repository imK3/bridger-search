import { truncAddr } from '@/utils/format'
import { copyToClipboard } from '@/utils/toast'
import { Copy, GitBranch, History } from 'lucide-react'
import { useResultStore } from '@/stores/resultStore'
import { useFilterStore } from '@/stores/filterStore'

export function AddressDisplay({
  address,
  matched = false,
  dir,
  refTime,
}: {
  address: string
  matched?: boolean
  dir: 'from' | 'to'
  refTime?: number
}) {
  const addrCounts = useResultStore((s) => s.addrCounts)
  const setFocusAddr = useFilterStore((s) => s.setFocusAddr)
  const focusAddr = useFilterStore((s) => s.focusAddr)

  void dir

  const count = addrCounts.get(address.toLowerCase()) || 0
  const isFocused = focusAddr === address.toLowerCase()

  function handleCopy(e: React.MouseEvent) {
    e.stopPropagation()
    copyToClipboard(address)
  }

  function handleCountClick(e: React.MouseEvent) {
    e.stopPropagation()
    const lower = address.toLowerCase()
    setFocusAddr(isFocused ? null : lower)
  }

  function handleFlowClick(e: React.MouseEvent) {
    e.stopPropagation()
    window.dispatchEvent(new CustomEvent('open-fund-flow', { detail: address }))
  }

  return (
    <div className="flex items-center gap-1.5 min-h-[20px]">
      <span
        className={`font-mono text-[13px] font-medium cursor-pointer hover:underline ${matched ? 'text-amber-600' : 'text-slate-900 hover:text-blue-600'}`}
        onClick={(e) => {
          e.stopPropagation()
          window.dispatchEvent(new CustomEvent('open-address-activity', { detail: { address, refTime } }))
        }}
        title="View recent activity"
      >
        {truncAddr(address)}
      </span>
      {count > 1 && (
        <>
          {/* Badge: click to filter */}
          <span
            className={`text-[10px] font-bold text-white rounded-full px-1.5 min-w-[18px] text-center leading-[18px] cursor-pointer hover:scale-110 ${
              isFocused ? 'ring-2 ring-blue-300' : ''
            } ${count >= 6 ? 'bg-red-500' : count >= 3 ? 'bg-orange-500' : 'bg-blue-500'}`}
            onClick={handleCountClick}
            title="Filter by this address"
          >
            {count}
          </span>
          {/* Flow button */}
          <button
            className="text-slate-300 hover:text-blue-500 opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-blue-50"
            onClick={handleFlowClick}
            title="View fund flow"
          >
            <GitBranch className="w-3.5 h-3.5" />
          </button>
        </>
      )}
      <button
        className="text-slate-300 hover:text-blue-500 opacity-0 group-hover:opacity-100"
        onClick={handleCopy}
        title="Copy address"
      >
        <Copy className="w-3 h-3" />
      </button>
      <button
        className="text-slate-300 hover:text-blue-500 opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-blue-50"
        onClick={(e) => {
          e.stopPropagation()
          window.dispatchEvent(new CustomEvent('open-address-activity', { detail: { address, refTime } }))
        }}
        title="View recent activity"
      >
        <History className="w-3 h-3" />
      </button>
    </div>
  )
}
