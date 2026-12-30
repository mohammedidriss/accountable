import { z } from 'zod'
import type { Values } from '../api/resource'

export const requiredText = z.string().trim().min(1, 'Fill this in.')

export const optionalEmail = z
  .string()
  .trim()
  .regex(
    /^$|^[^@\s,;]+@[^@\s,;]+\.[^@\s,;.]+$/,
    'Enter a full email address, such as name@company.com.',
  )

/** Text that may have a dollar sign and commas, turned into a whole number of dollars. */
export const wholeDollars = z
  .string()
  .trim()
  .min(1, 'Fill this in.')
  .transform((text) => text.replace(/[$,\s]/g, ''))
  .pipe(z.string().regex(/^\d{1,12}$/, 'Enter whole dollars, 0 or more, such as 12,400.'))
  .transform(Number)

/** A whole percentage, or nothing. */
export const percentage = z
  .string()
  .trim()
  .regex(/^$|^(\d{1,2}|100)$/, 'Enter a whole number from 0 to 100.')
  .transform((text) => (text === '' ? null : Number(text)))

/** Blank text is saved as nothing. */
export const orNull = (value: string | number | null) => (value === '' ? null : value)

/** The values to send: all of them for a new record, only those that changed for an edit. */
export function changed(
  values: Record<string, string | number | null>,
  dirty: Partial<Record<string, unknown>>,
  isNew: boolean,
): Values {
  const kept = Object.entries(values).filter(([field]) => isNew || dirty[field])
  return Object.fromEntries(kept.map(([field, value]) => [field, orNull(value)]))
}
