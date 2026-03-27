import type { ScoredTransfer } from '@/types/transfer'
import { useResultStore } from '@/stores/resultStore'
import { getDisplayName, getEntityType, getEntityId } from '@/services/scorer'
import { formatNum, formatTimeDiff, truncAddr } from '@/utils/format'
import { toast } from '@/utils/toast'
import { GROUP_COLORS } from '@/constants/chains'
import { X } from 'lucide-react'
import { EntityBadge } from '@/components/common/EntityBadge'
import { fetchTxInfo } from '@/services/arkhamApi'
import { useState } from 'react'

const GROUP_LETTERS = ['A', 'B', 'C']

const RISK_STYLE: Record<string, string> = {
  critical: 'bg-red-50 text-red-600',
  high: 'bg-orange-50 text-orange-600',
  medium: 'bg-amber-50 text-amber-600',
  low: 'bg-green-50 text-green-600',
  clean: 'bg-slate-100 text-slate-400',
}

export function DetailDrawer({
  transferId,
  onClose,
}: {
  transferId: string | null
  onClose: () => void
}) {
  const allTransfers = useResultStore((s) => s.allTransfers)
  const [internals, setInternals] = useState<any[] | null>(null)
  const [loadingInternals, setLoadingInternals] = useState(false)

  const t = transferId ? allTransfers.find((x) => x.id === transferId) : null
  if (!t) return null

  const blockTime = new Date(t.blockTimestamp)
  const timeDiffMs = t._inputTs ? (blockTime.getTime() - t._inputTs) : 0
  const timeDiffStr = t._inputTs ? formatTimeDiff(timeDiffMs) + (timeDiffMs < 0 ? ' before' : ' after') : ''

  async function loadInternalTransfers() {
    if (!t) return
    setLoadingInternals(true)
    try {
      const data = await fetchTxInfo(t.transactionHash)
      const chainData = data[t.chain] || Object.values(data)[0]
      setInternals(chainData?.anyTransfers || [])
    } catch {
      setInternals([])
    } finally {
      setLoadingInternals(false)
    }
  }

  function copyJson() {
    const c = { ...t } as Record<string, unknown>
    const metaKeys = ['_score', '_riskLevel', '_reasons', '_group', '_groupLetter', '_matched', '_matchedFrom', '_matchedTo', '_targetAmount', '_diff', '_feeRate', '_inputTs', '_phase']
    for (const k of metaKeys) delete c[k]
    navigator.clipboard.writeText(JSON.stringify(c, null, 2))
    toast('JSON copied')
  }

  const color = GROUP_COLORS[t._group]
  const letter = GROUP_LETTERS[t._group]

  return (
    <div className="w-[440px] bg-white border-l border-slate-200 flex-shrink-0 overflow-y-auto shadow-[-2px_0_12px_rgba(0,0,0,0.04)]">
      <div className="p-5">
        {/* Header */}
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center gap-2 text-[15px] font-bold text-slate-900">
            Transfer Detail
            <span className="text-[12px] font-bold px-1.5 py-0.5 rounded" style={{ backgroundColor: color + '15', color }}>
              {letter}
            </span>
          </div>
          <button className="border border-slate-200 rounded-md p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-50" onClick={onClose}>
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Match Alert */}
        {t._matched && (
          <div className="bg-amber-50 border border-amber-200 rounded-lg px-3 py-2.5 mb-4">
            <div className="text-amber-600 font-bold text-[12px]">⚡ Address Match</div>
            <div className="text-[11px] text-amber-700 mt-0.5">
              {t._matchedFrom ? 'From' : ''}{t._matchedFrom && t._matchedTo ? ' & ' : ''}{t._matchedTo ? 'To' : ''} address found across multiple groups
            </div>
          </div>
        )}

        {/* Risk */}
        <Section title="Risk Assessment">
          <Row label="Score">
            <span className={`font-mono font-bold text-[13px] px-2 py-0.5 rounded-md ${RISK_STYLE[t._riskLevel]}`}>
              {t._score} / 100
            </span>
          </Row>
          <div className="mt-1.5 flex flex-col gap-0.5">
            {t._reasons.map((r, i) => (
              <div key={i} className={`text-[11px] flex items-center gap-1 ${
                t._riskLevel === 'critical' ? 'text-red-500' : t._riskLevel === 'high' ? 'text-orange-500' : 'text-amber-600'
              }`}>
                <span className="text-[6px]">●</span> {r}
              </div>
            ))}
          </div>
        </Section>

        {/* Time */}
        <Section title="Time">
          <Row label="Block Time">
            <span className="text-slate-900">{blockTime.toLocaleString('zh-CN')}</span>
          </Row>
          {timeDiffStr && (
            <Row label="Time Diff">
              <span className={`text-[11px] font-mono font-semibold px-1.5 rounded ${
                t._phase === 'before' ? 'text-cyan-600 bg-cyan-50' : 'text-orange-600 bg-orange-50'
              }`}>
                {timeDiffStr}
              </span>
            </Row>
          )}
        </Section>

        {/* Amount */}
        <Section title="Amount">
          <Row label="USD Value">
            <span className="text-slate-900 text-[14px] font-bold font-mono">${formatNum(t.historicalUSD)}</span>
          </Row>
          <Row label="Token">
            <span className="font-mono">{formatNum(t.unitValue)} {t.tokenSymbol || ''}</span>
          </Row>
          {t._targetAmount ? (
            <>
              <Row label="Target"><span className="font-mono">${formatNum(t._targetAmount)}</span></Row>
              <Row label="Fee Diff">
                <span className={`font-mono text-[11px] px-1.5 rounded ${t._diff >= 0 ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-500'}`}>
                  {t._diff >= 0 ? '+' : ''}${formatNum(t._diff)} ({(t._feeRate * 100).toFixed(2)}%)
                </span>
              </Row>
            </>
          ) : null}
        </Section>

        {/* From Address */}
        <Section title={<>From Address {t._matchedFrom && <span className="text-[8px] font-bold px-1.5 py-0.5 rounded bg-amber-50 text-amber-600 border border-amber-200 ml-1">MATCH</span>}</>}>
          <div className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5 mb-1.5">
            <div className="font-mono text-[11px] text-slate-900 break-all leading-relaxed">{t.fromAddress?.address}</div>
            <div className="flex items-center gap-1.5 mt-1.5">
              <EntityBadge address={t.fromAddress} />
              {t.fromAddress?.contract && <span className="text-[10px] text-slate-400">(contract)</span>}
            </div>
          </div>
          <a href={`https://intel.arkm.com/explorer/address/${t.fromAddress?.address}`} target="_blank" rel="noopener" className="text-[10px] text-blue-500 hover:text-blue-600 no-underline">
            View on Arkham ↗
          </a>
        </Section>

        {/* To Address */}
        <Section title={<>To Address {t._matchedTo && <span className="text-[8px] font-bold px-1.5 py-0.5 rounded bg-amber-50 text-amber-600 border border-amber-200 ml-1">MATCH</span>}</>}>
          <div className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5 mb-1.5">
            <div className="font-mono text-[11px] text-slate-900 break-all leading-relaxed">{t.toAddress?.address}</div>
            <div className="flex items-center gap-1.5 mt-1.5">
              <EntityBadge address={t.toAddress} />
              {t.toAddress?.contract && <span className="text-[10px] text-slate-400">(contract)</span>}
            </div>
          </div>
          <a href={`https://intel.arkm.com/explorer/address/${t.toAddress?.address}`} target="_blank" rel="noopener" className="text-[10px] text-blue-500 hover:text-blue-600 no-underline">
            View on Arkham ↗
          </a>
        </Section>

        {/* Transaction */}
        <Section title="Transaction">
          <Row label="Hash"><span className="font-mono text-[10px]">{t.transactionHash}</span></Row>
          <Row label="Block"><span className="font-mono">{t.blockNumber}</span></Row>
          <Row label="Chain"><span>{(t.chain || '').toUpperCase()}</span></Row>
        </Section>

        {/* Internal Transfers */}
        <Section title="Internal Transfers">
          {internals === null ? (
            <button
              className="px-3 py-1.5 rounded-md border border-slate-200 text-slate-500 text-[11px] font-medium hover:border-blue-400 hover:text-blue-500 transition-all"
              onClick={loadInternalTransfers}
              disabled={loadingInternals}
            >
              {loadingInternals ? 'Loading...' : 'Load'}
            </button>
          ) : internals.length === 0 ? (
            <span className="text-[11px] text-slate-400">None found</span>
          ) : (
            <div className="flex flex-col gap-1.5">
              {internals.map((it: any, idx: number) => (
                <div key={idx} className="bg-slate-50 border border-slate-200 rounded-md px-2.5 py-2 text-[11px]">
                  <div className="flex justify-between"><span className="text-slate-400">From:</span><span className="font-mono text-[10px]">{truncAddr(it.fromAddress?.address || '')}</span></div>
                  <div className="flex justify-between"><span className="text-slate-400">To:</span><span className="font-mono text-[10px]">{truncAddr(it.toAddress?.address || '')}</span></div>
                  <div className="flex justify-between"><span className="text-slate-400">Amt:</span><span>${formatNum(it.historicalUSD)}</span></div>
                </div>
              ))}
            </div>
          )}
        </Section>

        {/* Actions */}
        <div className="flex gap-2 mt-4">
          <button className="flex-1 px-3 py-2 rounded-md border border-slate-200 text-slate-500 text-[11px] font-medium hover:border-blue-400 hover:text-blue-500 hover:bg-blue-50/50 transition-all" onClick={copyJson}>
            Copy JSON
          </button>
        </div>
      </div>
    </div>
  )
}

function Section({ title, children }: { title: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="mb-4 pb-4 border-b border-slate-100 last:border-b-0">
      <div className="text-[9px] font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center">{title}</div>
      {children}
    </div>
  )
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between items-start mb-1 text-[12px]">
      <span className="text-slate-400">{label}</span>
      <span className="text-right font-mono text-[11px]">{children}</span>
    </div>
  )
}
