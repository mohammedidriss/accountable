import { createResource } from './resource'
import type { Organization, OrganizationDetail } from './types'

export const organizations = createResource<Organization, OrganizationDetail>('organizations')
