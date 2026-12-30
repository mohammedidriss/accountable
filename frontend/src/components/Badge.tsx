import type { ReactNode } from 'react'
import { statusInfo, type Status } from '../lib/contacts'
import { stageInfo, type Stage } from '../lib/stages'

export function Badge({ look, children }: { look: string; children: ReactNode }) {
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-[3px] text-[13px] leading-[18px] font-semibold whitespace-nowrap ${look}`}
    >
      {children}
    </span>
  )
}

export const StageBadge = ({ stage }: { stage: Stage }) => (
  <Badge look={stageInfo(stage).badge}>{stageInfo(stage).name}</Badge>
)

export const StatusBadge = ({ status }: { status: Status }) => (
  <Badge look={statusInfo(status).badge}>{statusInfo(status).name}</Badge>
)

export const LateBadge = () => <Badge look="bg-raspberry-text text-panel">Late</Badge>
