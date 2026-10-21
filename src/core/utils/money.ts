import { z } from 'zod'

export const MAX_RUPIAH = 100_000_000

/** Integer Rupiah from 0 (free) to 100 000 000. */
export const rupiahSchema = z.number().int().min(0).max(MAX_RUPIAH)
