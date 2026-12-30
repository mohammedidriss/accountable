import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ApiError, request } from './client'

export type Importable = 'organizations' | 'contacts' | 'deals'
export type ImportResult = 'add' | 'update' | 'unchanged' | 'error'
type Value = string | number

export type ImportRow = {
  number: number
  name: string
  result: ImportResult
  changes: { column: string; old: Value | null; new: Value }[]
  /** No column means the message is about the whole row. */
  errors: { column: string | null; message: string }[]
}

export type ImportPreview = {
  counts: Record<ImportResult, number>
  new_organizations: string[]
  rows: ImportRow[]
  skipped_csv: string | null
  fingerprint: string
}

export const templateUrl = (resource: Importable) => `/api/import/${resource}/template`

function form(file: File, fingerprint?: string) {
  const data = new FormData()
  data.append('file', file)
  if (fingerprint) data.append('fingerprint', fingerprint)
  return data
}

export const usePreviewImport = (resource: Importable) =>
  useMutation({
    mutationFn: async (chosen: File) => {
      // Keep what was chosen, so editing the file on disk can't change what gets imported.
      const file = new File([await chosen.arrayBuffer()], chosen.name)
      const preview = await request<ImportPreview>(
        'POST',
        `/import/${resource}/preview`,
        form(file),
      )
      return { file, preview }
    },
  })

export function useSaveImport(resource: Importable) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ file, preview }: { file: File; preview: ImportPreview }) =>
      request<ImportPreview>('POST', `/import/${resource}`, form(file, preview.fingerprint)),
    onSuccess: () => queryClient.invalidateQueries(),
  })
}

/** The new preview sent back when the data has changed since the last one. */
export function newPreview(error: Error) {
  if (!(error instanceof ApiError) || error.status !== 409) return null
  return (error.body as { preview: ImportPreview }).preview
}
