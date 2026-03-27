import { useSearchStore } from '@/stores/searchStore'
import { useResultStore } from '@/stores/resultStore'
import { useFilterStore } from '@/stores/filterStore'
import { searchReverse, searchForward } from '@/services/searchEngine'
import { dedupTransfers } from '@/utils/dedup'
import { isIrregularAmount } from '@/utils/format'
import { addSearchHistory } from '@/db/searchHistoryRepo'
import { saveResultCache } from '@/db/resultCacheRepo'

export function useSearch() {
  const searchStore = useSearchStore()
  const resultStore = useResultStore()
  const filterStore = useFilterStore()

  async function doSearch() {
    const { groups, mode, sharedParams, getGroupParams, setSearching, setProgress, setAbortController, setSharedParam } = searchStore

    // Validate at least one group has params
    const paramsList = groups.map((_, i) => getGroupParams(i)).filter(Boolean)
    if (!paramsList.length) return

    // Auto-check exclude round if any amount is irregular
    const anyIrregular = paramsList.some((p) => p && isIrregularAmount(p.amount))
    if (anyIrregular && !sharedParams.excludeRound) {
      setSharedParam('excludeRound', true)
    }

    // Reset state
    resultStore.clear()
    filterStore.initFilters(groups.length)

    const abortController = new AbortController()
    setAbortController(abortController)
    setSearching(true)
    setProgress(0, 'Starting...')

    try {
      for (let i = 0; i < groups.length; i++) {
        const params = getGroupParams(i)
        if (!params) continue

        const transfers = mode === 'forward'
          ? await searchForward(params, i, abortController.signal, (_, __, text) => setProgress((i / groups.length) * 100, text))
          : await searchReverse(params, i, abortController.signal, (_, __, text) => setProgress((i / groups.length) * 100, text))

        resultStore.addGroupTransfers(transfers)
        setProgress(((i + 1) / groups.length) * 100)
      }

      // Dedup
      const { deduped, removedCount } = dedupTransfers(useResultStore.getState().allTransfers)
      if (removedCount > 0) {
        resultStore.setTransfers(deduped)
      }

      // Compute matches
      resultStore.computeMatches()

      // Save to IndexedDB
      const state = useResultStore.getState()
      try {
        const searchId = await addSearchHistory({
          createdAt: new Date(),
          mode,
          groups: groups.map((_, i) => {
            const p = getGroupParams(i)
            return { hash: groups[i].hash, timestamp: p?.timestamp || 0, amount: p?.amount || 0 }
          }),
          sharedParams: {
            feeMin: sharedParams.feeMin,
            feeMax: sharedParams.feeMax,
            windowMin: sharedParams.windowMin,
            maxPages: sharedParams.maxPages,
          },
          resultCount: state.allTransfers.length,
          matchCount: state.matchedAddresses.size,
        })
        await saveResultCache(searchId, state.allTransfers, [...state.matchedAddresses])
      } catch (e) {
        console.error('Failed to save to IndexedDB:', e)
      }

      const afterCount = state.allTransfers.filter((t) => t._phase === 'after').length
      const modeLabel = mode === 'forward' ? 'Forward' : 'Reverse'
      setProgress(100, mode === 'forward'
        ? `Done [${modeLabel}] - ${state.allTransfers.length} results`
        : `Done [${modeLabel}] - ${state.allTransfers.length} results (${afterCount} after)`
      )
    } catch (e: unknown) {
      if (e instanceof Error && e.name !== 'AbortError') {
        setProgress(0, 'Error: ' + e.message)
      }
    } finally {
      setSearching(false)
      setAbortController(null)
    }
  }

  function stopSearch() {
    searchStore.abort()
  }

  return { doSearch, stopSearch }
}
