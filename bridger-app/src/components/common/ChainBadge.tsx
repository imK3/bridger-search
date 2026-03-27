import { getChainConfig } from '@/constants/chains'

export function ChainBadge({ chain }: { chain: string }) {
  const cfg = getChainConfig(chain)
  return (
    <span
      className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider"
      style={{ backgroundColor: cfg.bg, color: cfg.color, border: `1px solid ${cfg.border}` }}
    >
      {cfg.label}
    </span>
  )
}
