import { useResultStore } from '@/stores/resultStore'
import { useFilterStore } from '@/stores/filterStore'

export function ChainExcludeBar() {
  const allTransfers = useResultStore((s) => s.allTransfers)
  const { excludedChains, toggleExcludeChain } = useFilterStore()

  const chainCounts = new Map<string, number>()
  allTransfers.forEach((t) => {
    if (t.chain) chainCounts.set(t.chain, (chainCounts.get(t.chain) || 0) + 1)
  })

  if (!chainCounts.size) return null

  const sorted = [...chainCounts.entries()].sort((a, b) => b[1] - a[1])

  return (
    <div className="bg-white border-b border-slate-200 px-7 py-2 flex items-center gap-2 flex-wrap flex-shrink-0">
      <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Chains</span>
      {sorted.map(([chain, count]) => {
        const excluded = excludedChains.has(chain)
        return (
          <button
            key={chain}
            className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold border transition-all cursor-pointer flex items-center gap-1 ${
              excluded
                ? 'bg-red-50 border-red-200 text-red-500 line-through'
                : 'border-slate-200 text-slate-500 hover:border-blue-400 hover:text-blue-500'
            }`}
            onClick={() => toggleExcludeChain(chain)}
          >
            {chain.toUpperCase()}
            <span className="opacity-50 text-[9px]">{excluded ? '↺' : count}</span>
          </button>
        )
      })}
    </div>
  )
}
