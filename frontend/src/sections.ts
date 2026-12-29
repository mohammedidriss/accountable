import { Building2, LayoutDashboard, SquareKanban, Tag, User, type LucideIcon } from 'lucide-react'

export type Section = { path: string; name: string; icon: LucideIcon; purpose: string }

export const sections: Section[] = [
  {
    path: '/',
    name: 'Dashboard',
    icon: LayoutDashboard,
    purpose: 'Your follow-ups, sales figures and charts will appear here.',
  },
  {
    path: '/organizations',
    name: 'Organizations',
    icon: Building2,
    purpose: 'The companies you sell to will appear here.',
  },
  {
    path: '/contacts',
    name: 'Contacts',
    icon: User,
    purpose: 'The people you deal with, from new leads to customers, will appear here.',
  },
  {
    path: '/deals',
    name: 'Deals',
    icon: Tag,
    purpose: 'Your sales, with their value, stage and close date, will appear here.',
  },
  {
    path: '/pipeline',
    name: 'Pipeline',
    icon: SquareKanban,
    purpose: 'Your deals will appear here as cards, in a column for each stage.',
  },
]
