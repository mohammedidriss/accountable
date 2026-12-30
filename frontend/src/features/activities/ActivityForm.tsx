import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { z } from 'zod'
import { useSaveActivity } from '../../api/activities'
import type { Activity, LoggedKind } from '../../api/types'
import { InputField, SelectField, TextAreaField } from '../../components/fields'
import { FormDialog } from '../../components/FormDialog'
import { fromTimeInput, toTimeInput } from '../../lib/dates'
import { orNull, requiredText } from '../../lib/forms'

export const KINDS: { id: LoggedKind; name: string }[] = [
  { id: 'note', name: 'Note' },
  { id: 'call', name: 'Call' },
  { id: 'email', name: 'Email' },
]

const schema = z.object({
  kind: z.enum(['note', 'call', 'email']),
  description: requiredText,
  occurred_at: z.string().min(1, 'Enter a date and time.'),
  follow_up_date: z.string(),
})

type Props = {
  record?: Activity
  /** The contact or deal a new activity is about. */
  about?: { contact_id: string } | { deal_id: string }
  onClose: () => void
}

export function ActivityForm({ record, about, onClose }: Props) {
  const save = useSaveActivity(record?.id)
  const [openedAt] = useState(() => new Date().toISOString())
  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      kind: (record?.kind ?? 'note') as LoggedKind,
      description: record?.description ?? '',
      occurred_at: toTimeInput(record?.occurred_at ?? openedAt),
      follow_up_date: record?.follow_up_date ?? '',
    },
  })
  const { errors, dirtyFields } = form.formState

  return (
    <FormDialog
      title={record ? 'Edit activity' : 'Log activity'}
      saveLabel={record ? 'Save changes' : 'Log activity'}
      form={form}
      onSave={({ kind, description, occurred_at, follow_up_date }) =>
        save.mutateAsync({
          ...about,
          kind,
          description,
          follow_up_date: orNull(follow_up_date) as string | null,
          // The input only has minutes. Left alone, the exact time is kept.
          ...(dirtyFields.occurred_at && { occurred_at: fromTimeInput(occurred_at) }),
        })
      }
      onClose={onClose}
    >
      <Controller
        control={form.control}
        name="kind"
        render={({ field }) => (
          <SelectField
            label="Type"
            required
            value={field.value}
            onChange={field.onChange}
            options={KINDS}
            error={errors.kind?.message}
          />
        )}
      />
      <TextAreaField
        label="Description"
        required
        error={errors.description?.message}
        {...form.register('description')}
      />
      <div className="grid grid-cols-2 items-start gap-4">
        <InputField
          label="When it happened"
          type="datetime-local"
          error={errors.occurred_at?.message}
          {...form.register('occurred_at')}
        />
        <InputField
          label="Follow-up date"
          type="date"
          error={errors.follow_up_date?.message}
          {...form.register('follow_up_date')}
        />
      </div>
    </FormDialog>
  )
}
