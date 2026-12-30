import type { Resource } from '../api/resource'
import type { DeleteImpact } from '../api/types'
import { count } from '../lib/text'
import { ConfirmDialog } from './ConfirmDialog'

/** What will happen to everything linked to the record. */
export function deleteConsequences(name: Resource['name'], impact: DeleteImpact): string[] {
  const { contacts, deals, activities, open_follow_ups } = impact
  if (name === 'organizations') {
    const linked = [contacts && count(contacts, 'contact'), deals && count(deals, 'deal')]
    const list = linked.filter(Boolean).join(' and ')
    return [
      list
        ? `Its ${list} will stay, but will no longer have an organization.`
        : 'It has no contacts or deals.',
    ]
  }

  const entries = count(activities, 'timeline entry', 'timeline entries')
  const followUps = open_follow_ups
    ? `, including ${count(open_follow_ups, 'open follow-up')},`
    : ''
  const lines = [
    activities ? `${entries}${followUps} will be deleted too.` : 'It has no timeline entries.',
  ]
  if (name === 'contacts') {
    if (!activities) lines[0] = 'They have no timeline entries of their own.'
    lines.push(
      deals
        ? `${count(deals, 'deal')} will stay, with no main contact.`
        : 'They are not the main contact for any deal.',
    )
  }
  return lines
}

type Props = {
  resource: Pick<Resource, 'name' | 'useDelete' | 'useDeleteImpact'>
  record: { id: string; name: string }
  onClose: () => void
  onDeleted?: () => void
}

export function ConfirmDelete({ resource, record, onClose, onDeleted }: Props) {
  const impact = resource.useDeleteImpact(record.id)
  const remove = resource.useDelete(record.id)

  return (
    <ConfirmDialog
      title={`Delete ${record.name}?`}
      error={remove.error ?? impact.error}
      busy={!impact.data || remove.isPending}
      onClose={onClose}
      onConfirm={() =>
        remove.mutate(undefined, {
          onSuccess: () => {
            onClose()
            onDeleted?.()
          },
        })
      }
    >
      {impact.data &&
        deleteConsequences(resource.name, impact.data).map((line) => <p key={line}>{line}</p>)}
      <p className="text-muted">This can't be undone.</p>
    </ConfirmDialog>
  )
}
