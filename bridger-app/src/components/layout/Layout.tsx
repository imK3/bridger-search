import { Outlet } from 'react-router-dom'
import { Sidebar } from './Sidebar'

export function Layout() {
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="ml-[232px] flex-1 min-h-screen flex flex-col bg-slate-50/50">
        <Outlet />
      </main>
    </div>
  )
}
