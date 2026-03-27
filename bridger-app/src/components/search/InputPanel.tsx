import { useSearchStore } from '@/stores/searchStore'
import { useResultStore } from '@/stores/resultStore'
import { GroupInput } from './GroupInput'
import { ParamsBar } from './ParamsBar'
import { Plus, ChevronDown, ChevronUp } from 'lucide-react'
import { useState } from 'react'

export function InputPanel() {
  const { groups, addGroup } = useSearchStore()
  const hasResults = useResultStore((s) => s.allTransfers.length > 0)
  const [collapsed, setCollapsed] = useState(false)

  // Auto-collapse after search results come in
  const isCollapsed = collapsed && hasResults

  return (
    <div className="bg-white border-b border-slate-200/80 flex-shrink-0">
      {/* Header row — always visible */}
      <div className="flex items-center justify-between px-7 py-3">
        <div className="flex items-center gap-3">
          <h2 className="text-[15px] font-bold text-slate-800 tracking-tight">Search Groups</h2>
          {hasResults && (
            <button
              className="text-[11px] text-slate-400 hover:text-blue-500 flex items-center gap-1 px-2 py-1 rounded-md hover:bg-slate-50"
              onClick={() => setCollapsed(!collapsed)}
            >
              {isCollapsed ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
              {isCollapsed ? 'Expand' : 'Collapse'}
            </button>
          )}
        </div>
        <ParamsBar />
      </div>

      {/* Groups — collapsible */}
      {!isCollapsed && (
        <div className="px-7 pb-4 flex flex-col gap-2">
          {groups.map((_, i) => (
            <GroupInput key={i} index={i} />
          ))}
          {groups.length < 3 && (
            <button
              className="h-10 border-2 border-dashed border-slate-200 rounded-xl flex items-center justify-center gap-2 text-slate-400 hover:border-blue-400 hover:text-blue-500 hover:bg-blue-50/30 cursor-pointer active:scale-[0.99]"
              onClick={addGroup}
            >
              <Plus className="w-4 h-4" />
              <span className="text-[13px] font-medium">Add Group</span>
            </button>
          )}
        </div>
      )}
    </div>
  )
}
