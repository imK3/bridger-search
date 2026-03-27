import type { ScoredTransfer } from '@/types/transfer'
import { ChainBadge } from '@/components/common/ChainBadge'
import { formatNum, formatTimeDiff, truncAddr } from '@/utils/format'
import { copyToClipboard } from '@/utils/toast'
import { useResultStore } from '@/stores/resultStore'
import { useFilterStore } from '@/stores/filterStore'
import { getDisplayName } from '@/services/scorer'
import { Trash2, Copy } from 'lucide-react'

const RISK_COLORS: Record<string, string> = {
  critical: 'text-red-600 bg-red-50',
  high: 'text-orange-600 bg-orange-50',
  medium: 'text-amber-600 bg-amber-50',
  low: 'text-green-600 bg-green-50',
  clean: 'text-slate-400 bg-slate-50',
}

const RISK_DOT: Record<string, string> = {
  critical: 'bg-red-500',
  high: 'bg-orange-500',
  medium: 'bg-amber-500',
  low: 'bg-green-500',
  clean: 'bg-slate-300',
}

export function TransferRow({
  transfer: t,
  onClick,
  selected,
}: {
  transfer: ScoredTransfer
  onClick: () => void
  selected: boolean
}) {
  const removeTransfer = useResultStore((s) => s.removeTransfer)
  const addrCounts = useResultStore((s) => s.addrCounts)
  const setFocusAddr = useFilterStore((s) => s.setFocusAddr)

  const blockTime = new Date(t.blockTimestamp)
  const timeStr = blockTime.toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })
  const timeDiffMs = t._inputTs ? (blockTime.getTime() - t._inputTs) : 0
  const timeDiffStr = t._inputTs ? formatTimeDiff(timeDiffMs) + (timeDiffMs < 0 ? ' before' : ' after') : ''
  const phase = t._phase || 'before'

  const fromName = getDisplayName(t.fromAddress)
  const toName = getDisplayName(t.toAddress)
  const fromAddr = t.fromAddress?.address || ''
  const toAddr = t.toAddress?.address || ''
  const fromCount = addrCounts.get(fromAddr.toLowerCase()) || 0
  const toCount = addrCounts.get(toAddr.toLowerCase()) || 0

  function handleCopy(e: React.MouseEvent, addr: string) {
    e.stopPropagation()
    copyToClipboard(addr)
  }

  function handleFocus(e: React.MouseEvent, addr: string) {
    e.stopPropagation()
    setFocusAddr(addr.toLowerCase())
  }

  return (
    <tr
      className={`group border-b border-slate-100 cursor-pointer hover:bg-blue-50/30 ${selected ? 'bg-blue-50/50' : ''} ${t._matched ? 'bg-amber-50/20' : ''}`}
      onClick={onClick}
    >
      {/* Risk score */}
      <td className="px-2 py-2.5 w-[50px]">
        <div className="flex items-center gap-1.5">
          <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${RISK_DOT[t._riskLevel]}`} />
          <span className={`text-[12px] font-bold font-mono px-1.5 py-0.5 rounded ${RISK_COLORS[t._riskLevel]}`}>
            {t._score}
          </span>
        </div>
      </td>

      {/* Phase + Chain */}
      <td className="px-2 py-2.5 w-[100px]">
        <div className="flex items-center gap-1.5">
          <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded uppercase ${
            phase === 'before' ? 'bg-cyan-50 text-cyan-600' : 'bg-orange-50 text-orange-600'
          }`}>
            {phase === 'before' ? 'PRE' : 'POST'}
          </span>
          <ChainBadge chain={t.chain} />
        </div>
      </td>

      {/* Time */}
      <td className="px-2 py-2.5 w-[160px]">
        <div className="text-[12px] font-mono text-slate-700">{timeStr}</div>
        {timeDiffStr && (
          <div className={`text-[10px] font-mono font-medium mt-0.5 ${
            phase === 'before' ? 'text-cyan-500' : 'text-orange-500'
          }`}>
            {timeDiffStr}
          </div>
        )}
      </td>

      {/* From */}
      <td className="px-2 py-2.5">
        <div className="flex items-center gap-1.5">
          <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border whitespace-nowrap ${
            fromName === 'Unknown' ? 'bg-red-50 text-red-500 border-red-200' : 'bg-slate-50 text-slate-600 border-slate-200'
          }`}>
            {fromName}
          </span>
          <span className={`font-mono text-[12px] ${t._matchedFrom ? 'text-amber-600 font-semibold' : 'text-slate-600'}`}>
            {truncAddr(fromAddr)}
          </span>
          {fromCount > 1 && (
            <span
              className={`text-[9px] font-bold text-white rounded-full px-1.5 leading-[16px] cursor-pointer ${fromCount >= 6 ? 'bg-red-500' : fromCount >= 3 ? 'bg-orange-500' : 'bg-blue-500'}`}
              onClick={(e) => handleFocus(e, fromAddr)}
            >
              {fromCount}
            </span>
          )}
          <button className="opacity-0 group-hover:opacity-100 text-slate-300 hover:text-blue-500" onClick={(e) => handleCopy(e, fromAddr)}>
            <Copy className="w-3 h-3" />
          </button>
        </div>
      </td>

      {/* To */}
      <td className="px-2 py-2.5">
        <div className="flex items-center gap-1.5">
          <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border whitespace-nowrap ${
            toName === 'Unknown' ? 'bg-red-50 text-red-500 border-red-200' : 'bg-slate-50 text-slate-600 border-slate-200'
          }`}>
            {toName}
          </span>
          <span className={`font-mono text-[12px] ${t._matchedTo ? 'text-amber-600 font-semibold' : 'text-slate-600'}`}>
            {truncAddr(toAddr)}
          </span>
          {toCount > 1 && (
            <span
              className={`text-[9px] font-bold text-white rounded-full px-1.5 leading-[16px] cursor-pointer ${toCount >= 6 ? 'bg-red-500' : toCount >= 3 ? 'bg-orange-500' : 'bg-blue-500'}`}
              onClick={(e) => handleFocus(e, toAddr)}
            >
              {toCount}
            </span>
          )}
          <button className="opacity-0 group-hover:opacity-100 text-slate-300 hover:text-blue-500" onClick={(e) => handleCopy(e, toAddr)}>
            <Copy className="w-3 h-3" />
          </button>
        </div>
      </td>

      {/* Amount */}
      <td className="px-2 py-2.5 w-[180px] text-right">
        <div className="text-[13px] font-bold font-mono text-slate-800">${formatNum(t.historicalUSD)}</div>
        <div className="flex items-center justify-end gap-1.5 mt-0.5">
          <span className="text-[10px] text-slate-400">{t.tokenSymbol || ''}</span>
          {t._targetAmount ? (
            <span className={`text-[10px] font-mono ${t._diff >= 0 ? 'text-green-600' : 'text-red-500'}`}>
              {t._diff >= 0 ? '+' : ''}{(t._feeRate * 100).toFixed(2)}%
            </span>
          ) : null}
        </div>
      </td>

      {/* Match + Actions */}
      <td className="px-2 py-2.5 w-[60px]">
        <div className="flex items-center gap-1">
          {t._matched && (
            <span className="text-[8px] font-bold px-1.5 py-0.5 rounded bg-amber-50 text-amber-600 border border-amber-200">M</span>
          )}
          <button
            className="opacity-0 group-hover:opacity-100 p-1 rounded text-slate-300 hover:text-red-500 hover:bg-red-50"
            onClick={(e) => { e.stopPropagation(); removeTransfer(t.id) }}
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      </td>
    </tr>
  )
}
