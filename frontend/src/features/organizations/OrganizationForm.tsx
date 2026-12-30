import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { organizations } from '../../api/organizations'
import type { Organization } from '../../api/types'
import { InputField, TextAreaField } from '../../components/fields'
import { FormDialog } from '../../components/FormDialog'
import { changed, requiredText } from '../../lib/forms'

const schema = z.object({
  name: requiredText,
  website: z.string().trim(),
  industry: z.string().trim(),
  notes: z.string().trim(),
})

type Props = { record?: Organization; onClose: () => void }

export function OrganizationForm({ record, onClose }: Props) {
  const save = organizations.useSave(record?.id)
  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      name: record?.name ?? '',
      website: record?.website ?? '',
      industry: record?.industry ?? '',
      notes: record?.notes ?? '',
    },
  })
  const { errors, dirtyFields } = form.formState

  return (
    <FormDialog
      title={record ? 'Edit organization' : 'Add organization'}
      saveLabel={record ? 'Save changes' : 'Add organization'}
      form={form}
      onSave={(values) => save.mutateAsync(changed(values, dirtyFields, !record))}
      onClose={onClose}
    >
      <InputField label="Name" required error={errors.name?.message} {...form.register('name')} />
      <InputField label="Website" error={errors.website?.message} {...form.register('website')} />
      <InputField
        label="Industry"
        error={errors.industry?.message}
        {...form.register('industry')}
      />
      <TextAreaField label="Notes" error={errors.notes?.message} {...form.register('notes')} />
    </FormDialog>
  )
}
