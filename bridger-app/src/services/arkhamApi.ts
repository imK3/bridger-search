import type { Transfer } from '@/types/transfer'

const API_BASE = ''

export function fetchWithTimeout(
  url: string,
  opts: RequestInit = {},
  ms = 15000,
): Promise<Response> {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), ms)
  if (opts.signal) {
    opts.signal.addEventListener('abort', () => ctrl.abort())
  }
  return fetch(url, { ...opts, signal: ctrl.signal }).finally(() =>
    clearTimeout(timer),
  )
}

export async function fetchTransfers(params: {
  timeGte: number
  timeLte: number
  usdGte: number
  usdLte: number
  offset: number
  limit: number
  signal?: AbortSignal
}): Promise<{ transfers: Transfer[]; count: number }> {
  const url =
    `${API_BASE}/transfers?base=all` +
    `&usdGte=${params.usdGte}&usdLte=${params.usdLte}` +
    `&sortDir=desc&sortKey=time&limit=${params.limit}&offset=${params.offset}` +
    `&flow=all&timeGte=${params.timeGte}&timeLte=${params.timeLte}`

  const res = await fetchWithTimeout(url, { signal: params.signal })
  if (!res.ok) throw new Error(`API error: ${res.status}`)
  return res.json()
}

export async function fetchTxInfo(hash: string): Promise<Record<string, { blockTimestamp: string; anyTransfers?: Transfer[] }>> {
  const res = await fetchWithTimeout(`${API_BASE}/tx/${encodeURIComponent(hash)}`)
  if (!res.ok) throw new Error(`tx lookup failed: ${res.status}`)
  return res.json()
}

export async function fetchTxTransfers(hash: string, chain: string): Promise<Transfer[]> {
  const res = await fetchWithTimeout(
    `${API_BASE}/transfers/tx/${encodeURIComponent(hash)}?chain=${encodeURIComponent(chain)}&transferType=token`,
  )
  if (!res.ok) throw new Error(`transfers lookup failed: ${res.status}`)
  return res.json()
}

export async function fetchConfig(): Promise<{
  hasCookie: boolean
  hasPayload: boolean
  hasTimestamp: boolean
  cookiePreview: string
}> {
  const res = await fetch(`${API_BASE}/config`)
  return res.json()
}

export async function saveConfig(config: {
  cookie: string
  xPayload: string
  xTimestamp: string
}): Promise<void> {
  const res = await fetch(`${API_BASE}/config`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(config),
  })
  if (!res.ok) throw new Error('Failed to save config')
}

export async function fetchAddressTransfers(params: {
  address: string
  timeGte: number
  timeLte: number
  limit?: number
}): Promise<{ transfers: Transfer[]; count: number }> {
  const limit = params.limit || 100
  const url =
    `${API_BASE}/transfers?base=${encodeURIComponent(params.address)}` +
    `&flow=all&sortKey=time&sortDir=desc&limit=${limit}&offset=0` +
    `&usdGte=0.02` +
    `&timeGte=${params.timeGte}&timeLte=${params.timeLte}`

  const res = await fetchWithTimeout(url)
  if (!res.ok) throw new Error(`API error: ${res.status}`)
  return res.json()
}

export async function testConnection(): Promise<boolean> {
  const res = await fetchWithTimeout(
    `${API_BASE}/transfers?base=all&limit=1&offset=0&flow=all&sortDir=desc&sortKey=time`,
  )
  if (!res.ok) return false
  const data = await res.json()
  return !!data.transfers
}
