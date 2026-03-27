import { useState, useEffect } from 'react'
import { fetchAddressTransfers } from '@/services/arkhamApi'
import { getDisplayName } from '@/services/scorer'
import { truncAddr, formatNum } from '@/utils/format'
import { copyToClipboard } from '@/utils/toast'
import type { Transfer } from '@/types/transfer'
import { X, Copy, ExternalLink, ArrowUpRight, ArrowDownLeft, Loader2 } from 'lucide-react'

/**
 * Shows recent transactions for a specific address.
 * Fetches ±5 minutes around the reference timestamp.
 * If no reference timestamp, uses a wide recent window.
 */
export function AddressActivityPanel({
  address,
  referenceTime,
  onClose,
}: {
  address: string
  referenceTime?: number  // ms timestamp, center of the ±5min window
  onClose: () => void
}) {
  const [transfers, setTransfers] = useState<Transfer[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [windowMin, setWindowMin] = useState(5)

  // Use the transaction's block time as center; fallback to recent 24h
  const centerTime = referenceTime || Date.now()

  useEffect(() => {
    loadData()
  }, [address, windowMin, centerTime])

  async function loadData() {
    setLoading(true)
    setError(null)
    try {
      const windowMs = windowMin * 60 * 1000
      const result = await fetchAddressTransfers({
        address,
        timeGte: centerTime - windowMs,
        timeLte: centerTime + windowMs,
        limit: 100,
      })
      setTransfers(result.transfers || [])
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load')
    } finally {
      setLoading(false)
    }
  }

  const centerTimeStr = new Date(centerTime).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })

  const totalIn = transfers.filter((t) => (t.toAddress?.address || '').toLowerCase() === address.toLowerCase()).reduce((s, t) => s + t.historicalUSD, 0)
  const totalOut = transfers.filter((t) => (t.fromAddress?.address || '').toLowerCase() === address.toLowerCase()).reduce((s, t) => s + t.historicalUSD, 0)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm" onClick={onClose}>
      <div
        className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-[95vw] max-w-[1100px] max-h-[85vh] overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 flex-shrink-0">
          <div>
            <h3 className="text-[16px] font-bold text-slate-800">Address Activity</h3>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-[12px] font-mono text-slate-400">{address}</span>
              <span className="text-[11px] text-slate-300">|</span>
              <span className="text-[11px] text-slate-400">around {centerTimeStr}</span>
              <button className="text-slate-300 hover:text-blue-500" onClick={() => copyToClipboard(address)}>
                <Copy className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {/* Time window selector */}
            <div className="flex items-center gap-1.5 text-[12px]">
              <span className="text-slate-400">Window:</span>
              {[5, 10, 30, 60].map((m) => (
                <button
                  key={m}
                  className={`px-2.5 py-1 rounded-lg text-[12px] font-medium border ${
                    windowMin === m
                      ? 'bg-blue-600 border-blue-600 text-white'
                      : 'border-slate-200 text-slate-500 hover:border-slate-300'
                  }`}
                  onClick={() => setWindowMin(m)}
                >
                  ±{m}m
                </button>
              ))}
            </div>
            <button className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-50" onClick={onClose}>
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Summary */}
        {!loading && transfers.length > 0 && (
          <div className="px-6 py-2.5 bg-slate-50/50 border-b border-slate-100 flex items-center gap-5 text-[13px] flex-shrink-0">
            <span className="text-slate-500">{transfers.length} transactions</span>
            <span className="h-4 w-px bg-slate-200" />
            <span className="flex items-center gap-1.5">
              <ArrowDownLeft className="w-3.5 h-3.5 text-cyan-500" />
              <span className="text-slate-400">In:</span>
              <span className="font-mono font-semibold text-slate-700">${formatNum(totalIn)}</span>
            </span>
            <span className="flex items-center gap-1.5">
              <ArrowUpRight className="w-3.5 h-3.5 text-orange-500" />
              <span className="text-slate-400">Out:</span>
              <span className="font-mono font-semibold text-slate-700">${formatNum(totalOut)}</span>
            </span>
          </div>
        )}

        {/* Content */}
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center py-16 text-slate-400 gap-2">
              <Loader2 className="w-4 h-4 animate-spin" />
              Loading...
            </div>
          ) : error ? (
            <div className="text-center py-16 text-red-500 text-[13px]">{error}</div>
          ) : transfers.length === 0 ? (
            <div className="text-center py-16 text-slate-400 text-[13px]">No transactions in this time window</div>
          ) : (
            <table className="w-full">
              <thead className="sticky top-0 bg-white border-b border-slate-200 z-10">
                <tr className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  <th className="px-3 py-2.5 text-left">Chain</th>
                  <th className="px-3 py-2.5 text-left">Time</th>
                  <th className="px-3 py-2.5 text-left">From</th>
                  <th className="px-2 py-2.5 text-center w-[30px]"></th>
                  <th className="px-3 py-2.5 text-left">To</th>
                  <th className="px-3 py-2.5 text-right">Amount</th>
                  <th className="px-3 py-2.5 text-left">Token</th>
                  <th className="px-3 py-2.5 w-[36px]"></th>
                </tr>
              </thead>
              <tbody>
                {transfers.map((t) => {
                  const fromAddr = t.fromAddress?.address || ''
                  const toAddr = t.toAddress?.address || ''
                  const fromName = getDisplayName(t.fromAddress)
                  const toName = getDisplayName(t.toAddress)
                  const isOut = fromAddr.toLowerCase() === address.toLowerCase()
                  const time = new Date(t.blockTimestamp)
                  const timeStr = time.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })

                  return (
                    <tr key={t.id} className="border-b border-slate-50 hover:bg-slate-50/50">
                      {/* Chain */}
                      <td className="px-3 py-2.5">
                        <span className="text-[10px] font-bold uppercase text-slate-400">{(t.chain || '').toUpperCase()}</span>
                      </td>
                      {/* Time */}
                      <td className="px-3 py-2.5">
                        <span className="text-[12px] font-mono text-slate-600 whitespace-nowrap">{timeStr}</span>
                      </td>
                      {/* From */}
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`text-[12px] font-mono cursor-pointer hover:text-blue-500 ${fromAddr.toLowerCase() === address.toLowerCase() ? 'text-slate-400' : 'text-slate-800'}`}
                            onClick={() => copyToClipboard(fromAddr)}
                          >
                            {truncAddr(fromAddr)}
                          </span>
                          <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded border whitespace-nowrap ${
                            fromName === 'Unknown' ? 'bg-red-50 text-red-500 border-red-200' : 'bg-slate-50 text-slate-500 border-slate-200'
                          }`}>
                            {fromName}
                          </span>
                        </div>
                      </td>
                      {/* Arrow */}
                      <td className="px-2 py-2.5 text-center">
                        <span className="text-slate-300 text-[11px]">→</span>
                      </td>
                      {/* To */}
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`text-[12px] font-mono cursor-pointer hover:text-blue-500 ${toAddr.toLowerCase() === address.toLowerCase() ? 'text-slate-400' : 'text-slate-800'}`}
                            onClick={() => copyToClipboard(toAddr)}
                          >
                            {truncAddr(toAddr)}
                          </span>
                          <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded border whitespace-nowrap ${
                            toName === 'Unknown' ? 'bg-red-50 text-red-500 border-red-200' : 'bg-slate-50 text-slate-500 border-slate-200'
                          }`}>
                            {toName}
                          </span>
                        </div>
                      </td>
                      {/* Amount */}
                      <td className="px-3 py-2.5 text-right">
                        <span className={`text-[13px] font-mono font-semibold ${isOut ? 'text-orange-600' : 'text-cyan-600'}`}>
                          {isOut ? '-' : '+'}${formatNum(t.historicalUSD)}
                        </span>
                      </td>
                      {/* Token */}
                      <td className="px-3 py-2.5">
                        <span className="text-[12px] text-slate-500">{t.tokenSymbol || '-'}</span>
                      </td>
                      {/* Link */}
                      <td className="px-3 py-2.5">
                        <a
                          href={`https://intel.arkm.com/explorer/tx/${t.transactionHash}`}
                          target="_blank"
                          rel="noopener"
                          className="text-slate-300 hover:text-blue-500"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  )
}
