import { Compass } from 'lucide-react'
import { Link, Route, Routes } from 'react-router'
import { EmptyState } from './components/EmptyState'
import { Layout } from './components/Layout'
import { Page } from './components/Page'
import { sections } from './sections'

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        {sections.map(({ path, name, icon, purpose }) => (
          <Route
            key={path}
            path={path}
            element={
              <Page title={name}>
                <EmptyState icon={icon} title="Nothing here yet" text={purpose} />
              </Page>
            }
          />
        ))}
        <Route
          path="*"
          element={
            <Page title="Page not found">
              <EmptyState
                icon={Compass}
                title="There is no page at this address"
                text="It may have been typed wrongly, or the link may be out of date."
              >
                <Link
                  to="/"
                  className="inline-flex min-h-11 items-center rounded-card bg-sea-green px-4.5 font-semibold"
                >
                  Go to the dashboard
                </Link>
              </EmptyState>
            </Page>
          }
        />
      </Route>
    </Routes>
  )
}
