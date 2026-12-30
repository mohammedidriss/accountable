import { Building2, LayoutDashboard, SquareKanban, Tag, User, type LucideIcon } from 'lucide-react'

export type Section = { path: string; name: string; icon: LucideIcon }

export const sections: Section[] = [
  { path: '/', name: 'Dashboard', icon: LayoutDashboard },
  { path: '/organizations', name: 'Organizations', icon: Building2 },
  { path: '/contacts', name: 'Contacts', icon: User },
  { path: '/deals', name: 'Deals', icon: Tag },
  { path: '/pipeline', name: 'Pipeline', icon: SquareKanban },
]
