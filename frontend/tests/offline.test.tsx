import { onlineManager } from '@tanstack/react-query'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test } from 'vitest'
import { OrganizationsPage } from '../src/features/organizations/OrganizationsPage'
import { mockApi, renderApp } from './helpers'

afterEach(() => onlineManager.setOnline(true))

// The backend is on this computer, so losing the internet must not stop loading or saving.
test('loads and saves with no internet connection', async () => {
  onlineManager.setOnline(false)
  const calls = mockApi({
    'GET /organizations': [],
    'POST /organizations': { id: 'o', name: 'Acme' },
  })
  renderApp(<OrganizationsPage />)

  expect(await screen.findByText('No organizations yet')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Add organization' }))
  await userEvent.type(screen.getByLabelText(/^Name/), 'Acme{Enter}')

  await expect.poll(() => calls.map(({ call }) => call)).toContain('POST /organizations')
})
