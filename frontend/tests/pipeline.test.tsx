import { act, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, test, vi } from 'vitest'
import type { Deal } from '../src/api/types'
import { PipelinePage } from '../src/features/pipeline/PipelinePage'
import { deal, mockApi, renderApp } from './helpers'

// jsdom has no layout to drag across, so the drop is handed straight to the board.
// Real dragging is tested in e2e/pipeline.spec.ts.
let drop: (result: object) => void
vi.mock('@hello-pangea/dnd', () => ({
  DragDropContext: ({ onDragEnd, children }: { onDragEnd: typeof drop; children: unknown }) => {
    drop = onDragEnd
    return children
  },
  Droppable: ({ children }: { children: (drop: object, state: object) => unknown }) =>
    children({ droppableProps: {} }, {}),
  Draggable: ({ children }: { children: (drag: object, state: object) => unknown }) =>
    children({ draggableProps: {}, dragHandleProps: {} }, {}),
}))

let server: Deal[]
let answers: ((reply: { status?: number; body: unknown }) => void)[]
let calls: ReturnType<typeof mockApi>

beforeEach(async () => {
  server = [
    deal({ id: 'a', name: 'Alpha', value: 1000 }),
    deal({ id: 'b', name: 'Beta', value: 3000, position: 1 }),
  ]
  answers = []
  const move = () => new Promise<{ body: unknown }>((resolve) => answers.push(resolve))
  calls = mockApi({
    'GET /deals': () => ({ body: server }),
    'POST /deals/a/move': move,
    'POST /deals/b/move': move,
  })
  renderApp(<PipelinePage />)
  await screen.findByText('Alpha')
})

const column = (name: string) => screen.getByRole('region', { name })
const summary = () => screen.getByRole('region', { name: 'Open deals' })
const moveTo = (id: string, stage: string, index = 0) =>
  act(() =>
    drop({
      draggableId: id,
      source: { droppableId: 'new', index: id === 'a' ? 0 : 1 },
      destination: { droppableId: stage, index },
    }),
  )
const posts = () => calls.filter(({ call }) => call.startsWith('POST'))

test('the card and every total change before the server answers', async () => {
  expect(summary()).toHaveTextContent('$4,000 USD')
  moveTo('a', 'won')

  expect(within(column('Won')).getByText('Alpha')).toBeInTheDocument()
  expect(within(column('New')).queryByText('Alpha')).toBeNull()
  expect(column('Won')).toHaveTextContent('Expected $1,000 USD')
  expect(summary()).toHaveTextContent('Open pipeline$3,000 USDExpected revenue$300 USDOpen deals1')
  await waitFor(() => expect(answers).toHaveLength(1))

  server = [
    { ...server[0]!, stage: 'won', probability: 100 },
    { ...server[1]!, position: 0 },
  ]
  await act(async () => answers[0]!({ body: server[0] }))
  expect(within(column('Won')).getByText('Alpha')).toBeInTheDocument()
  expect(posts()[0]!.body).toEqual({ stage: 'won', index: 0 })
})

test('a move that fails is undone, with a message', async () => {
  moveTo('a', 'proposal')
  expect(within(column('Proposal')).getByText('Alpha')).toBeInTheDocument()

  await waitFor(() => expect(answers).toHaveLength(1))
  await act(async () => answers[0]!({ status: 503, body: { message: 'Accountable is busy.' } }))

  expect(await screen.findByRole('alert')).toHaveTextContent(
    'The move was not saved, so it was undone. Accountable is busy.',
  )
  expect(within(column('New')).getByText('Alpha')).toBeInTheDocument()
  expect(summary()).toHaveTextContent('$4,000 USD')
})

test('quick moves are sent one at a time, and one failing keeps the other', async () => {
  moveTo('a', 'proposal')
  moveTo('b', 'won')
  await waitFor(() => expect(answers).toHaveLength(1))
  expect(posts()).toHaveLength(1)

  await act(async () => answers[0]!({ status: 503, body: { message: 'Busy.' } }))
  await waitFor(() => expect(posts()).toHaveLength(2))

  expect(within(column('New')).getByText('Alpha')).toBeInTheDocument()
  expect(within(column('Won')).getByText('Beta')).toBeInTheDocument()
  const undone = 'The move was not saved, so it was undone. Busy.'
  expect(screen.getByRole('alert')).toHaveTextContent(undone)

  // The other move being saved doesn't take the message away before it is read.
  await act(async () => answers[1]!({ body: { ...server[1]!, stage: 'won' } }))
  expect(screen.getByRole('alert')).toHaveTextContent(undone)
})
