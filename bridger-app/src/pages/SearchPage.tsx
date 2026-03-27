import { useState, useEffect } from 'react'
import { TopBar } from '@/components/layout/TopBar'
import { InputPanel } from '@/components/search/InputPanel'
import { ResultColumns } from '@/components/results/ResultColumns'
import { ChainExcludeBar } from '@/components/filters/ChainExcludeBar'
import { MatchSummary } from '@/components/filters/MatchSummary'
import { FocusBar } from '@/components/filters/FocusBar'
import { DetailDrawer } from '@/components/detail/DetailDrawer'
import { FundFlowPanel } from '@/components/detail/FundFlowPanel'
import { AddressActivityPanel } from '@/components/detail/AddressActivityPanel'
import { useSearch } from '@/hooks/useSearch'
import { useSearchStore } from '@/stores/searchStore'
import { useResultStore } from '@/stores/resultStore'
import { Search, Square, Download } from 'lucide-react'
import { exportAsCSV, exportAsJSON } from '@/utils/export'

export default function SearchPage() {
  const { doSearch, stopSearch } = useSearch()
  const { searching, progress, statusText } = useSearchStore()
  const allTransfers = useResultStore((s) => s.allTransfers)
  const cleanHighFreq = useResultStore((s) => s.cleanHighFreq)
  const [selectedTransferId, setSelectedTransferId] = useState<string | null>(null)
  const [flowAddress, setFlowAddress] = useState<string | null>(null)
  const [activityAddress, setActivityAddress] = useState<string | null>(null)
  const [activityRefTime, setActivityRefTime] = useState<number | undefined>()
  const [noiseThreshold, setNoiseThreshold] = useState(10)

  const hasResults = allTransfers.length > 0

  // Listen for fund flow panel open events from AddressDisplay badges
  useEffect(() => {
    function handleOpenFlow(e: Event) {
      const addr = (e as CustomEvent).detail as string
      setFlowAddress(addr)
    }
    function handleOpenActivity(e: Event) {
      const { address: addr, refTime } = (e as CustomEvent).detail as { address: string; refTime?: number }
      setActivityAddress(addr)
      setActivityRefTime(refTime)
    }
    window.addEventListener('open-fund-flow', handleOpenFlow)
    window.addEventListener('open-address-activity', handleOpenActivity)
    return () => {
      window.removeEventListener('open-fund-flow', handleOpenFlow)
      window.removeEventListener('open-address-activity', handleOpenActivity)
    }
  }, [])

  function handleCleanNoise() {
    const removed = cleanHighFreq(noiseThreshold)
    console.log(`Cleaned ${removed} transfers`)
  }

  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      <TopBar>
        {hasResults && (
          <>
            <button
              className="h-9 px-4 rounded-lg border border-slate-200 bg-white text-slate-600 text-[13px] font-medium flex items-center gap-2 hover:bg-slate-50 hover:border-slate-300 active:scale-[0.98]"
              onClick={() => exportAsCSV(allTransfers, `bridger-${Date.now()}`)}
            >
              <Download className="w-4 h-4 text-slate-400" />
              CSV
            </button>
            <button
              className="h-9 px-4 rounded-lg border border-slate-200 bg-white text-slate-600 text-[13px] font-medium flex items-center gap-2 hover:bg-slate-50 hover:border-slate-300 active:scale-[0.98]"
              onClick={() => exportAsJSON(allTransfers, `bridger-${Date.now()}`)}
            >
              <Download className="w-4 h-4 text-slate-400" />
              JSON
            </button>
          </>
        )}
        {searching ? (
          <button
            className="h-9 px-5 rounded-lg bg-red-500 text-white text-[13px] font-semibold flex items-center gap-2 hover:bg-red-600 active:scale-[0.98] shadow-sm shadow-red-500/20"
            onClick={stopSearch}
          >
            <Square className="w-4 h-4" />
            Stop
          </button>
        ) : (
          <button
            className="h-9 px-5 rounded-lg bg-blue-600 text-white text-[13px] font-semibold flex items-center gap-2 hover:bg-blue-700 active:scale-[0.98] shadow-sm shadow-blue-600/25"
            onClick={doSearch}
          >
            <Search className="w-4 h-4" />
            Search
          </button>
        )}
      </TopBar>

      <InputPanel />

      {/* Progress bar */}
      {searching && (
        <div className="bg-white border-b border-slate-200 px-7 py-2 flex items-center gap-3 text-[12px] text-slate-500 flex-shrink-0">
          <span>{statusText}</span>
          <div className="flex-1 max-w-[180px] h-[3px] bg-slate-200 rounded overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-blue-500 to-purple-500 rounded transition-[width] duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {/* Status bar when done */}
      {!searching && statusText && hasResults && (
        <div className="bg-white border-b border-slate-200 px-7 py-2 flex items-center gap-3 flex-shrink-0">
          <span className="text-[11px] text-slate-500">{statusText}</span>
          <div className="ml-auto flex items-center gap-2">
            <span className="text-[10px] text-slate-400">Freq ≥</span>
            <input
              type="number"
              className="w-[42px] bg-slate-50 border border-slate-200 rounded px-1.5 py-0.5 text-[11px] font-mono text-slate-900 outline-none"
              value={noiseThreshold}
              onChange={(e) => setNoiseThreshold(Number(e.target.value))}
            />
            <button
              className="px-2 py-0.5 rounded border border-red-200 text-[10px] text-red-500 font-medium hover:bg-red-50 transition-all"
              onClick={handleCleanNoise}
            >
              Clean noise
            </button>
          </div>
        </div>
      )}

      {/* Global filters */}
      {hasResults && <ChainExcludeBar />}
      <MatchSummary />
      <FocusBar />

      {/* Results + Detail */}
      <div className="flex flex-1 overflow-hidden">
        {hasResults ? (
          <ResultColumns
            onSelectTransfer={setSelectedTransferId}
            selectedId={selectedTransferId}
          />
        ) : (
          <div className="flex-1 flex items-center justify-center text-slate-400 text-sm">
            {searching ? '' : 'Enter hash(es) above and click Search'}
          </div>
        )}
        {selectedTransferId && (
          <DetailDrawer
            transferId={selectedTransferId}
            onClose={() => setSelectedTransferId(null)}
          />
        )}
      </div>

      {/* Fund Flow Panel (modal) */}
      {flowAddress && (
        <FundFlowPanel
          address={flowAddress}
          onClose={() => setFlowAddress(null)}
          onSelectTransfer={(id) => { setFlowAddress(null); setSelectedTransferId(id) }}
        />
      )}

      {/* Address Activity Panel (modal) */}
      {activityAddress && (
        <AddressActivityPanel
          address={activityAddress}
          referenceTime={activityRefTime}
          onClose={() => setActivityAddress(null)}
        />
      )}
    </div>
  )
}
