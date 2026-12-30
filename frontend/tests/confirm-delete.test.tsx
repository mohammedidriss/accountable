import { expect, test } from 'vitest'
import type { DeleteImpact } from '../src/api/types'
import { deleteConsequences } from '../src/components/ConfirmDelete'

const none: DeleteImpact = { contacts: 0, deals: 0, activities: 0, open_follow_ups: 0 }

test.each([
  [
    'organizations',
    { contacts: 3, deals: 2 },
    ['Its 3 contacts and 2 deals will stay, but will no longer have an organization.'],
  ],
  [
    'organizations',
    { contacts: 1 },
    ['Its 1 contact will stay, but will no longer have an organization.'],
  ],
  ['organizations', {}, ['It has no contacts or deals.']],
  [
    'contacts',
    { activities: 5, open_follow_ups: 1, deals: 1 },
    [
      '5 timeline entries, including 1 open follow-up, will be deleted too.',
      '1 deal will stay, with no main contact.',
    ],
  ],
  [
    'contacts',
    {},
    ['They have no timeline entries of their own.', 'They are not the main contact for any deal.'],
  ],
  ['deals', { activities: 1 }, ['1 timeline entry will be deleted too.']],
  [
    'deals',
    { activities: 4, open_follow_ups: 2 },
    ['4 timeline entries, including 2 open follow-ups, will be deleted too.'],
  ],
  ['deals', {}, ['It has no timeline entries.']],
] as const)('deleting one of the %s with %o', (name, impact, lines) => {
  expect(deleteConsequences(name, { ...none, ...impact })).toEqual(lines)
})
