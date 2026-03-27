import { db } from './database'
import type { SearchHistoryRecord } from '@/types/entity'

export async function addSearchHistory(record: Omit<SearchHistoryRecord, 'id'>): Promise<number> {
  const id = await db.searchHistory.add(record as SearchHistoryRecord)
  return id as number
}

export async function getAllSearchHistory(): Promise<SearchHistoryRecord[]> {
  return db.searchHistory.orderBy('createdAt').reverse().toArray()
}

export async function deleteSearchHistory(id: number): Promise<void> {
  await db.searchHistory.delete(id)
  await db.resultCache.delete(id)
}

export async function updateSearchHistoryLabel(id: number, label: string): Promise<void> {
  await db.searchHistory.update(id, { label })
}
