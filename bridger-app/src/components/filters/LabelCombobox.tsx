import { useState } from 'react'
import * as PopoverPrimitive from '@radix-ui/react-popover'
import { Command } from 'cmdk'
import { Check, ChevronDown } from 'lucide-react'

interface LabelOption {
  name: string
  count: number
}

export function LabelCombobox({
  label,
  options,
  selected,
  onChange,
}: {
  label: string
  options: LabelOption[]
  selected: string[]
  onChange: (selected: string[]) => void
}) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')

  const filtered = search
    ? options.filter((o) => o.name.toLowerCase().includes(search.toLowerCase()))
    : options

  function toggle(name: string) {
    if (selected.includes(name)) {
      onChange(selected.filter((s) => s !== name))
    } else {
      onChange([...selected, name])
    }
  }

  return (
    <PopoverPrimitive.Root open={open} onOpenChange={setOpen}>
      <PopoverPrimitive.Trigger asChild>
        <button className="flex items-center gap-1 px-2 py-0.5 rounded-md border border-slate-200 bg-white text-[9px] font-medium text-slate-500 hover:border-blue-400 hover:text-blue-500 transition-all cursor-pointer min-w-[48px]">
          {label}
          {selected.length > 0 && (
            <span className="bg-blue-500 text-white rounded-full px-1 text-[8px] font-bold leading-[14px]">
              {selected.length}
            </span>
          )}
          <ChevronDown className="w-2.5 h-2.5 ml-0.5 opacity-50" />
        </button>
      </PopoverPrimitive.Trigger>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          className="z-50 w-[220px] bg-white rounded-lg border border-slate-200 shadow-lg overflow-hidden"
          sideOffset={4}
          align="start"
        >
          <Command className="flex flex-col">
            <div className="flex items-center border-b border-slate-100 px-2">
              <Command.Input
                value={search}
                onValueChange={setSearch}
                placeholder="Search labels..."
                className="flex-1 py-2 text-[11px] text-slate-900 outline-none bg-transparent placeholder:text-slate-400"
              />
            </div>
            <Command.List className="max-h-[200px] overflow-y-auto p-1">
              <Command.Empty className="text-[11px] text-slate-400 text-center py-4">
                No labels found
              </Command.Empty>
              {filtered.map((opt) => {
                const isSelected = selected.includes(opt.name)
                return (
                  <Command.Item
                    key={opt.name}
                    value={opt.name}
                    onSelect={() => toggle(opt.name)}
                    className="flex items-center gap-2 px-2 py-1.5 rounded-md text-[11px] cursor-pointer hover:bg-slate-50 transition-colors"
                  >
                    <div className={`w-3.5 h-3.5 rounded border flex items-center justify-center flex-shrink-0 ${
                      isSelected ? 'bg-blue-500 border-blue-500' : 'border-slate-300'
                    }`}>
                      {isSelected && <Check className="w-2.5 h-2.5 text-white" />}
                    </div>
                    <span className="flex-1 truncate text-slate-700">{opt.name}</span>
                    <span className="text-[9px] text-slate-400 font-mono">{opt.count}</span>
                  </Command.Item>
                )
              })}
            </Command.List>
            {selected.length > 0 && (
              <div className="border-t border-slate-100 px-2 py-1.5">
                <button
                  className="text-[10px] text-blue-500 hover:text-blue-600 font-medium"
                  onClick={() => onChange([])}
                >
                  Clear all
                </button>
              </div>
            )}
          </Command>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  )
}
