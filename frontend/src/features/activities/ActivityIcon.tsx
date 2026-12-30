import { ArrowRight, FileText, Mail, Phone, type LucideIcon } from 'lucide-react'
import type { Activity } from '../../api/types'

const looks: Record<Activity['kind'], { icon: LucideIcon; name: string }> = {
  note: { icon: FileText, name: 'Note' },
  call: { icon: Phone, name: 'Call' },
  email: { icon: Mail, name: 'Email' },
  stage_change: { icon: ArrowRight, name: 'Stage change' },
}

export function ActivityIcon({ kind }: { kind: Activity['kind'] }) {
  const { icon: Icon, name } = looks[kind]
  return (
    <span
      role="img"
      aria-label={name}
      title={name}
      className={`grid size-9 flex-none place-items-center rounded-[10px] ${kind === 'stage_change' ? 'bg-sea-green-pale' : 'bg-page'}`}
    >
      <Icon size={18} strokeWidth={1.8} aria-hidden />
    </span>
  )
}
