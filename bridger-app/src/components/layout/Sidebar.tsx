import { NavLink } from 'react-router-dom'
import { Search, Clock, Settings } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useConfigStore } from '@/stores/configStore'
import { useEffect } from 'react'

interface NavItem {
  to: string
  icon: LucideIcon
  label: string
  badge?: string
  disabled?: boolean
}

interface NavSection {
  title: string
  items: NavItem[]
}

const navSections: NavSection[] = [
  {
    title: 'Analysis',
    items: [
      { to: '/', icon: Search, label: 'Bridge Search' },
    ],
  },
  {
    title: 'Data',
    items: [
      { to: '/history', icon: Clock, label: 'Search History' },
    ],
  },
  {
    title: 'System',
    items: [
      { to: '/settings', icon: Settings, label: 'Settings' },
    ],
  },
]

export function Sidebar() {
  const { connected, checkAuth } = useConfigStore()

  useEffect(() => { checkAuth() }, [checkAuth])

  return (
    <aside className="w-[232px] bg-sidebar flex flex-col h-screen fixed left-0 top-0 z-50">
      {/* Logo */}
      <div className="px-5 pt-6 pb-5 border-b border-white/[0.06]">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-gradient-to-br from-blue-400 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/25">
            <Search className="w-[18px] h-[18px] text-white" strokeWidth={2.5} />
          </div>
          <div>
            <div className="text-[15px] font-bold text-white tracking-tight leading-tight">Bridger</div>
            <div className="text-[10px] text-white/30 font-medium tracking-wide">On-chain Toolkit</div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto pt-4 px-3">
        {navSections.map((section) => (
          <div key={section.title} className="mb-5">
            <div className="text-[10px] font-semibold uppercase tracking-[0.1em] text-white/20 px-3 mb-2">
              {section.title}
            </div>
            <div className="flex flex-col gap-0.5">
              {section.items.map((item) => {
                const Icon = item.icon
                if (item.disabled) {
                  return (
                    <div key={item.label} className="flex items-center gap-3 px-3 py-[9px] rounded-lg text-[13px] font-medium text-white/20 cursor-not-allowed select-none">
                      <Icon className="w-[17px] h-[17px]" strokeWidth={1.8} />
                      <span>{item.label}</span>
                      {item.badge && (
                        <span className="ml-auto text-[9px] font-bold bg-white/[0.06] text-white/30 px-2 py-0.5 rounded-full">
                          {item.badge}
                        </span>
                      )}
                    </div>
                  )
                }
                return (
                  <NavLink
                    key={item.label}
                    to={item.to}
                    end={item.to === '/'}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-[9px] rounded-lg text-[13px] font-medium ${
                        isActive
                          ? 'bg-white/[0.08] text-white shadow-sm'
                          : 'text-white/50 hover:bg-white/[0.04] hover:text-white/80'
                      }`
                    }
                  >
                    <Icon className="w-[17px] h-[17px]" strokeWidth={1.8} />
                    <span>{item.label}</span>
                  </NavLink>
                )
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Connection Status */}
      <div className="px-4 py-4 border-t border-white/[0.06]">
        <div className="flex items-center gap-2.5 px-3 py-2.5 bg-white/[0.03] rounded-lg">
          <div className="relative">
            <div className={`w-2 h-2 rounded-full ${connected ? 'bg-emerald-400' : 'bg-red-400'}`} />
            {connected && <div className="absolute inset-0 w-2 h-2 rounded-full bg-emerald-400 animate-ping opacity-30" />}
          </div>
          <div className="text-[11px] text-white/40 font-medium">
            {connected ? 'Arkham Connected' : 'Not Connected'}
          </div>
        </div>
      </div>
    </aside>
  )
}
