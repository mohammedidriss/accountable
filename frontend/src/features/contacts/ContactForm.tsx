import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { z } from 'zod'
import { contacts } from '../../api/contacts'
import { organizations } from '../../api/organizations'
import type { Contact } from '../../api/types'
import { InputField, SelectField } from '../../components/fields'
import { FormDialog } from '../../components/FormDialog'
import { RecordPicker } from '../../components/RecordPicker'
import { STATUSES } from '../../lib/contacts'
import { changed, optionalEmail, requiredText } from '../../lib/forms'

const schema = z.object({
  name: requiredText,
  email: optionalEmail,
  phone: z.string().trim(),
  job_title: z.string().trim(),
  organization_id: z.string(),
  status: z.enum(['lead', 'qualified', 'customer']),
})

type Props = {
  record?: Contact
  /** For a new contact added from an organization's page. */
  organizationId?: string
  onClose: () => void
}

export function ContactForm({ record, organizationId = '', onClose }: Props) {
  const save = contacts.useSave(record?.id)
  const organizationList = organizations.useList()
  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      name: record?.name ?? '',
      email: record?.email ?? '',
      phone: record?.phone ?? '',
      job_title: record?.job_title ?? '',
      organization_id: record?.organization_id ?? organizationId,
      status: record?.status ?? 'lead',
    },
  })
  const { errors, dirtyFields } = form.formState

  return (
    <FormDialog
      title={record ? 'Edit contact' : 'Add contact'}
      saveLabel={record ? 'Save changes' : 'Add contact'}
      form={form}
      onSave={(values) => save.mutateAsync(changed(values, dirtyFields, !record))}
      onClose={onClose}
    >
      <InputField label="Name" required error={errors.name?.message} {...form.register('name')} />
      <div className="grid grid-cols-2 items-start gap-4">
        <InputField
          label="Email"
          type="email"
          error={errors.email?.message}
          {...form.register('email')}
        />
        <InputField
          label="Phone"
          type="tel"
          error={errors.phone?.message}
          {...form.register('phone')}
        />
      </div>
      <InputField
        label="Job title"
        error={errors.job_title?.message}
        {...form.register('job_title')}
      />
      <Controller
        control={form.control}
        name="organization_id"
        render={({ field }) => (
          <RecordPicker
            label="Organization"
            noun="organizations"
            value={field.value}
            onChange={field.onChange}
            options={organizationList.data ?? []}
            error={errors.organization_id?.message}
          />
        )}
      />
      <Controller
        control={form.control}
        name="status"
        render={({ field }) => (
          <SelectField
            label="Status"
            value={field.value}
            onChange={field.onChange}
            options={STATUSES}
            error={errors.status?.message}
          />
        )}
      />
    </FormDialog>
  )
}
