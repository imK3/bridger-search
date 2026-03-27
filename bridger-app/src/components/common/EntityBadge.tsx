import { getEntityType, getEntityId, getDisplayName } from '@/services/scorer'
import type { AddressInfo } from '@/types/transfer'

const TYPE_STYLES: Record<string, string> = {
  mixer: 'bg-red-50 text-red-600 border-red-200',
  exchange: 'bg-purple-50 text-purple-600 border-purple-200',
  dex: 'bg-cyan-50 text-cyan-600 border-cyan-200',
  bridge: 'bg-amber-50 text-amber-600 border-amber-200',
  unknown: 'bg-red-50 text-red-500 border-red-200',
  other: 'bg-slate-50 text-slate-500 border-slate-200',
}

export function EntityBadge({ address }: { address: AddressInfo | null | undefined }) {
  const name = getDisplayName(address)
  const eid = getEntityId(address)
  const type = getEntityType(eid)
  const style = TYPE_STYLES[type] || TYPE_STYLES.other

  return (
    <span className={`px-2 py-0.5 rounded text-[11px] font-semibold border whitespace-nowrap ${style}`}>
      {name}
    </span>
  )
}
