import { Plus } from 'lucide-react'
import { useState } from 'react'
import { useParams } from 'react-router'
import { organizations } from '../../api/organizations'
import { Button } from '../../components/Button'
import { LinkedContacts, LinkedDeals } from '../../components/LinkedTables'
import { Money } from '../../components/Money'
import { RecordPage } from '../../components/RecordPage'
import { Timeline } from '../activities/Timeline'
import { ContactForm } from '../contacts/ContactForm'
import { DealForm } from '../deals/DealForm'
import { OrganizationForm } from './OrganizationForm'

export function OrganizationPage() {
  const id = useParams().id!
  const [adding, setAdding] = useState<'contact' | 'deal' | null>(null)
  const close = () => setAdding(null)

  return (
    <RecordPage
      resource={organizations}
      query={organizations.useOne(id)}
      noun="organization"
      Form={OrganizationForm}
      fields={(organization) => [
        ['Industry', organization.industry],
        ['Website', organization.website],
        ['Open pipeline', <Money value={organization.open_value} />],
        ['Notes', organization.notes],
      ]}
    >
      {(organization) => (
        <>
          <div className="grid gap-5">
            <LinkedContacts
              contacts={organization.contacts}
              action={
                <Button look="secondary" icon={Plus} onClick={() => setAdding('contact')}>
                  Add contact
                </Button>
              }
            />
            <LinkedDeals
              deals={organization.deals}
              action={
                <Button look="secondary" icon={Plus} onClick={() => setAdding('deal')}>
                  Add deal
                </Button>
              }
            />
          </div>
          <Timeline
            entries={organization.timeline}
            note="Activity on its contacts and deals"
            labeled={() => true}
          />
          {adding === 'contact' && <ContactForm organizationId={id} onClose={close} />}
          {adding === 'deal' && <DealForm organizationId={id} onClose={close} />}
        </>
      )}
    </RecordPage>
  )
}
