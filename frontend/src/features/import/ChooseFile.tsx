import { Download, Upload } from 'lucide-react'
import { useRef } from 'react'
import { templateUrl, type Importable } from '../../api/imports'
import { Button, buttonStyle } from '../../components/Button'
import { ErrorMessage } from '../../components/ErrorMessage'

const NEW = 'Needed for a new one'

/** The template's columns, in order, with what goes in each. */
const COLUMNS: Record<Importable, [name: string, help: string][]> = {
  organizations: [
    ['name', `${NEW}. Finds the organization if it is already here`],
    ['website', ''],
    ['industry', ''],
    ['notes', ''],
  ],
  contacts: [
    ['name', `${NEW}. With the organization, finds a contact when the row has no email`],
    ['email', 'Finds the contact if they are already here'],
    ['phone', ''],
    ['job_title', ''],
    ['organization', 'Its name. It is created if it is not here yet'],
    ['status', 'One of lead, qualified or customer. Blank for a new contact means lead'],
  ],
  deals: [
    ['name', `${NEW}. With the organization, finds the deal if it is already here`],
    ['organization', 'Its name. It is created if it is not here yet'],
    ['contact_email', 'The main contact, who must be here already. Import contacts before deals'],
    ['stage', `${NEW}: new, qualified, proposal, negotiation, won or lost`],
    ['value', `${NEW}. In US dollars, rounded to whole dollars`],
    ['probability', '0 to 100. Blank for a new deal means the usual one for its stage'],
    ['close_date', '2026-03-12, 12 Mar 2026 or 3/12/2026. With slashes, the month comes first'],
  ],
}

type Props = {
  resource: Importable
  noun: string
  checking: boolean
  error: Error | null
  onChoose: (file: File) => void
}

export function ChooseFile({ resource, noun, checking, error, onChoose }: Props) {
  const input = useRef<HTMLInputElement>(null)

  return (
    <>
      <div className="rounded-card bg-page p-5">
        <h3 className="font-semibold">Columns</h3>
        <dl className="mt-3 grid grid-cols-[130px_1fr] gap-x-4 gap-y-2">
          {COLUMNS[resource].map(([name, help]) => (
            <div key={name} className="contents">
              <dt className="figure text-[13px] leading-6">{name}</dt>
              <dd className="leading-6 text-muted">{help || 'Optional'}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-muted">
          If the {noun} is already here, a blank cell keeps what is there now.
        </p>
      </div>
      <div className="mt-4 empty:hidden">
        <ErrorMessage error={error} />
      </div>
      <div className="mt-6 flex justify-end gap-2.5">
        <a href={templateUrl(resource)} download className={buttonStyle('secondary')}>
          <Download size={18} aria-hidden />
          Download template
        </a>
        <Button icon={Upload} disabled={checking} onClick={() => input.current?.click()}>
          {checking ? 'Checking the file' : 'Choose file'}
        </Button>
        <input
          ref={input}
          type="file"
          accept=".csv,text/csv"
          aria-label="CSV file"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0]
            // Cleared, so the same file can be chosen again once it is corrected.
            event.target.value = ''
            if (file) onChoose(file)
          }}
        />
      </div>
    </>
  )
}
