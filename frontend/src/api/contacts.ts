import { createResource } from './resource'
import type { Contact, ContactDetail } from './types'

export const contacts = createResource<Contact, ContactDetail>('contacts')
