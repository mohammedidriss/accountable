import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import type { ImportPreview } from '../src/api/imports'
import { ImportDialog } from '../src/features/import/ImportDialog'
import { mockApi, renderApp } from './helpers'

const preview: ImportPreview = {
  counts: { add: 1, update: 1, unchanged: 1, error: 1 },
  new_organizations: ['Zeta'],
  rows: [
    {
      number: 2,
      name: 'Vans',
      result: 'add',
      changes: [{ column: 'value', old: null, new: 12401 }],
      errors: [],
    },
    { number: 3, name: 'Same', result: 'unchanged', changes: [], errors: [] },
    {
      number: 4,
      name: 'Fleet',
      result: 'update',
      changes: [
        { column: 'stage', old: 'new', new: 'won' },
        { column: 'close_date', old: null, new: '2027-03-12' },
      ],
      errors: [],
    },
    {
      number: 5,
      name: 'Bad',
      result: 'error',
      changes: [],
      errors: [{ column: 'stage', message: 'Choose a stage.' }],
    },
  ],
  skipped_csv: 'name,error\r\nBad,stage\r\n',
  fingerprint: 'abc',
}
const onClose = vi.fn()
const file = new File(['name\n'], 'deals.csv')

function open(handlers: object) {
  const calls = mockApi(handlers as Record<string, unknown>)
  renderApp(<ImportDialog resource="deals" noun="deal" onClose={onClose} />)
  return calls
}
const choose = () => userEvent.upload(screen.getByLabelText('CSV file'), file)
const dataRows = () => screen.getAllByRole('row').slice(1)

test('choose a file, check it with errors first, then see the result', async () => {
  const calls = open({ 'POST /import/deals/preview': preview, 'POST /import/deals': preview })
  expect(screen.getByRole('dialog', { name: 'Import deals' })).toHaveTextContent('contact_email')
  expect(screen.getByRole('link', { name: 'Download template' })).toHaveAttribute(
    'href',
    '/api/import/deals/template',
  )

  await choose()
  expect(await screen.findByRole('dialog', { name: 'Check deals.csv' })).toHaveTextContent(
    '1 new organization will be created: Zeta',
  )
  expect(
    within(screen.getByRole('list', { name: 'Rows' }))
      .getAllByRole('listitem')
      .map((tile) => tile.textContent),
  ).toEqual(['1to add', '1to update', '1unchanged', '1skipped'])
  expect(dataRows().map((row) => row.textContent)).toEqual([
    '5SkippedBadstageChoose a stage.',
    '4UpdateFleetstageNew to Wonclose_dateblank to 12 Mar 2027',
    '2AddVansvalue$12,401 USD',
    '3UnchangedSame',
  ])

  await userEvent.click(screen.getByRole('button', { name: 'Import 2 deals' }))
  const result = await screen.findByRole('dialog', { name: '2 deals imported' })
  expect(result).toHaveTextContent('1 new organization created: Zeta')
  expect(within(result).getByRole('button', { name: 'Download skipped rows' })).toBeEnabled()
  const sent = calls[1]!.body as FormData
  expect(sent.get('fingerprint')).toBe('abc')
  await userEvent.click(within(result).getByRole('button', { name: 'Done' }))
  expect(onClose).toHaveBeenCalled()
})

test('with nothing to import, the button is off', async () => {
  open({
    'POST /import/deals/preview': { ...preview, counts: { ...preview.counts, add: 0, update: 0 } },
  })
  await choose()
  expect(await screen.findByRole('button', { name: 'Nothing to import' })).toBeDisabled()
})

test('a file that can’t be used says why, and another can be chosen', async () => {
  let refuse = true
  open({
    'POST /import/deals/preview': () =>
      refuse
        ? { status: 422, body: { message: 'This file is empty.', fields: {} } }
        : { body: preview },
  })
  await choose()
  expect(await screen.findByRole('alert')).toHaveTextContent('This file is empty.')

  refuse = false
  await choose()
  expect(await screen.findByRole('dialog', { name: 'Check deals.csv' })).toBeInTheDocument()
})

test('if the data changed, the new preview is shown and used', async () => {
  const changed = { ...preview, counts: { ...preview.counts, add: 5 }, fingerprint: 'new' }
  let first = true
  const calls = open({
    'POST /import/deals/preview': preview,
    'POST /import/deals': () => {
      const reply = first
        ? { status: 409, body: { message: 'The data has changed.', fields: {}, preview: changed } }
        : { body: changed }
      first = false
      return reply
    },
  })
  await choose()
  await userEvent.click(await screen.findByRole('button', { name: 'Import 2 deals' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('The data has changed.')

  await userEvent.click(screen.getByRole('button', { name: 'Import 6 deals' }))
  await waitFor(() => expect((calls.at(-1)!.body as FormData).get('fingerprint')).toBe('new'))
})
