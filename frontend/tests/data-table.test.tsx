import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test, vi } from 'vitest'
import { DataTable, type Column } from '../src/components/DataTable'
import { address, renderApp } from './helpers'

type Row = { id: string; name: string; city: string | null; size: number | null; date: string }

const rows: Row[] = [
  { id: '1', name: 'birch', city: 'Oslo', size: 10, date: '2026-01-05' },
  { id: '2', name: 'Acme', city: null, size: 9, date: '2026-01-04' },
  { id: '3', name: 'Cedar', city: 'Lima', size: null, date: '2026-01-06' },
]
const columns: Column<Row>[] = [
  { name: 'Name', value: (row) => row.name },
  { name: 'City', value: (row) => row.city },
  { name: 'Size', value: (row) => row.size },
  { name: 'Date', value: (row) => row.date, notSearched: true },
]
const onEdit = vi.fn()
const onDelete = vi.fn()

beforeEach(() => {
  renderApp(
    <DataTable
      rows={rows}
      columns={columns}
      noun="firms"
      link={(row) => `/firms/${row.id}`}
      onEdit={onEdit}
      onDelete={onDelete}
    />,
  )
})

const names = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => row.querySelector('td')!.textContent)
const heading = (name: string) => screen.getByRole('button', { name })

test('search looks in every text column and ignores case and other columns', async () => {
  const search = screen.getByRole('searchbox', { name: 'Search firms' })

  await userEvent.type(search, 'LIM')
  expect(names()).toEqual(['Cedar'])
  await userEvent.clear(search)
  await userEvent.type(search, ' ac ')
  expect(names()).toEqual(['Acme'])
  await userEvent.clear(search)
  await userEvent.type(search, '2026')
  expect(screen.getByText('No firms match “2026”.')).toBeInTheDocument()

  await userEvent.click(screen.getByRole('button', { name: 'Clear search' }))
  expect(names()).toHaveLength(3)
})

test('a heading sorts up, then down, then back to the first order', async () => {
  await userEvent.click(heading('Name'))
  expect(names()).toEqual(['Acme', 'birch', 'Cedar'])
  expect(heading('Name').closest('th')).toHaveAttribute('aria-sort', 'ascending')

  await userEvent.click(heading('Name'))
  expect(names()).toEqual(['Cedar', 'birch', 'Acme'])
  expect(heading('Name').closest('th')).toHaveAttribute('aria-sort', 'descending')

  await userEvent.click(heading('Name'))
  expect(names()).toEqual(['birch', 'Acme', 'Cedar'])
  expect(heading('Name').closest('th')).not.toHaveAttribute('aria-sort')
})

test('numbers sort as numbers, and empty values come last both ways', async () => {
  await userEvent.click(heading('Size'))
  expect(names()).toEqual(['Acme', 'birch', 'Cedar'])
  await userEvent.click(heading('Size'))
  expect(names()).toEqual(['birch', 'Acme', 'Cedar'])

  await userEvent.click(heading('City'))
  expect(names()).toEqual(['Cedar', 'birch', 'Acme'])
  await userEvent.click(heading('City'))
  expect(names()).toEqual(['birch', 'Cedar', 'Acme'])
})

test('a row opens its page, and its buttons do not', async () => {
  await userEvent.click(screen.getByRole('button', { name: 'Edit Acme' }))
  await userEvent.click(screen.getByRole('button', { name: 'Delete Cedar' }))
  expect(onEdit).toHaveBeenCalledWith(rows[1])
  expect(onDelete).toHaveBeenCalledWith(rows[2])
  expect(address).toBe('/')

  await userEvent.click(screen.getByText('Oslo'))
  expect(address).toBe('/firms/1')
})
