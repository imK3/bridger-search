export interface AddressInfo {
  address: string
  chain?: string
  contract?: boolean
  arkhamEntity?: {
    id: string
    name: string
    type?: string
    populatedTags?: Array<{ id: string; name?: string }>
  } | null
  arkhamLabel?: {
    name: string
  } | null
  predictedEntity?: {
    id: string
    name: string
    type?: string
    populatedTags?: Array<{ id: string; name?: string }>
  } | null
}

export interface Transfer {
  id: string
  transactionHash: string
  blockTimestamp: string
  blockNumber: number
  chain: string
  fromAddress: AddressInfo
  toAddress: AddressInfo
  tokenAddress?: string
  tokenName?: string
  tokenSymbol?: string
  tokenDecimals?: number
  historicalUSD: number
  unitValue: number
}

export type RiskLevel = 'critical' | 'high' | 'medium' | 'low' | 'clean'

export interface ScoredTransfer extends Transfer {
  _group: number
  _groupLetter: string
  _phase: 'before' | 'after'
  _score: number
  _riskLevel: RiskLevel
  _reasons: string[]
  _matched: boolean
  _matchedFrom: boolean
  _matchedTo: boolean
  _targetAmount: number
  _diff: number
  _feeRate: number
  _inputTs: number
}
