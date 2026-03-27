import type { Transfer, ScoredTransfer } from '@/types/transfer'
import type { GroupParams } from '@/types/search'
import { fetchTransfers } from './arkhamApi'
import { scoreTransfer } from './scorer'
import { GROUP_LETTERS } from '@/constants/chains'

export type ProgressCallback = (groupIdx: number, phase: string, text: string) => void

async function fetchRaw(
  timeGte: number,
  timeLte: number,
  usdGte: number,
  usdLte: number,
  maxPages: number,
  signal: AbortSignal,
  onProgress?: (text: string) => void,
): Promise<Transfer[]> {
  const transfers: Transfer[] = []
  const seen = new Set<string>()
  let totalPages = maxPages

  for (let p = 0; p < totalPages; p++) {
    if (signal.aborted) break

    let res: { transfers: Transfer[]; count: number } | null = null
    for (let retry = 0; retry < 3; retry++) {
      try {
        res = await fetchTransfers({
          timeGte, timeLte, usdGte, usdLte,
          offset: p * 100, limit: 100, signal,
        })
        break
      } catch (e: unknown) {
        if (e instanceof Error && e.name === 'AbortError' && signal.aborted) throw e
        onProgress?.(`Timeout - retry in 5s`)
        await new Promise((r) => setTimeout(r, 5000))
      }
    }

    if (!res) break
    if (!res.transfers?.length) break

    if (p === 0 && res.count) {
      totalPages = Math.min(totalPages, Math.ceil(res.count / 100))
    }

    for (const t of res.transfers) {
      if (!seen.has(t.id)) {
        seen.add(t.id)
        transfers.push(t)
      }
    }

    onProgress?.(`loading...`)
    if (p < totalPages - 1) await new Promise((r) => setTimeout(r, 200))
  }

  return transfers
}

export async function searchReverse(
  params: GroupParams,
  groupIdx: number,
  signal: AbortSignal,
  onProgress?: ProgressCallback,
): Promise<ScoredTransfer[]> {
  const letter = GROUP_LETTERS[groupIdx]
  const winMs = params.windowMin * 60000

  onProgress?.(groupIdx, 'before', `${letter}: before...`)
  const rawBefore = await fetchRaw(
    params.timeGte, params.timeLte, params.usdGte, params.usdLte,
    params.maxPages, signal,
    (text) => onProgress?.(groupIdx, 'before', `${letter}: ${text}`),
  )

  const beforeTransfers: ScoredTransfer[] = rawBefore.map((t) => ({
    ...scoreTransfer(t, params.amount),
    _group: groupIdx,
    _groupLetter: letter,
    _inputTs: params.timestamp,
    _phase: 'before' as const,
  }))

  const beforeToAddrs = new Set<string>()
  for (const t of beforeTransfers) {
    if (t.toAddress?.address) beforeToAddrs.add(t.toAddress.address.toLowerCase())
  }

  onProgress?.(groupIdx, 'after', `${letter}: after...`)
  const afterTimeGte = params.timeLte
  const afterTimeLte = params.timeLte + winMs
  const rawAfter = await fetchRaw(
    afterTimeGte, afterTimeLte, params.usdGte, params.usdLte,
    params.maxPages, signal,
    (text) => onProgress?.(groupIdx, 'after', `${letter}: ${text}`),
  )

  const afterTransfers: ScoredTransfer[] = []
  for (const t of rawAfter) {
    const fromAddr = (t.fromAddress?.address || '').toLowerCase()
    if (beforeToAddrs.has(fromAddr)) {
      const scored = scoreTransfer(t, params.amount)
      const boostedScore = Math.min(100, scored._score + 20)
      const reasons = [...scored._reasons, 'To→From chain (after event)']
      let rl = scored._riskLevel
      if (boostedScore >= 60) rl = 'critical'
      else if (boostedScore >= 40) rl = 'high'
      else if (boostedScore >= 20) rl = 'medium'

      afterTransfers.push({
        ...scored,
        _group: groupIdx,
        _groupLetter: letter,
        _inputTs: params.timestamp,
        _phase: 'after' as const,
        _score: boostedScore,
        _riskLevel: rl,
        _reasons: reasons,
      })
    }
  }

  return [...beforeTransfers, ...afterTransfers]
}

export async function searchForward(
  params: GroupParams,
  groupIdx: number,
  signal: AbortSignal,
  onProgress?: ProgressCallback,
): Promise<ScoredTransfer[]> {
  const letter = GROUP_LETTERS[groupIdx]
  const winMs = params.windowMin * 60000
  const fwdUsdGte = Math.floor(params.amount * (1 - params.feeMax))
  const fwdUsdLte = Math.floor(params.amount * (1 - params.feeMin))

  onProgress?.(groupIdx, 'forward', `${letter}: forward...`)
  const rawAfter = await fetchRaw(
    params.timestamp, params.timestamp + winMs, fwdUsdGte, fwdUsdLte,
    params.maxPages, signal,
    (text) => onProgress?.(groupIdx, 'forward', `${letter}: ${text}`),
  )

  return rawAfter.map((t) => ({
    ...scoreTransfer(t, params.amount),
    _group: groupIdx,
    _groupLetter: letter,
    _inputTs: params.timestamp,
    _phase: 'after' as const,
  }))
}
