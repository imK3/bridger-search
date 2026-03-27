import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { TopBar } from '@/components/layout/TopBar'
import { getAllSearchHistory, deleteSearchHistory, updateSearchHistoryLabel } from '@/db/searchHistoryRepo'
import { loadResultCache } from '@/db/resultCacheRepo'
import { useSearchStore } from '@/stores/searchStore'
import { useResultStore } from '@/stores/resultStore'
import { useFilterStore } from '@/stores/filterStore'
import type { SearchHistoryRecord } from '@/types/entity'
import { Clock, Trash2, Play, Database, Tag } from 'lucide-react'

export default function HistoryPage() {
  const [records, setRecords] = useState<SearchHistoryRecord[]>([])
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    loadHistory()
  }, [])

  async function loadHistory() {
    setLoading(true)
    const data = await getAllSearchHistory()
    setRecords(data)
    setLoading(false)
  }

  async function handleLoadCache(record: SearchHistoryRecord) {
    if (!record.id) return
    const cache = await loadResultCache(record.id)
    if (!cache) return

    // Restore search params
    const store = useSearchStore.getState()
    store.setMode(record.mode as 'reverse' | 'forward')

    // Set groups
    for (let i = useSearchStore.getState().groups.length; i < record.groups.length; i++) {
      store.addGroup()
    }
    record.groups.forEach((g, i) => {
      store.updateGroup(i, {
        hash: g.hash,
        timestamp: String(g.timestamp),
        amount: String(g.amount),
      })
    })

    // Set shared params
    if (record.sharedParams) {
      store.setSharedParam('feeMin', record.sharedParams.feeMin)
      store.setSharedParam('feeMax', record.sharedParams.feeMax)
      store.setSharedParam('windowMin', record.sharedParams.windowMin)
      store.setSharedParam('maxPages', record.sharedParams.maxPages)
    }

    // Restore results
    const resultStore = useResultStore.getState()
    resultStore.setTransfers(cache.transfers)
    resultStore.computeMatches()

    // Init filters
    useFilterStore.getState().initFilters(record.groups.length)

    // Navigate to search
    navigate('/')
  }

  async function handleReSearch(record: SearchHistoryRecord) {
    const store = useSearchStore.getState()
    store.setMode(record.mode as 'reverse' | 'forward')

    for (let i = useSearchStore.getState().groups.length; i < record.groups.length; i++) {
      store.addGroup()
    }
    record.groups.forEach((g, i) => {
      store.updateGroup(i, {
        hash: g.hash,
        timestamp: String(g.timestamp),
        amount: String(g.amount),
      })
    })

    if (record.sharedParams) {
      store.setSharedParam('feeMin', record.sharedParams.feeMin)
      store.setSharedParam('feeMax', record.sharedParams.feeMax)
      store.setSharedParam('windowMin', record.sharedParams.windowMin)
      store.setSharedParam('maxPages', record.sharedParams.maxPages)
    }

    navigate('/')
  }

  async function handleDelete(id: number) {
    await deleteSearchHistory(id)
    await loadHistory()
  }

  async function handleLabel(id: number, currentLabel?: string) {
    const label = prompt('Enter label:', currentLabel || '')
    if (label !== null) {
      await updateSearchHistoryLabel(id, label)
      await loadHistory()
    }
  }

  return (
    <div className="flex flex-col flex-1">
      <TopBar />
      <div className="flex-1 overflow-y-auto px-7 py-6">
        <div className="max-w-4xl">
          <h2 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
            <Clock className="w-5 h-5 text-slate-400" />
            Search History
          </h2>

          {loading ? (
            <div className="text-slate-400 text-sm">Loading...</div>
          ) : records.length === 0 ? (
            <div className="text-slate-400 text-sm py-12 text-center">
              No search history yet. Run a search to get started.
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {records.map((r) => (
                <div key={r.id} className="bg-white border border-slate-200 rounded-lg p-4 hover:shadow-sm transition-shadow">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1.5">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                          r.mode === 'reverse' ? 'bg-blue-50 text-blue-600' : 'bg-orange-50 text-orange-600'
                        }`}>
                          {r.mode === 'reverse' ? '← REVERSE' : 'FORWARD →'}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {new Date(r.createdAt).toLocaleString('zh-CN')}
                        </span>
                        {r.label && (
                          <span className="text-[10px] bg-blue-50 text-blue-600 px-1.5 py-0.5 rounded">
                            {r.label}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-4 text-[12px] text-slate-500">
                        <span>{r.groups.length} group{r.groups.length > 1 ? 's' : ''}</span>
                        <span>{r.resultCount} results</span>
                        {r.matchCount > 0 && (
                          <span className="text-amber-600 font-medium">{r.matchCount} matches</span>
                        )}
                      </div>
                      <div className="flex gap-2 mt-2 flex-wrap">
                        {r.groups.map((g, i) => (
                          <span key={i} className="text-[10px] font-mono bg-slate-50 border border-slate-200 px-2 py-0.5 rounded text-slate-600">
                            {g.hash ? g.hash.slice(0, 10) + '...' : `$${g.amount.toLocaleString()}`}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="flex gap-1.5 ml-4">
                      <button
                        className="p-1.5 rounded border border-slate-200 text-slate-400 hover:text-blue-500 hover:border-blue-300 hover:bg-blue-50 transition-all"
                        onClick={() => handleLoadCache(r)}
                        title="Load cached results"
                      >
                        <Database className="w-3.5 h-3.5" />
                      </button>
                      <button
                        className="p-1.5 rounded border border-slate-200 text-slate-400 hover:text-green-500 hover:border-green-300 hover:bg-green-50 transition-all"
                        onClick={() => handleReSearch(r)}
                        title="Re-search with these params"
                      >
                        <Play className="w-3.5 h-3.5" />
                      </button>
                      <button
                        className="p-1.5 rounded border border-slate-200 text-slate-400 hover:text-blue-500 hover:border-blue-300 hover:bg-blue-50 transition-all"
                        onClick={() => r.id && handleLabel(r.id, r.label)}
                        title="Add label"
                      >
                        <Tag className="w-3.5 h-3.5" />
                      </button>
                      <button
                        className="p-1.5 rounded border border-slate-200 text-slate-400 hover:text-red-500 hover:border-red-300 hover:bg-red-50 transition-all"
                        onClick={() => r.id && handleDelete(r.id)}
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
