import { create } from 'zustand'
import type { ScoredTransfer } from '@/types/transfer'
import { getEntityId, isServiceMatch } from '@/services/scorer'
import { KNOWN_DEXES, KNOWN_EXCHANGES } from '@/constants/services'

interface MatchInfo {
  addrObj: ScoredTransfer['fromAddress']
  transfersByGroup: Map<number, ScoredTransfer[]>
}

interface ResultState {
  allTransfers: ScoredTransfer[]
  matchedAddresses: Set<string>
  matchedGroups: Record<string, MatchInfo>
  addrCounts: Map<string, number>

  setTransfers: (transfers: ScoredTransfer[]) => void
  addGroupTransfers: (transfers: ScoredTransfer[]) => void
  removeTransfer: (id: string) => void
  removeTransfersByIds: (ids: Set<string>) => void
  computeMatches: () => void
  recomputeAddrCounts: () => void
  cleanHighFreq: (threshold: number) => number
  clear: () => void
}

export const useResultStore = create<ResultState>((set, get) => ({
  allTransfers: [],
  matchedAddresses: new Set(),
  matchedGroups: {},
  addrCounts: new Map(),

  setTransfers: (transfers) => {
    set({ allTransfers: transfers })
    get().recomputeAddrCounts()
  },

  addGroupTransfers: (transfers) => {
    set((s) => ({ allTransfers: [...s.allTransfers, ...transfers] }))
    get().recomputeAddrCounts()
  },

  removeTransfer: (id) => {
    set((s) => ({ allTransfers: s.allTransfers.filter((t) => t.id !== id) }))
    get().recomputeAddrCounts()
  },

  removeTransfersByIds: (ids) => {
    set((s) => ({ allTransfers: s.allTransfers.filter((t) => !ids.has(t.id)) }))
    get().recomputeAddrCounts()
  },

  recomputeAddrCounts: () => {
    const counts = new Map<string, number>()
    for (const t of get().allTransfers) {
      const fa = (t.fromAddress?.address || '').toLowerCase()
      const ta = (t.toAddress?.address || '').toLowerCase()
      if (fa) counts.set(fa, (counts.get(fa) || 0) + 1)
      if (ta) counts.set(ta, (counts.get(ta) || 0) + 1)
    }
    set({ addrCounts: counts })
  },

  computeMatches: () => {
    const { allTransfers } = get()
    const groupTransfers = new Map<number, ScoredTransfer[]>()
    for (const t of allTransfers) {
      if (!groupTransfers.has(t._group)) groupTransfers.set(t._group, [])
      groupTransfers.get(t._group)!.push(t)
    }

    if (groupTransfers.size < 2) {
      set({ matchedAddresses: new Set(), matchedGroups: {} })
      return
    }

    function isMatchCandidate(addrObj: ScoredTransfer['fromAddress']): boolean {
      if (!addrObj?.address) return false
      if (addrObj.contract) return false
      const eid = getEntityId(addrObj)
      if (eid && (isServiceMatch(eid, KNOWN_DEXES) || isServiceMatch(eid, KNOWN_EXCHANGES))) return false
      const etype = addrObj.arkhamEntity?.type || addrObj.predictedEntity?.type
      if (etype === 'dex' || etype === 'exchange' || etype === 'token') return false
      return true
    }

    const addrToGroups = new Map<string, { groups: Set<number>; addrObj: ScoredTransfer['fromAddress']; transfersByGroup: Map<number, ScoredTransfer[]> }>()

    for (const [gi, transfers] of groupTransfers) {
      for (const t of transfers) {
        for (const side of ['fromAddress', 'toAddress'] as const) {
          if (!isMatchCandidate(t[side])) continue
          const a = t[side].address.toLowerCase()
          if (!addrToGroups.has(a)) {
            addrToGroups.set(a, { groups: new Set(), addrObj: t[side], transfersByGroup: new Map() })
          }
          const info = addrToGroups.get(a)!
          info.groups.add(gi)
          if (!info.transfersByGroup.has(gi)) info.transfersByGroup.set(gi, [])
          info.transfersByGroup.get(gi)!.push(t)
        }
      }
    }

    const matched = new Set<string>()
    const matchedGrps: Record<string, MatchInfo> = {}
    for (const [addr, info] of addrToGroups) {
      if (info.groups.size >= 2) {
        matched.add(addr)
        matchedGrps[addr] = { addrObj: info.addrObj, transfersByGroup: info.transfersByGroup }
      }
    }

    const updatedTransfers = allTransfers.map((t) => {
      const fa = (t.fromAddress?.address || '').toLowerCase()
      const ta = (t.toAddress?.address || '').toLowerCase()
      const isMatched = matched.has(fa) || matched.has(ta)
      if (!isMatched) return t

      const newScore = Math.min(100, t._score + 30)
      let rl = t._riskLevel
      if (newScore >= 60) rl = 'critical'
      else if (newScore >= 40) rl = 'high'
      else if (newScore >= 20) rl = 'medium'

      return {
        ...t,
        _matched: true,
        _matchedFrom: matched.has(fa),
        _matchedTo: matched.has(ta),
        _score: newScore,
        _riskLevel: rl,
        _reasons: [...t._reasons, 'Address in multiple groups'],
      }
    })

    set({
      allTransfers: updatedTransfers,
      matchedAddresses: matched,
      matchedGroups: matchedGrps,
    })
  },

  cleanHighFreq: (threshold) => {
    const { allTransfers, addrCounts } = get()
    const hotAddrs = new Set<string>()
    for (const [addr, cnt] of addrCounts) {
      if (cnt >= threshold) hotAddrs.add(addr)
    }
    if (!hotAddrs.size) return 0

    const taintedAddrs = new Set(hotAddrs)
    for (const t of allTransfers) {
      const fa = (t.fromAddress?.address || '').toLowerCase()
      const ta = (t.toAddress?.address || '').toLowerCase()
      if (hotAddrs.has(fa) || hotAddrs.has(ta)) {
        if (fa) taintedAddrs.add(fa)
        if (ta) taintedAddrs.add(ta)
      }
    }

    const before = allTransfers.length
    const filtered = allTransfers.filter((t) => {
      const fa = (t.fromAddress?.address || '').toLowerCase()
      const ta = (t.toAddress?.address || '').toLowerCase()
      return !taintedAddrs.has(fa) && !taintedAddrs.has(ta)
    })

    set({ allTransfers: filtered })
    get().recomputeAddrCounts()
    return before - filtered.length
  },

  clear: () => set({
    allTransfers: [],
    matchedAddresses: new Set(),
    matchedGroups: {},
    addrCounts: new Map(),
  }),
}))
