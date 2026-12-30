import { NavLink, Outlet } from 'react-router'
import { sections } from '../sections'

export function Layout() {
  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 h-screen w-58 flex-none overflow-y-auto px-4 py-7">
        <div className="px-3.5 pb-7">
          <p className="text-[22px] leading-tight font-bold tracking-[-0.02em]">Accountable</p>
          <p className="font-serif text-lg leading-snug text-muted">Sales, in one place</p>
        </div>
        <nav aria-label="Sections" className="grid gap-1">
          {sections.map(({ path, name, icon: Icon }) => (
            <NavLink
              key={path}
              to={path}
              end={path === '/'}
              className={({ isActive }) =>
                `flex min-h-11 items-center gap-3 rounded-card px-3.5 font-medium ${
                  isActive ? 'bg-sea-green font-semibold' : 'hover:bg-lost-pale'
                }`
              }
            >
              <Icon size={20} strokeWidth={1.8} aria-hidden />
              {name}
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="min-w-0 flex-1 pt-7 pr-8 pb-8 pl-4">
        <Outlet />
      </main>
    </div>
  )
}
