import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test } from 'vitest'
import { ContactsPage } from '../src/features/contacts/ContactsPage'
import { address, contact, mockApi, renderApp } from './helpers'

beforeEach(() => {
  mockApi({
    'GET /contacts': [
      contact({ name: 'Ann', status: 'lead' }),
      contact({ name: 'Bob', status: 'customer' }),
      contact({ name: 'Anders', status: 'customer' }),
    ],
  })
})

const names = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => row.querySelector('td')!.textContent)

test('each status shows its count, filters the list and is kept in the address', async () => {
  renderApp(<ContactsPage />, '/contacts')
  const group = await screen.findByRole('group', { name: 'Status' })
  expect(group).toHaveTextContent('All 3Lead 1Qualified 0Customer 2')

  await userEvent.click(screen.getByRole('button', { name: 'Customer 2' }))
  expect(names()).toEqual(['Bob', 'Anders'])
  expect(address).toBe('/contacts?status=customer')

  await userEvent.type(screen.getByRole('searchbox'), 'an')
  expect(names()).toEqual(['Anders'])

  await userEvent.click(screen.getByRole('button', { name: 'All 3' }))
  expect(names()).toEqual(['Ann', 'Anders'])
  expect(address).toBe('/contacts')
})

test('an address with a status opens filtered', async () => {
  renderApp(<ContactsPage />, '/contacts?status=qualified')

  expect(await screen.findByText('No contacts to show.')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Qualified 0' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
})
