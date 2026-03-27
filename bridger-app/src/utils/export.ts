import type { ScoredTransfer } from '@/types/transfer'

export function exportAsJSON(transfers: ScoredTransfer[], filename: string) {
  const clean = transfers.map((t) => {
    const c = { ...t }
    const metaKeys = [
      '_score', '_riskLevel', '_reasons', '_group', '_groupLetter',
      '_matched', '_matchedFrom', '_matchedTo', '_targetAmount',
      '_diff', '_feeRate', '_inputTs', '_phase',
    ] as const
    for (const k of metaKeys) {
      delete (c as Record<string, unknown>)[k]
    }
    return c
  })
  const blob = new Blob([JSON.stringify(clean, null, 2)], { type: 'application/json' })
  downloadBlob(blob, filename + '.json')
}

export function exportAsCSV(transfers: ScoredTransfer[], filename: string) {
  const headers = [
    'group', 'phase', 'chain', 'blockTimestamp', 'transactionHash',
    'fromAddress', 'fromEntity', 'toAddress', 'toEntity',
    'historicalUSD', 'tokenSymbol', 'unitValue',
    'riskScore', 'riskLevel', 'reasons',
  ]
  const rows = transfers.map((t) => [
    t._groupLetter, t._phase, t.chain, t.blockTimestamp, t.transactionHash,
    t.fromAddress?.address ?? '', t.fromAddress?.arkhamEntity?.name ?? '',
    t.toAddress?.address ?? '', t.toAddress?.arkhamEntity?.name ?? '',
    t.historicalUSD, t.tokenSymbol ?? '', t.unitValue,
    t._score, t._riskLevel, t._reasons.join('; '),
  ])
  const csv = [headers.join(','), ...rows.map((r) => r.map((v) => `"${v}"`).join(','))].join('\n')
  const blob = new Blob([csv], { type: 'text/csv' })
  downloadBlob(blob, filename + '.csv')
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
