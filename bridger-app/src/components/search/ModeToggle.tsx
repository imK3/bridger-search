import { useSearchStore } from '@/stores/searchStore'
import type { SearchMode } from '@/types/search'

export function ModeToggle() {
  const { mode, setMode } = useSearchStore()

  return (
    <div className="flex p-0.5 bg-slate-100 rounded-lg gap-0.5">
      <ModeBtn mode="reverse" current={mode} onClick={setMode} label="← Reverse" />
      <ModeBtn mode="forward" current={mode} onClick={setMode} label="Forward →" />
    </div>
  )
}

function ModeBtn({ mode, current, onClick, label }: {
  mode: SearchMode; current: SearchMode; onClick: (m: SearchMode) => void; label: string
}) {
  const active = mode === current
  const fwd = mode === 'forward' && active
  return (
    <button
      className={`px-4 py-[7px] rounded-md text-[13px] font-semibold transition-all ${
        active
          ? fwd
            ? 'bg-orange-500 text-white shadow-sm shadow-orange-500/25'
            : 'bg-blue-600 text-white shadow-sm shadow-blue-600/25'
          : 'text-slate-400 hover:text-slate-600'
      }`}
      onClick={() => onClick(mode)}
    >
      {label}
    </button>
  )
}
