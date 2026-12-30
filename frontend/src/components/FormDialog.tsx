import type { ReactNode } from 'react'
import type { FieldValues, Path, UseFormReturn } from 'react-hook-form'
import { ApiError } from '../api/client'
import { Button } from './Button'
import { Dialog } from './Dialog'
import { ErrorMessage } from './ErrorMessage'

type Props<Values extends FieldValues, Output> = {
  title: string
  saveLabel: string
  form: UseFormReturn<Values, unknown, Output>
  /** Saves the values. If it fails, the form stays open and says why. */
  onSave: (values: Output) => Promise<unknown>
  onClose: () => void
  children: ReactNode
}

export function FormDialog<Values extends FieldValues, Output>(props: Props<Values, Output>) {
  const { title, saveLabel, form, onSave, onClose, children } = props
  const { errors, isSubmitting } = form.formState

  const submit = form.handleSubmit(async (values) => {
    try {
      await onSave(values)
      onClose()
    } catch (error) {
      const fields = error instanceof ApiError ? Object.entries(error.fields) : []
      const shown = form.getValues()
      for (const [field, message] of fields) {
        // A message for something this form doesn't show goes at the bottom instead.
        form.setError(field in shown ? (field as Path<Values>) : 'root', { message })
      }
      if (fields.length === 0) form.setError('root', { message: (error as Error).message })
    }
  })

  return (
    <Dialog title={title} onClose={onClose}>
      <form
        noValidate
        className="grid gap-4"
        onSubmit={(event) => {
          // A dialog opened from inside another form must not submit that one too.
          event.stopPropagation()
          void submit(event)
        }}
      >
        {children}
        <ErrorMessage error={errors.root?.message ? new Error(errors.root.message) : null} />
        <div className="mt-2 flex justify-end gap-2.5">
          <Button look="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {saveLabel}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
