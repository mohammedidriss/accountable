export type Status = 'lead' | 'qualified' | 'customer'

export const STATUSES: { id: Status; name: string; badge: string }[] = [
  { id: 'lead', name: 'Lead', badge: 'bg-lost-pale' },
  { id: 'qualified', name: 'Qualified', badge: 'bg-marigold-pale' },
  { id: 'customer', name: 'Customer', badge: 'bg-sea-green-pale' },
]

export const statusInfo = (id: Status) => STATUSES.find((status) => status.id === id)!
