import type { ScoredTransfer } from '@/types/transfer'
import { ChainBadge } from '@/components/common/ChainBadge'
import { EntityBadge } from '@/components/common/EntityBadge'
import { RiskBadge } from '@/components/common/RiskBadge'
import { AddressDisplay } from '@/components/common/AddressDisplay'
import { formatNum, formatTimeDiff } from '@/utils/format'
import { useResultStore } from '@/stores/resultStore'
import { Trash2, ExternalLink } from 'lucide-react'

const RISK_BORDER: Record<string, string> = {
  critical: 'border-l-red-500',
  high: 'border-l-orange-500',
  medium: 'border-l-amber-500',
  low: 'border-l-green-500',
  clean: 'border-l-slate-300',
}

export function TransferCard({
  transfer,
  onClick,
  selected,
}: {
  transfer: ScoredTransfer
  onClick: () => void
  selected: boolean
}) {
  const removeTransfer = useResultStore((s) => s.removeTransfer)

  const t = transfer
  const blockTime = new Date(t.blockTimestamp)
  const timeStr = blockTime.toLocaleString('zh-CN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  const dateStr = blockTime.toLocaleString('zh-CN', { month: '2-digit', day: '2-digit' })
  const timeDiffMs = t._inputTs ? (blockTime.getTime() - t._inputTs) : 0
  const timeDiffStr = t._inputTs ? formatTimeDiff(timeDiffMs) + (timeDiffMs < 0 ? ' before' : ' after') : ''
  const phase = t._phase || 'before'

  function handleDelete(e: React.MouseEvent) {
    e.stopPropagation()
    removeTransfer(t.id)
  }

  return (
    <div
      className={`group bg-white border border-slate-200/80 rounded-xl p-3.5 cursor-pointer border-l-[3px] shadow-[0_1px_2px_rgba(0,0,0,0.03)] hover:shadow-[0_3px_12px_rgba(0,0,0,0.06)] hover:-translate-y-px ${RISK_BORDER[t._riskLevel]} ${t._matched ? 'ring-1 ring-amber-200/60' : ''} ${selected ? 'ring-2 ring-blue-400' : ''}`}
      onClick={onClick}
    >
      {/* Top row: phase + chain + time + score */}
      <div className="flex justify-between items-center mb-2">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
            phase === 'before'
              ? 'bg-cyan-50 text-cyan-600'
              : 'bg-orange-50 text-orange-600'
          }`}>
            {phase === 'before' ? 'BEFORE' : 'AFTER'}
          </span>
          <ChainBadge chain={t.chain} />
          <span className="text-[13px] font-mono text-slate-600">{dateStr} {timeStr}</span>
          {timeDiffStr && (
            <span className={`text-[11px] font-mono font-medium px-1.5 py-0.5 rounded ${
              phase === 'before' ? 'text-cyan-500 bg-cyan-50/50' : 'text-orange-500 bg-orange-50/50'
            }`}>
              {timeDiffStr}
            </span>
          )}
          {t._matched && (
            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-50 text-amber-600 border border-amber-200">
              MATCH
            </span>
          )}
        </div>
        <RiskBadge score={t._score} level={t._riskLevel} />
      </div>

      {/* From: address first, then label */}
      <div className="flex items-center gap-1.5 mb-1">
        <span className="text-[11px] text-slate-400 w-9 text-right font-medium flex-shrink-0">From</span>
        <AddressDisplay address={t.fromAddress?.address || ''} matched={t._matchedFrom} dir="from" refTime={blockTime.getTime()} />
        <EntityBadge address={t.fromAddress} />
      </div>

      <div className="pl-10 text-slate-300 text-[10px] leading-none">↓</div>

      {/* To: address first, then label */}
      <div className="flex items-center gap-1.5 mt-1">
        <span className="text-[11px] text-slate-400 w-9 text-right font-medium flex-shrink-0">To</span>
        <AddressDisplay address={t.toAddress?.address || ''} matched={t._matchedTo} dir="to" refTime={blockTime.getTime()} />
        <EntityBadge address={t.toAddress} />
      </div>

      {/* Amount + Token */}
      <div className="flex items-baseline gap-2 pl-10 mt-2">
        <span className="text-[17px] font-bold font-mono text-slate-900">${formatNum(t.historicalUSD)}</span>
        <span className="text-[12px] text-slate-400 font-medium">{formatNum(t.unitValue)} {t.tokenSymbol || ''}</span>
        {t._targetAmount ? (
          <span className={`text-[11px] font-mono px-1.5 py-0.5 rounded ${t._diff >= 0 ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-500'}`}>
            {t._diff >= 0 ? '+' : ''}{(t._feeRate * 100).toFixed(2)}%
          </span>
        ) : null}
      </div>

      {/* Footer: tx hash clickable */}
      <div className="flex justify-between items-center mt-2 pt-2 border-t border-slate-100">
        <a
          className="font-mono text-[11px] text-slate-400 hover:text-blue-500 no-underline flex items-center gap-1"
          href={`https://intel.arkm.com/explorer/tx/${t.transactionHash}`}
          target="_blank"
          rel="noopener"
          onClick={(e) => e.stopPropagation()}
        >
          {t.transactionHash ? t.transactionHash.slice(0, 12) + '...' + t.transactionHash.slice(-8) : ''}
          <ExternalLink className="w-3 h-3" />
        </a>
        <button
          className="text-slate-300 hover:text-red-500 hover:bg-red-50 p-1 rounded opacity-0 group-hover:opacity-100"
          onClick={handleDelete}
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  )
}
