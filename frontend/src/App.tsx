import { Compass } from 'lucide-react'
import { Link, Route, Routes } from 'react-router'
import { buttonStyle } from './components/Button'
import { EmptyState } from './components/EmptyState'
import { Layout } from './components/Layout'
import { Page } from './components/Page'
import { ContactPage } from './features/contacts/ContactPage'
import { ContactsPage } from './features/contacts/ContactsPage'
import { DashboardPage } from './features/dashboard/DashboardPage'
import { DealPage } from './features/deals/DealPage'
import { DealsPage } from './features/deals/DealsPage'
import { OrganizationPage } from './features/organizations/OrganizationPage'
import { OrganizationsPage } from './features/organizations/OrganizationsPage'
import { PipelinePage } from './features/pipeline/PipelinePage'

function NotFound() {
  return (
    <Page title="Page not found">
      <EmptyState
        icon={Compass}
        title="There is no page at this address"
        text="It may have been typed wrongly, or the link may be out of date."
      >
        <Link to="/" className={buttonStyle()}>
          Go to the dashboard
        </Link>
      </EmptyState>
    </Page>
  )
}

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/organizations" element={<OrganizationsPage />} />
        <Route path="/organizations/:id" element={<OrganizationPage />} />
        <Route path="/contacts" element={<ContactsPage />} />
        <Route path="/contacts/:id" element={<ContactPage />} />
        <Route path="/deals" element={<DealsPage />} />
        <Route path="/deals/:id" element={<DealPage />} />
        <Route path="/pipeline" element={<PipelinePage />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
