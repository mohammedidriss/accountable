import { ChevronDown, Check } from 'lucide-react'
import { Select } from 'radix-ui'
import { useId, type ComponentProps, type ReactNode } from 'react'

type FieldProps = {
  label: string
  required?: boolean
  hint?: string
  error?: string
  /** Gets what connects the input to its label, hint and error. */
  children: (connect: {
    id: string
    'aria-invalid': boolean
    'aria-describedby'?: string
    'aria-required'?: boolean
  }) => ReactNode
}

export function Field({ label, required, hint, error, children }: FieldProps) {
  const id = useId()
  const note = error ?? hint
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-medium">
        {label}
        {required && <span className="text-muted"> (required)</span>}
      </label>
      {children({
        id,
        'aria-invalid': Boolean(error),
        'aria-describedby': note && `${id}-note`,
        'aria-required': required,
      })}
      {note && (
        <p
          id={`${id}-note`}
          className={`mt-1.5 text-[13px] ${error ? 'font-medium text-raspberry-text' : 'text-muted'}`}
        >
          {note}
        </p>
      )}
    </div>
  )
}

type InputProps = Omit<FieldProps, 'children'> & Omit<ComponentProps<'input'>, 'required'>

export function InputField({ label, required, hint, error, className = '', ...input }: InputProps) {
  return (
    <Field {...{ label, required, hint, error }}>
      {(connect) => (
        <input autoComplete="off" {...input} {...connect} className={`field ${className}`} />
      )}
    </Field>
  )
}

type TextAreaProps = Omit<FieldProps, 'children'> & Omit<ComponentProps<'textarea'>, 'required'>

export function TextAreaField({ label, required, hint, error, ...input }: TextAreaProps) {
  return (
    <Field {...{ label, required, hint, error }}>
      {(connect) => <textarea rows={3} {...input} {...connect} className="field resize-y" />}
    </Field>
  )
}

type SelectProps<Value extends string> = Omit<FieldProps, 'children'> & {
  value: Value
  onChange: (value: Value) => void
  options: { id: Value; name: string }[]
}

export function SelectField<Value extends string>(props: SelectProps<Value>) {
  const { label, required, hint, error, value, onChange, options } = props
  return (
    <Field {...{ label, required, hint, error }}>
      {(connect) => (
        <Select.Root value={value} onValueChange={(next) => onChange(next as Value)}>
          <Select.Trigger
            {...connect}
            className="field flex items-center justify-between gap-2 text-left"
          >
            <Select.Value />
            <Select.Icon>
              <ChevronDown size={18} className="text-muted" aria-hidden />
            </Select.Icon>
          </Select.Trigger>
          <Select.Portal>
            <Select.Content
              position="popper"
              sideOffset={6}
              className="z-20 w-(--radix-select-trigger-width) rounded-card bg-panel p-1.5 shadow-dialog"
            >
              <Select.Viewport>
                {options.map((option) => (
                  <Select.Item
                    key={option.id}
                    value={option.id}
                    className="flex min-h-10 cursor-pointer items-center justify-between rounded-lg px-3 outline-none data-highlighted:bg-page"
                  >
                    <Select.ItemText>{option.name}</Select.ItemText>
                    <Select.ItemIndicator>
                      <Check size={16} aria-hidden />
                    </Select.ItemIndicator>
                  </Select.Item>
                ))}
              </Select.Viewport>
            </Select.Content>
          </Select.Portal>
        </Select.Root>
      )}
    </Field>
  )
}
