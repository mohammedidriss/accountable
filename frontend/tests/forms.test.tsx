import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { ActivityForm } from '../src/features/activities/ActivityForm'
import { ContactForm } from '../src/features/contacts/ContactForm'
import { DealForm } from '../src/features/deals/DealForm'
import { OrganizationForm } from '../src/features/organizations/OrganizationForm'
import { deal, mockApi, renderApp } from './helpers'

const lists = { 'GET /organizations': [], 'GET /contacts': [], 'GET /deals': [] }
const onClose = vi.fn()

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 29, 10, 30) })
})
afterEach(() => {
  vi.useRealTimers()
  onClose.mockReset()
})

const field = (label: string | RegExp) => screen.getByLabelText(label)
const press = (name: string) => userEvent.click(screen.getByRole('button', { name }))

async function choose(label: RegExp, option: string) {
  await userEvent.click(field(label))
  await userEvent.click(await screen.findByRole('option', { name: option }))
}

test('nothing is sent until the required fields are right', async () => {
  const calls = mockApi({ ...lists, 'POST /deals': { ...deal({}) } })
  renderApp(<DealForm onClose={onClose} />)

  await press('Add deal')
  expect(field(/^Name/)).toHaveAccessibleDescription('Fill this in.')
  expect(field(/^Value/)).toHaveAccessibleDescription('Fill this in.')

  await userEvent.type(field(/^Name/), 'Fleet')
  await userEvent.type(field(/^Value/), '12.50')
  expect(field(/^Value/)).toHaveAccessibleDescription(/whole dollars/)
  expect(calls.some(({ call }) => call.startsWith('POST'))).toBe(false)

  await userEvent.clear(field(/^Value/))
  await userEvent.type(field(/^Value/), '$12,400')
  await press('Add deal')

  await waitFor(() => expect(onClose).toHaveBeenCalled())
  expect(calls.find(({ call }) => call === 'POST /deals')?.body).toEqual({
    name: 'Fleet',
    organization_id: null,
    contact_id: null,
    stage: 'new',
    value: 12400,
    probability: 10,
    close_date: null,
  })
})

test('the probability and close date follow the stage', async () => {
  const record = deal({ id: 'd1', stage: 'proposal', probability: 65, close_date: '2027-02-01' })
  const calls = mockApi({ ...lists, 'PATCH /deals/d1': record })
  renderApp(<DealForm record={record} onClose={onClose} />)

  await choose(/^Stage/, 'Won')
  expect(field(/^Probability/)).toHaveValue('100')
  expect(field('Close date')).toHaveValue('2026-12-29')

  await choose(/^Stage/, 'Proposal')
  expect(field(/^Probability/)).toHaveValue('65')
  expect(field('Close date')).toHaveValue('2027-02-01')

  await choose(/^Stage/, 'Negotiation')
  await userEvent.clear(field(/^Probability/))
  await userEvent.type(field(/^Probability/), '65')
  await press('Save changes')

  await waitFor(() => expect(onClose).toHaveBeenCalled())
  expect(calls.find(({ call }) => call.startsWith('PATCH'))?.body).toEqual({
    stage: 'negotiation',
    probability: 65,
    close_date: '2027-02-01',
  })
})

test('a new deal from the Won column starts won, closing today', () => {
  mockApi(lists)
  renderApp(<DealForm stage="won" onClose={onClose} />)

  expect(field(/^Stage/)).toHaveTextContent('Won')
  expect(field(/^Probability/)).toHaveValue('100')
  expect(field('Close date')).toHaveValue('2026-12-29')
})

test('messages from the server show beside their fields', async () => {
  mockApi({
    ...lists,
    'POST /contacts': () => ({
      status: 422,
      body: {
        message: 'Check the marked fields.',
        fields: { phone: 'Use 200 characters or fewer.' },
      },
    }),
  })
  renderApp(<ContactForm onClose={onClose} />)

  await userEvent.type(field(/^Name/), 'Ann')
  await userEvent.type(field('Email'), 'ann@')
  await press('Add contact')
  expect(field('Email')).toHaveAccessibleDescription(/full email address/)

  await userEvent.type(field('Email'), 'acme.example')
  await press('Add contact')
  await waitFor(() => expect(field('Phone')).toHaveAccessibleDescription(/200 characters/))
  expect(onClose).not.toHaveBeenCalled()
})

test('a failure with no field shows in the form, which stays open', async () => {
  mockApi({
    'POST /organizations': () => ({
      status: 503,
      body: { message: 'Accountable is busy.', fields: {} },
    }),
  })
  renderApp(<OrganizationForm onClose={onClose} />)

  await userEvent.type(field(/^Name/), 'Acme{Enter}')

  expect(await screen.findByRole('alert')).toHaveTextContent('Accountable is busy.')
  expect(onClose).not.toHaveBeenCalled()
})

test('an activity left at its default time lets the server set it', async () => {
  const calls = mockApi({ 'POST /activities': {} })
  renderApp(<ActivityForm about={{ deal_id: 'd1' }} onClose={onClose} />)
  expect(field('When it happened')).toHaveValue('2026-12-29T10:30')

  await press('Log activity')
  expect(field(/^Description/)).toHaveAccessibleDescription('Fill this in.')
  await userEvent.type(field(/^Description/), 'Called')
  await press('Log activity')

  await waitFor(() => expect(onClose).toHaveBeenCalled())
  expect(calls[0]!.body).toEqual({
    deal_id: 'd1',
    kind: 'note',
    description: 'Called',
    follow_up_date: null,
  })
})

test('a message about something the form does not show is still shown', async () => {
  const gone = 'That deal no longer exists. Choose another.'
  mockApi({
    'POST /activities': () => ({
      status: 422,
      body: { message: 'Check the marked fields.', fields: { deal_id: gone } },
    }),
  })
  renderApp(<ActivityForm about={{ deal_id: 'd1' }} onClose={onClose} />)

  await userEvent.type(field(/^Description/), 'Called')
  await press('Log activity')

  expect(await screen.findByRole('alert')).toHaveTextContent(gone)
  expect(onClose).not.toHaveBeenCalled()
})
