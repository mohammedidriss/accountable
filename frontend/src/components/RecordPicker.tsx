import { Command } from 'cmdk'
import { Check, ChevronDown } from 'lucide-react'
import { Popover } from 'radix-ui'
import { useState } from 'react'
import { Field } from './fields'

type Option = { id: string; name: string; detail?: string | null }

type Props = {
  label: string
  error?: string
  /** The chosen record's id, or '' for none. */
  value: string
  onChange: (id: string) => void
  options: Option[]
  /** What is being picked, such as 'organizations'. */
  noun: string
}

const item =
  'flex min-h-10 cursor-pointer items-center justify-between gap-3 rounded-lg px-3 data-[selected=true]:bg-page'

/** A searchable list of records, with a "None" choice. */
export function RecordPicker({ label, error, value, onChange, options, noun }: Props) {
  const [open, setOpen] = useState(false)
  const chosen = options.find((option) => option.id === value)

  function choose(id: string) {
    onChange(id)
    setOpen(false)
  }

  return (
    <Field label={label} error={error}>
      {(connect) => (
        <Popover.Root open={open} onOpenChange={setOpen} modal>
          <Popover.Trigger
            type="button"
            {...connect}
            className="field flex items-center justify-between gap-2 text-left"
          >
            <span className={chosen ? '' : 'text-muted'}>{chosen?.name ?? 'None'}</span>
            <ChevronDown size={18} className="flex-none text-muted" aria-hidden />
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Content
              align="start"
              sideOffset={6}
              className="z-20 w-(--radix-popover-trigger-width) rounded-card bg-panel p-1.5 shadow-dialog"
            >
              <Command label={`Choose from ${noun}`}>
                <Command.Input placeholder={`Search ${noun}`} className="field mb-1.5" />
                <Command.List className="max-h-60 overflow-y-auto">
                  <Command.Empty className="px-3 py-2.5 text-muted">No {noun} match.</Command.Empty>
                  <Command.Item value="None" onSelect={() => choose('')} className={item}>
                    None
                    {!value && <Check size={16} aria-hidden />}
                  </Command.Item>
                  {options.map((option) => (
                    <Command.Item
                      key={option.id}
                      value={option.id}
                      keywords={[option.name, option.detail ?? '']}
                      onSelect={() => choose(option.id)}
                      className={item}
                    >
                      <span>
                        {option.name}
                        {option.detail && (
                          <span className="block text-[13px] text-muted">{option.detail}</span>
                        )}
                      </span>
                      {value === option.id && <Check size={16} aria-hidden />}
                    </Command.Item>
                  ))}
                </Command.List>
              </Command>
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
      )}
    </Field>
  )
}
