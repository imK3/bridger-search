import { useResultStore } from '@/stores/resultStore'
import { toast } from '@/utils/toast'
import { useState, useCallback } from 'react'

export function BatchBar({ groupIdx }: { groupIdx: number }) {
  const allTransfers = useResultStore((s) => s.allTransfers)
  const removeTransfersByIds = useResultStore((s) => s.removeTransfersByIds)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())

  const groupTransfers = allTransfers.filter((t) => t._group === groupIdx)

  const toggleSelect = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }, [])

  const selectAll = useCallback(() => {
    setSelectedIds(new Set(groupTransfers.map((t) => t.id)))
  }, [groupTransfers])

  const clearSelection = useCallback(() => setSelectedIds(new Set()), [])

  function copyAddresses(mode: 'from' | 'to' | 'both') {
    const addrs = new Set<string>()
    for (const id of selectedIds) {
      const t = allTransfers.find((x) => x.id === id)
      if (!t) continue
      if (mode === 'from' || mode === 'both') {
        if (t.fromAddress?.address) addrs.add(t.fromAddress.address)
      }
      if (mode === 'to' || mode === 'both') {
        if (t.toAddress?.address) addrs.add(t.toAddress.address)
      }
    }
    navigator.clipboard.writeText([...addrs].join('\n'))
    toast(`Copied ${addrs.size} addresses`)
  }

  function batchDelete() {
    removeTransfersByIds(selectedIds)
    setSelectedIds(new Set())
  }

  if (!groupTransfers.length) return null

  return (
    <div className="px-3 py-1.5 bg-white border-b border-slate-200 flex items-center gap-2 text-[11px] text-slate-500 flex-shrink-0">
      <input
        type="checkbox"
        className="accent-blue-500"
        checked={selectedIds.size > 0 && selectedIds.size === groupTransfers.length}
        onChange={(e) => e.target.checked ? selectAll() : clearSelection()}
      />
      <span className="min-w-[60px]">
        {selectedIds.size > 0 ? `${selectedIds.size} selected` : 'Select'}
      </span>
      {selectedIds.size > 0 && (
        <div className="flex gap-1">
          <button className="px-2 py-0.5 rounded border border-slate-200 text-[10px] hover:border-blue-400 hover:text-blue-500 transition-all" onClick={() => copyAddresses('from')}>Copy From</button>
          <button className="px-2 py-0.5 rounded border border-slate-200 text-[10px] hover:border-blue-400 hover:text-blue-500 transition-all" onClick={() => copyAddresses('to')}>Copy To</button>
          <button className="px-2 py-0.5 rounded border border-slate-200 text-[10px] hover:border-blue-400 hover:text-blue-500 transition-all" onClick={() => copyAddresses('both')}>Copy All</button>
          <button className="px-2 py-0.5 rounded border border-red-200 text-[10px] text-red-500 hover:bg-red-50 transition-all" onClick={batchDelete}>Delete</button>
        </div>
      )}
    </div>
  )
}
