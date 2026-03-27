import { useSearchStore } from '@/stores/searchStore'
import { ModeToggle } from './ModeToggle'
import { useState } from 'react'
import type { SharedParams } from '@/types/search'

/**
 * A number input that uses string state internally so you can freely
 * type "0.2" or clear the field without it snapping back to 0.
 * Commits the number to the store on blur.
 */
function NumInput({
  value,
  onCommit,
  className,
  step,
}: {
  value: number
  onCommit: (v: number) => void
  className?: string
  step?: string
}) {
  const [text, setText] = useState(String(value))
  const [focused, setFocused] = useState(false)

  // Sync from store when not focused
  const display = focused ? text : String(value)

  return (
    <input
      type="text"
      inputMode="decimal"
      className={className}
      value={display}
      step={step}
      onChange={(e) => setText(e.target.value)}
      onFocus={() => { setFocused(true); setText(String(value)) }}
      onBlur={() => {
        setFocused(false)
        const n = parseFloat(text)
        if (!isNaN(n)) onCommit(n)
        else setText(String(value))
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          (e.target as HTMLInputElement).blur()
        }
      }}
    />
  )
}

const inputClass = "w-14 h-8 bg-white border border-slate-200 rounded-lg px-2 text-[13px] text-slate-800 text-center font-medium hover:border-slate-300"

export function ParamsBar() {
  const { sharedParams, setSharedParam } = useSearchStore()

  return (
    <div className="flex items-center gap-5 flex-wrap">
      <div className="flex items-center gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Mode</span>
        <ModeToggle />
      </div>
      <div className="h-5 w-px bg-slate-200" />
      <div className="flex items-center gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Fee</span>
        <NumInput value={sharedParams.feeMin} onCommit={(v) => setSharedParam('feeMin', v)} className={inputClass} step="0.1" />
        <span className="text-slate-300 text-sm">~</span>
        <NumInput value={sharedParams.feeMax} onCommit={(v) => setSharedParam('feeMax', v)} className={inputClass} step="0.1" />
        <span className="text-slate-400 text-[13px] font-medium">%</span>
      </div>
      <div className="h-5 w-px bg-slate-200" />
      <div className="flex items-center gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Window</span>
        <NumInput value={sharedParams.windowMin} onCommit={(v) => setSharedParam('windowMin', v)} className={inputClass} />
        <span className="text-slate-400 text-[13px] font-medium">min</span>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Pages</span>
        <NumInput value={sharedParams.maxPages} onCommit={(v) => setSharedParam('maxPages', v)} className={inputClass} />
      </div>
      <div className="h-5 w-px bg-slate-200" />
      <label className="flex items-center gap-2 text-[13px] text-slate-600 cursor-pointer select-none hover:text-slate-800">
        <input type="checkbox" className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500/20" checked={sharedParams.excludeRound} onChange={(e) => setSharedParam('excludeRound', e.target.checked)} />
        Exclude round amounts
      </label>
    </div>
  )
}
