import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { expect, test } from 'vitest'
import { App } from '../src/App'

function open(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

test('the sidebar lists the five sections in order and marks the open one', () => {
  open('/deals')

  const links = within(screen.getByRole('navigation', { name: 'Sections' })).getAllByRole('link')

  expect(links.map((link) => link.textContent)).toEqual([
    'Dashboard',
    'Organizations',
    'Contacts',
    'Deals',
    'Pipeline',
  ])
  expect(links.filter((link) => link.getAttribute('aria-current') === 'page')).toEqual([links[3]])
})

test('an unknown address shows a page with a way back', () => {
  open('/nowhere')

  expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Go to the dashboard' })).toHaveAttribute('href', '/')
})
