import { useSearchStore } from '@/stores/searchStore'
import { ResultColumn } from './ResultColumn'

export function ResultColumns({
  onSelectTransfer,
  selectedId,
}: {
  onSelectTransfer: (id: string) => void
  selectedId: string | null
}) {
  const groups = useSearchStore((s) => s.groups)

  return (
    <div className="flex flex-1 overflow-hidden">
      {groups.map((_, i) => (
        <ResultColumn
          key={i}
          groupIdx={i}
          onSelectTransfer={onSelectTransfer}
          selectedId={selectedId}
        />
      ))}
    </div>
  )
}
