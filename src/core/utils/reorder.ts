import { z } from 'zod'

export const MAX_REORDER_IDS = 100

/** `PATCH /<resource>/reorder` body: the ids in their new order. */
export const reorderBody = z.object({
  ids: z
    .array(z.uuid())
    .min(1)
    .max(MAX_REORDER_IDS)
    .refine((ids) => new Set(ids).size === ids.length, { error: 'Must not contain duplicates' }),
})

export type ReorderBody = z.output<typeof reorderBody>

/** The requested ids that are not among the existing ones (so the whole request can be refused). */
export function findUnknownIds(requested: readonly string[], existing: Iterable<string>): string[] {
  const known = new Set(existing)
  return requested.filter((id) => !known.has(id))
}

/** Sets sortOrder to 1, 2, 3, ... in the given order. Call it inside the transaction. */
export async function applyReorder(
  ids: readonly string[],
  update: (id: string, sortOrder: number) => Promise<unknown>,
): Promise<void> {
  for (const [index, id] of ids.entries()) {
    await update(id, index + 1)
  }
}
