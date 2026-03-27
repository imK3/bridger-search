import { create } from 'zustand'
import type { ColumnFilter } from '@/types/search'

function defaultFilter(): ColumnFilter {
  return {
    chain: 'all',
    phase: 'all',
    fromLabels: [],
    toLabels: [],
    tokens: [],
    riskLevels: [],
    amountMin: '',
    amountMax: '',
    sort: 'score',
    query: '',
  }
}

interface FilterState {
  colFilters: ColumnFilter[]
  excludedChains: Set<string>
  focusAddr: string | null

  initFilters: (count: number) => void
  setColFilter: <K extends keyof ColumnFilter>(colIdx: number, key: K, value: ColumnFilter[K]) => void
  toggleExcludeChain: (chain: string) => void
  setFocusAddr: (addr: string | null) => void
  clearFocusAddr: () => void
  resetFilters: () => void
}

export const useFilterStore = create<FilterState>((set) => ({
  colFilters: [defaultFilter()],
  excludedChains: new Set(),
  focusAddr: null,

  initFilters: (count) => set({
    colFilters: Array.from({ length: count }, () => defaultFilter()),
    excludedChains: new Set(),
    focusAddr: null,
  }),

  setColFilter: (colIdx, key, value) => set((s) => {
    const filters = [...s.colFilters]
    if (!filters[colIdx]) filters[colIdx] = defaultFilter()
    filters[colIdx] = { ...filters[colIdx], [key]: value }
    return { colFilters: filters }
  }),

  toggleExcludeChain: (chain) => set((s) => {
    const next = new Set(s.excludedChains)
    if (next.has(chain)) next.delete(chain)
    else next.add(chain)
    return { excludedChains: next }
  }),

  setFocusAddr: (addr) => set({ focusAddr: addr }),
  clearFocusAddr: () => set({ focusAddr: null }),

  resetFilters: () => set({
    colFilters: [defaultFilter()],
    excludedChains: new Set(),
    focusAddr: null,
  }),
}))
