export type EntityType = 'mixer' | 'exchange' | 'dex' | 'bridge' | 'unknown' | 'other'

export interface SearchHistoryRecord {
  id?: number
  createdAt: Date
  mode: 'reverse' | 'forward'
  groups: Array<{
    hash: string
    timestamp: number
    amount: number
  }>
  sharedParams: {
    feeMin: number
    feeMax: number
    windowMin: number
    maxPages: number
  }
  resultCount: number
  matchCount: number
  label?: string
}

export interface ResultCacheRecord {
  searchId: number
  transfers: string
  matchedAddresses: string
}

export interface ParamTemplate {
  id?: number
  name: string
  feeMin: number
  feeMax: number
  windowMin: number
  maxPages: number
}
