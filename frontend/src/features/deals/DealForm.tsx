import { zodResolver } from '@hookform/resolvers/zod'
import { useRef } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { z } from 'zod'
import { contacts } from '../../api/contacts'
import { deals } from '../../api/deals'
import { organizations } from '../../api/organizations'
import type { Deal } from '../../api/types'
import { InputField, SelectField } from '../../components/fields'
import { FormDialog } from '../../components/FormDialog'
import { RecordPicker } from '../../components/RecordPicker'
import { today } from '../../lib/dates'
import { changed, percentage, requiredText, wholeDollars } from '../../lib/forms'
import { isOpen, stageInfo, STAGES, type Stage } from '../../lib/stages'

const schema = z.object({
  name: requiredText,
  organization_id: z.string(),
  contact_id: z.string(),
  stage: z.enum(['new', 'qualified', 'proposal', 'negotiation', 'won', 'lost']),
  value: wholeDollars,
  probability: percentage,
  close_date: z.string(),
})

type Props = {
  record?: Deal
  /** What to start a new deal with, when it is added from a column or a record's page. */
  stage?: Stage
  organizationId?: string
  contactId?: string
  onClose: () => void
}

export function DealForm({ record, stage = 'new', organizationId, contactId, onClose }: Props) {
  const save = deals.useSave(record?.id)
  const organizationList = organizations.useList()
  const contactList = contacts.useList()
  const start = {
    name: record?.name ?? '',
    organization_id: record?.organization_id ?? organizationId ?? '',
    contact_id: record?.contact_id ?? contactId ?? '',
    stage: record?.stage ?? stage,
    value: record ? String(record.value) : '',
    probability: String(record?.probability ?? stageInfo(stage).probability),
    close_date: record?.close_date ?? (isOpen(stage) ? '' : today()),
  }
  const form = useForm({ resolver: zodResolver(schema), defaultValues: start })
  const { errors, dirtyFields } = form.formState
  const dateSetByHand = useRef(false)

  /** Show what the new stage sets by itself, so it can be corrected before saving. */
  function changeStage(next: Stage) {
    const probability =
      next === start.stage ? start.probability : String(stageInfo(next).probability)
    form.setValue('stage', next, { shouldDirty: true })
    form.setValue('probability', probability, { shouldDirty: true, shouldValidate: true })
    if (!dateSetByHand.current) {
      const closing = !isOpen(next) && next !== start.stage
      form.setValue('close_date', closing ? today() : start.close_date, { shouldDirty: true })
    }
  }

  return (
    <FormDialog
      title={record ? 'Edit deal' : 'Add deal'}
      saveLabel={record ? 'Save changes' : 'Add deal'}
      form={form}
      onSave={(values) => {
        // With a new stage, what the form shows is what is saved, changed by hand or not.
        const sent = dirtyFields.stage
          ? { ...dirtyFields, probability: true, close_date: true }
          : dirtyFields
        return save.mutateAsync(changed(values, sent, !record))
      }}
      onClose={onClose}
    >
      <InputField label="Name" required error={errors.name?.message} {...form.register('name')} />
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
        name="contact_id"
        render={({ field }) => (
          <RecordPicker
            label="Main contact"
            noun="contacts"
            value={field.value}
            onChange={field.onChange}
            options={(contactList.data ?? []).map((contact) => ({
              ...contact,
              detail: contact.organization_name,
            }))}
            error={errors.contact_id?.message}
          />
        )}
      />
      <div className="grid grid-cols-2 items-start gap-4">
        <Controller
          control={form.control}
          name="stage"
          render={({ field }) => (
            <SelectField
              label="Stage"
              required
              value={field.value}
              onChange={changeStage}
              options={STAGES}
              error={errors.stage?.message}
            />
          )}
        />
        <InputField
          label="Value in USD"
          required
          inputMode="numeric"
          className="figure"
          error={errors.value?.message}
          {...form.register('value')}
        />
        <InputField
          label="Probability of close, %"
          inputMode="numeric"
          className="figure"
          error={errors.probability?.message}
          {...form.register('probability')}
        />
        <InputField
          label="Close date"
          type="date"
          error={errors.close_date?.message}
          {...form.register('close_date', { onChange: () => (dateSetByHand.current = true) })}
        />
      </div>
    </FormDialog>
  )
}
