import { screen, within } from '@testing-library/react'
import { beforeEach, expect, test } from 'vitest'
import { App } from '../src/App'
import { mockApi, renderApp } from './helpers'

beforeEach(() => void mockApi({ 'GET /deals': [] }))

test('the sidebar lists the five sections in order and marks the open one', () => {
  renderApp(<App />, '/deals')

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
  renderApp(<App />, '/nowhere')

  expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Go to the dashboard' })).toHaveAttribute('href', '/')
})
