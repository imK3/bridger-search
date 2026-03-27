export type SearchMode = 'reverse' | 'forward'

export interface GroupParams {
  hash: string
  timestamp: number
  amount: number
  timeGte: number
  timeLte: number
  usdGte: number
  usdLte: number
  maxPages: number
  windowMin: number
  feeMin: number
  feeMax: number
}

export interface SharedParams {
  mode: SearchMode
  feeMin: number
  feeMax: number
  windowMin: number
  maxPages: number
  excludeRound: boolean
}

export interface GroupInput {
  hash: string
  time: string
  timestamp: string
  amount: string
  parsedChain?: string
}

export type SortKey = 'score' | 'time-asc' | 'time-desc' | 'amount'

export interface ColumnFilter {
  chain: string
  phase: string
  fromLabels: string[]
  toLabels: string[]
  tokens: string[]
  riskLevels: string[]
  amountMin: string
  amountMax: string
  sort: SortKey
  query: string
}
