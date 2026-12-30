import { QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter, useLocation } from 'react-router'
import { vi } from 'vitest'
import { createQueryClient } from '../src/api/queryClient'
import type { Contact, Deal } from '../src/api/types'

type Reply = { status?: number; body: unknown }
type Handler = (body: unknown) => Reply | Promise<Reply>

/** Stands in for the backend: 'GET /deals' and so on. Returns the calls that were made. */
export function mockApi(handlers: Record<string, Handler | unknown>) {
  const calls: { call: string; body: unknown }[] = []
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    const call = `${init.method} ${url.replace('/api', '')}`
    const body = typeof init.body === 'string' ? JSON.parse(init.body) : init.body
    calls.push({ call, body })
    const handler = handlers[call]
    if (handler === undefined) throw new Error(`Unexpected request: ${call}`)
    const reply =
      typeof handler === 'function' ? await (handler as Handler)(body) : { body: handler }
    return new Response(JSON.stringify(reply.body), { status: reply.status ?? 200 })
  })
  return calls
}

export let address = ''

function Address() {
  const { pathname, search } = useLocation()
  address = pathname + search
  return null
}

export function renderApp(ui: ReactNode, path = '/') {
  return render(
    <QueryClientProvider client={createQueryClient()}>
      <MemoryRouter initialEntries={[path]}>
        {ui}
        <Address />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

export const contact = (values: Partial<Contact>): Contact => ({
  id: values.name ?? 'c',
  name: 'Ann',
  email: null,
  phone: null,
  job_title: null,
  status: 'lead',
  organization_id: null,
  organization_name: null,
  ...values,
})

export const deal = (values: Partial<Deal>): Deal => ({
  id: values.name ?? 'd',
  name: 'Fleet',
  stage: 'new',
  value: 1000,
  probability: 10,
  close_date: null,
  position: 0,
  organization_id: null,
  organization_name: null,
  contact_id: null,
  contact_name: null,
  ...values,
})
