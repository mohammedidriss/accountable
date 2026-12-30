import type { LucideIcon } from 'lucide-react'
import type { ComponentProps } from 'react'

const looks = {
  primary: 'bg-sea-green hover:shadow-lift',
  secondary: 'bg-panel shadow-soft hover:shadow-lift',
  danger: 'bg-raspberry-text text-panel hover:shadow-lift',
}

export const buttonStyle = (look: keyof typeof looks = 'primary') =>
  `inline-flex min-h-11 items-center justify-center gap-2 rounded-card px-4.5 font-semibold whitespace-nowrap active:translate-y-px disabled:pointer-events-none disabled:opacity-50 ${looks[look]}`

type Props = ComponentProps<'button'> & { look?: keyof typeof looks; icon?: LucideIcon }

export function Button({ look, icon: Icon, className = '', children, ...props }: Props) {
  return (
    <button type="button" {...props} className={`${buttonStyle(look)} ${className}`}>
      {Icon && <Icon size={18} strokeWidth={2} aria-hidden />}
      {children}
    </button>
  )
}

type IconButtonProps = ComponentProps<'button'> & { icon: LucideIcon; label: string }

export function IconButton({ icon: Icon, label, className = '', ...props }: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      {...props}
      className={`grid size-9 flex-none place-items-center rounded-[10px] text-muted hover:bg-lost-pale hover:text-midnight ${className}`}
    >
      <Icon size={18} strokeWidth={1.8} aria-hidden />
    </button>
  )
}
