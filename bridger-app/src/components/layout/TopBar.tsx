import { useLocation } from 'react-router-dom'

const pageTitles: Record<string, { parent: string; title: string }> = {
  '/': { parent: 'Analysis', title: 'Bridge Search' },
  '/history': { parent: 'Data', title: 'Search History' },
  '/settings': { parent: 'System', title: 'Settings' },
}

export function TopBar({ children }: { children?: React.ReactNode }) {
  const location = useLocation()
  const page = pageTitles[location.pathname] ?? { parent: '', title: '' }

  return (
    <div className="bg-white border-b border-slate-200/80 px-7 h-14 flex items-center justify-between flex-shrink-0">
      <div className="flex items-center gap-2 text-sm">
        <span className="text-slate-400 font-medium">{page.parent}</span>
        <span className="text-slate-300">/</span>
        <span className="text-slate-800 font-semibold">{page.title}</span>
      </div>
      <div className="flex items-center gap-2">
        {children}
      </div>
    </div>
  )
}
