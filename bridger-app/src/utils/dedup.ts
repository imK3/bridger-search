import type { ScoredTransfer } from '@/types/transfer'

export function dedupTransfers(transfers: ScoredTransfer[]): {
  deduped: ScoredTransfer[]
  removedCount: number
} {
  const seenHashes = new Map<string, number>()
  const dupeIds = new Set<string>()

  for (const t of transfers) {
    const h = t.transactionHash
    if (!h) continue
    if (seenHashes.has(h)) {
      if (t._group !== seenHashes.get(h)) {
        dupeIds.add(t.id)
      }
    } else {
      seenHashes.set(h, t._group)
    }
  }

  return {
    deduped: transfers.filter((t) => !dupeIds.has(t.id)),
    removedCount: dupeIds.size,
  }
}
