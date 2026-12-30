import { createResource } from './resource'
import type { Deal, DealDetail } from './types'

export const deals = createResource<Deal, DealDetail>('deals')
