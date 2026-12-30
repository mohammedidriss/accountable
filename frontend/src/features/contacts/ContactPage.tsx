import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { contacts } from '../../api/contacts'
import { StatusBadge } from '../../components/Badge'
import { Button } from '../../components/Button'
import { LinkedDeals } from '../../components/LinkedTables'
import { RecordPage } from '../../components/RecordPage'
import { ActivityForm } from '../activities/ActivityForm'
import { Timeline } from '../activities/Timeline'
import { ContactForm } from './ContactForm'

export function ContactPage() {
  const id = useParams().id!
  const [logging, setLogging] = useState(false)

  return (
    <>
      <RecordPage
        resource={contacts}
        query={contacts.useOne(id)}
        noun="contact"
        Form={ContactForm}
        badge={(contact) => <StatusBadge status={contact.status} />}
        fields={(contact) => [
          ['Job title', contact.job_title],
          [
            'Organization',
            contact.organization_id && (
              <Link
                to={`/organizations/${contact.organization_id}`}
                className="underline underline-offset-2"
              >
                {contact.organization_name}
              </Link>
            ),
          ],
          ['Email', contact.email],
          ['Phone', contact.phone && <span className="figure">{contact.phone}</span>],
        ]}
        actions={
          <Button icon={Plus} onClick={() => setLogging(true)}>
            Log activity
          </Button>
        }
      >
        {(contact) => (
          <>
            <Timeline
              entries={contact.timeline}
              note="Their own activity, and the deals where they are the main contact"
              labeled={(entry) => entry.deal_id !== null}
            />
            <LinkedDeals deals={contact.deals} />
          </>
        )}
      </RecordPage>
      {logging && <ActivityForm about={{ contact_id: id }} onClose={() => setLogging(false)} />}
    </>
  )
}
