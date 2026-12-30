import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { request } from '../../api/client'
import type { Deal } from '../../api/types'
import { moveDeal, type Move } from '../../lib/board'
import { today } from '../../lib/dates'

/**
 * The deals as the board shows them: what the server has, plus the moves it hasn't confirmed.
 * A move shows at once. If saving it fails, it is dropped, and the card is back where it was.
 */
export function useBoard(saved: Deal[]) {
  const queryClient = useQueryClient()
  const [unconfirmed, setUnconfirmed] = useState<Move[]>([])
  // Kept here because the mutation only remembers the error of the latest move.
  const [error, setError] = useState<Error | null>(null)

  const save = useMutation({
    mutationFn: ({ id, stage, index }: Move) =>
      request<Deal>('POST', `/deals/${id}/move`, { stage, index }),
    // Moves are sent one at a time, in the order they were made.
    scope: { id: 'board' },
    onSuccess: (deal, move) => {
      queryClient.setQueryData<Deal[]>(['deals'], (deals = []) =>
        moveDeal(deals, move, today()).map((other) => (other.id === deal.id ? deal : other)),
      )
    },
    onError: setError,
    onSettled: (_deal, _error, move) => {
      setUnconfirmed((moves) => moves.filter((other) => other !== move))
      void queryClient.invalidateQueries()
    },
  })

  return {
    deals: unconfirmed.reduce((deals, move) => moveDeal(deals, move, today()), saved),
    error,
    move: (move: Move) => {
      setError(null)
      setUnconfirmed((moves) => [...moves, move])
      save.mutate(move)
    },
  }
}
