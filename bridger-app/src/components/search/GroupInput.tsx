import { useSearchStore } from '@/stores/searchStore'
import { parseTransactionHash } from '@/services/hashParser'
import { GROUP_COLORS } from '@/constants/chains'
import { X, ChevronDown, ChevronUp } from 'lucide-react'
import { useState } from 'react'

const GROUP_LETTERS = ['A', 'B', 'C']

export function GroupInput({ index }: { index: number }) {
  const { groups, updateGroup, removeGroup, mode, sharedParams } = useSearchStore()
  const group = groups[index]
  const canRemove = groups.length > 1
  const letter = GROUP_LETTERS[index]
  const color = GROUP_COLORS[index]
  const [parsing, setParsing] = useState(false)
  const [showHash, setShowHash] = useState(false)
  const [timezone, setTimezone] = useState<'local' | 'utc'>('local')

  const feeMin = Math.min(sharedParams.feeMin, sharedParams.feeMax) / 100
  const feeMax = Math.max(sharedParams.feeMin, sharedParams.feeMax) / 100
  const amt = parseFloat(group.amount)

  let tolText = ''
  if (amt && !isNaN(amt)) {
    if (mode === 'forward') {
      tolText = `$${Math.floor(amt * (1 - feeMax)).toLocaleString()} ~ $${Math.floor(amt * (1 - feeMin)).toLocaleString()}`
    } else {
      tolText = `$${Math.ceil(amt * (1 + feeMin)).toLocaleString()} ~ $${Math.ceil(amt * (1 + feeMax)).toLocaleString()}`
    }
  }

  async function handleParse() {
    if (!group.hash.trim() || parsing) return
    setParsing(true)
    try {
      const result = await parseTransactionHash(group.hash.trim())
      const ts = result.timestamp
      const d = new Date(ts)
      const timeStr = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 19)
      updateGroup(index, {
        time: timeStr,
        timestamp: String(ts),
        amount: String(result.amount),
        parsedChain: result.chain,
      })
    } catch (e) {
      console.error('Parse failed:', e)
    } finally {
      setParsing(false)
    }
  }

  function handleTimestampChange(val: string) {
    updateGroup(index, { timestamp: val })
    let ts = parseInt(val)
    if (isNaN(ts)) return
    if (ts > 1e9 && ts < 1e10) ts *= 1000
    if (ts > 1e12) {
      const d = new Date(ts)
      const timeStr = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 19)
      updateGroup(index, { time: timeStr, timestamp: val })
    }
  }

  function handleTimeChange(val: string) {
    updateGroup(index, { time: val })
    if (timezone === 'utc') {
      const ts = new Date(val + 'Z').getTime()
      if (!isNaN(ts)) updateGroup(index, { timestamp: String(ts) })
    } else {
      const ts = new Date(val).getTime()
      if (!isNaN(ts)) updateGroup(index, { timestamp: String(ts) })
    }
  }

  function handleHashPaste() {
    setTimeout(() => {
      const v = group.hash.trim()
      if (/^0x[0-9a-fA-F]{40,}$/.test(v) || /^[0-9a-fA-F]{64}$/.test(v)) handleParse()
    }, 0)
  }

  return (
    <div
      className="bg-white border border-slate-200/80 rounded-xl relative shadow-[0_1px_3px_rgba(0,0,0,0.04)] hover:shadow-[0_2px_8px_rgba(0,0,0,0.06)]"
      style={{ borderLeftWidth: '3px', borderLeftColor: color }}
    >
      {/* Main row: letter + time + timestamp + amount — all inline */}
      <div className="flex items-center gap-3 px-4 py-3">
        <div className="w-7 h-7 rounded-lg flex items-center justify-center text-white text-[13px] font-extrabold flex-shrink-0" style={{ backgroundColor: color }}>
          {letter}
        </div>

        {/* Time zone selector */}
        <select
          className="text-[11px] h-7 border border-slate-200 rounded-md px-2 text-slate-500 bg-white cursor-pointer hover:border-slate-300 flex-shrink-0"
          value={timezone}
          onChange={(e) => setTimezone(e.target.value as 'local' | 'utc')}
        >
          <option value="local">Local</option>
          <option value="utc">UTC</option>
        </select>

        {/* Time input */}
        <input
          type="datetime-local"
          step="1"
          className="h-9 bg-white border border-slate-200 rounded-lg px-3 text-[13px] text-slate-800 hover:border-slate-300 w-[200px] flex-shrink-0"
          value={group.time}
          onChange={(e) => handleTimeChange(e.target.value)}
        />

        {/* Timestamp input */}
        <input
          className="h-9 bg-white border border-slate-200 rounded-lg px-3 text-[13px] font-mono text-slate-800 placeholder:text-slate-300 hover:border-slate-300 w-[160px] flex-shrink-0"
          placeholder="timestamp (ms)"
          value={group.timestamp}
          onChange={(e) => handleTimestampChange(e.target.value)}
        />

        {/* Divider */}
        <div className="h-6 w-px bg-slate-200 flex-shrink-0" />

        {/* Amount */}
        <div className="flex items-center gap-2 flex-shrink-0">
          <span className="text-[11px] font-semibold text-slate-400 uppercase">USD</span>
          <input
            type="number"
            step="any"
            className="h-9 bg-white border border-slate-200 rounded-lg px-3 text-[13px] text-slate-800 placeholder:text-slate-300 hover:border-slate-300 w-[120px]"
            placeholder="Amount"
            value={group.amount}
            onChange={(e) => updateGroup(index, { amount: e.target.value })}
          />
          {tolText && <span className="text-[11px] text-blue-500 font-mono font-medium whitespace-nowrap">{tolText}</span>}
        </div>

        {/* Parsed chain badge */}
        {group.parsedChain && (
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-blue-50 text-blue-600 border border-blue-100 flex-shrink-0">{group.parsedChain.toUpperCase()}</span>
        )}

        {/* Hash toggle */}
        <button
          className="text-[11px] text-slate-400 hover:text-blue-500 flex items-center gap-1 px-2 py-1 rounded-md hover:bg-slate-50 flex-shrink-0 ml-auto"
          onClick={() => setShowHash(!showHash)}
        >
          {showHash ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          Hash
        </button>

        {/* Remove */}
        {canRemove && (
          <button
            className="w-7 h-7 rounded-md flex items-center justify-center text-slate-300 hover:text-red-500 hover:bg-red-50 flex-shrink-0"
            onClick={() => removeGroup(index)}
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Hash input (collapsible) */}
      {showHash && (
        <div className="flex gap-2 px-4 pb-3 pt-0">
          <input
            className="flex-1 h-9 bg-slate-50 border border-slate-200 rounded-lg px-3 font-mono text-[12px] text-slate-900 placeholder:text-slate-300 hover:border-slate-300"
            placeholder="Paste tx hash to auto-fill time & amount..."
            value={group.hash}
            onChange={(e) => updateGroup(index, { hash: e.target.value })}
            onPaste={handleHashPaste}
          />
          <button
            className="h-9 px-4 rounded-lg border border-slate-200 bg-white text-slate-600 text-[13px] font-semibold hover:bg-slate-50 hover:border-slate-300 active:scale-[0.98] disabled:opacity-40"
            onClick={handleParse}
            disabled={parsing}
          >
            {parsing ? '...' : 'Parse'}
          </button>
        </div>
      )}
    </div>
  )
}
