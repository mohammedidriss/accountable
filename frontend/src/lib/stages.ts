export type Stage = 'new' | 'qualified' | 'proposal' | 'negotiation' | 'won' | 'lost'

type StageInfo = {
  id: Stage
  name: string
  probability: number
  open: boolean
  /** The fill for bars and dots, and the fill and text of a badge. */
  bar: string
  badge: string
}

export const STAGES: StageInfo[] = [
  {
    id: 'new',
    name: 'New',
    probability: 10,
    open: true,
    bar: 'bg-sea-green',
    badge: 'bg-sea-green',
  },
  {
    id: 'qualified',
    name: 'Qualified',
    probability: 25,
    open: true,
    bar: 'bg-marigold',
    badge: 'bg-marigold',
  },
  {
    id: 'proposal',
    name: 'Proposal',
    probability: 50,
    open: true,
    bar: 'bg-coral',
    badge: 'bg-coral',
  },
  {
    id: 'negotiation',
    name: 'Negotiation',
    probability: 75,
    open: true,
    bar: 'bg-cerulean',
    badge: 'bg-cerulean-text text-panel',
  },
  {
    id: 'won',
    name: 'Won',
    probability: 100,
    open: false,
    bar: 'bg-midnight',
    badge: 'bg-midnight text-panel',
  },
  { id: 'lost', name: 'Lost', probability: 0, open: false, bar: 'bg-lost', badge: 'bg-lost-pale' },
]

export const OPEN_STAGES = STAGES.filter((stage) => stage.open)

export const stageInfo = (id: Stage) => STAGES.find((stage) => stage.id === id)!

export const isOpen = (id: Stage) => stageInfo(id).open
