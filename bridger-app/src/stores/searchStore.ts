import { create } from 'zustand'
import type { SearchMode, GroupInput, SharedParams, GroupParams } from '@/types/search'

interface SearchState {
  mode: SearchMode
  groups: GroupInput[]
  sharedParams: SharedParams
  searching: boolean
  progress: number
  statusText: string
  abortController: AbortController | null

  setMode: (mode: SearchMode) => void
  addGroup: () => void
  removeGroup: (idx: number) => void
  updateGroup: (idx: number, updates: Partial<GroupInput>) => void
  setSharedParam: <K extends keyof SharedParams>(key: K, value: SharedParams[K]) => void
  setSearching: (searching: boolean) => void
  setProgress: (progress: number, statusText?: string) => void
  setAbortController: (ctrl: AbortController | null) => void
  getGroupParams: (idx: number) => GroupParams | null
  abort: () => void
}

export const useSearchStore = create<SearchState>((set, get) => ({
  mode: 'reverse',
  groups: [{ hash: '', time: '', timestamp: '', amount: '' }],
  sharedParams: {
    mode: 'reverse',
    feeMin: 1,
    feeMax: 3,
    windowMin: 5,
    maxPages: 5,
    excludeRound: false,
  },
  searching: false,
  progress: 0,
  statusText: '',
  abortController: null,

  setMode: (mode) => set((s) => ({
    mode,
    sharedParams: { ...s.sharedParams, mode },
  })),

  addGroup: () => set((s) => {
    if (s.groups.length >= 3) return s
    return { groups: [...s.groups, { hash: '', time: '', timestamp: '', amount: '' }] }
  }),

  removeGroup: (idx) => set((s) => {
    if (s.groups.length <= 1) return s
    return { groups: s.groups.filter((_, i) => i !== idx) }
  }),

  updateGroup: (idx, updates) => set((s) => ({
    groups: s.groups.map((g, i) => (i === idx ? { ...g, ...updates } : g)),
  })),

  setSharedParam: (key, value) => set((s) => ({
    sharedParams: { ...s.sharedParams, [key]: value },
  })),

  setSearching: (searching) => set({ searching }),
  setProgress: (progress, statusText) => set({ progress, ...(statusText !== undefined ? { statusText } : {}) }),
  setAbortController: (ctrl) => set({ abortController: ctrl }),

  getGroupParams: (idx) => {
    const s = get()
    const g = s.groups[idx]
    if (!g) return null

    let ts: number
    const tsVal = g.timestamp.trim()
    if (tsVal && !isNaN(Number(tsVal))) {
      ts = parseInt(tsVal)
      if (ts > 1e9 && ts < 1e10) ts *= 1000
    } else {
      if (!g.time) return null
      ts = new Date(g.time).getTime()
    }

    const amt = parseFloat(g.amount)
    if (!amt || isNaN(amt)) return null

    const { feeMin, feeMax, windowMin, maxPages } = s.sharedParams
    const fMin = Math.min(feeMin, feeMax) / 100
    const fMax = Math.max(feeMin, feeMax) / 100

    return {
      hash: g.hash,
      timestamp: ts,
      amount: amt,
      timeGte: ts - windowMin * 60000,
      timeLte: ts,
      usdGte: Math.ceil(amt * (1 + fMin)),
      usdLte: Math.ceil(amt * (1 + fMax)),
      maxPages,
      windowMin,
      feeMin: fMin,
      feeMax: fMax,
    }
  },

  abort: () => {
    const ctrl = get().abortController
    if (ctrl) ctrl.abort()
  },
}))
