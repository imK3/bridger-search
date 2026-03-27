export const CHAIN_CONFIG: Record<string, { label: string; color: string; bg: string; border: string }> = {
  ethereum: { label: 'ETH', color: '#4f46e5', bg: '#eef2ff', border: '#c7d2fe' },
  eth: { label: 'ETH', color: '#4f46e5', bg: '#eef2ff', border: '#c7d2fe' },
  bsc: { label: 'BSC', color: '#a16207', bg: '#fefce8', border: '#fef08a' },
  arbitrum: { label: 'ARB', color: '#2563eb', bg: '#eff6ff', border: '#bfdbfe' },
  arbitrum_one: { label: 'ARB', color: '#2563eb', bg: '#eff6ff', border: '#bfdbfe' },
  optimism: { label: 'OP', color: '#dc2626', bg: '#fef2f2', border: '#fecaca' },
  base: { label: 'BASE', color: '#1d4ed8', bg: '#eff6ff', border: '#bfdbfe' },
  polygon: { label: 'POLYGON', color: '#7c3aed', bg: '#faf5ff', border: '#ddd6fe' },
  solana: { label: 'SOL', color: '#9333ea', bg: '#faf5ff', border: '#d8b4fe' },
  bitcoin: { label: 'BTC', color: '#ea580c', bg: '#fff7ed', border: '#fed7aa' },
  tron: { label: 'TRON', color: '#dc2626', bg: '#fef2f2', border: '#fecaca' },
  ton: { label: 'TON', color: '#0284c7', bg: '#f0f9ff', border: '#bae6fd' },
}

export const GROUP_LETTERS = ['A', 'B', 'C'] as const
export const GROUP_COLORS = ['#2563eb', '#7c3aed', '#059669'] as const

export function getChainConfig(chain: string) {
  const key = chain.toLowerCase()
  return CHAIN_CONFIG[key] ?? { label: chain.toUpperCase(), color: '#64748b', bg: '#f1f5f9', border: '#e2e8f0' }
}
