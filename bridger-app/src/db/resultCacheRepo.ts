import { db } from './database'
import type { ScoredTransfer } from '@/types/transfer'

export async function saveResultCache(
  searchId: number,
  transfers: ScoredTransfer[],
  matchedAddresses: string[],
): Promise<void> {
  await db.resultCache.put({
    searchId,
    transfers: JSON.stringify(transfers),
    matchedAddresses: JSON.stringify(matchedAddresses),
  })
}

export async function loadResultCache(
  searchId: number,
): Promise<{ transfers: ScoredTransfer[]; matchedAddresses: string[] } | null> {
  const record = await db.resultCache.get(searchId)
  if (!record) return null
  return {
    transfers: JSON.parse(record.transfers),
    matchedAddresses: JSON.parse(record.matchedAddresses),
  }
}
