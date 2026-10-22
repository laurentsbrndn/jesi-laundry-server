import type { Response } from 'express'

interface PageInput {
  page: number
  pageSize: number
  total: number
}

export function ok(res: Response, data: unknown, meta?: Record<string, unknown>): void {
  res.status(200).json(meta === undefined ? { data } : { data, meta })
}

export function created(res: Response, data: unknown, meta?: Record<string, unknown>): void {
  res.status(201).json(meta === undefined ? { data } : { data, meta })
}

export function paginated(
  res: Response,
  items: readonly unknown[],
  page: PageInput,
  extraMeta?: Record<string, unknown>,
): void {
  const totalPages = page.total === 0 ? 0 : Math.ceil(page.total / page.pageSize)
  ok(res, items, { ...page, totalPages, ...extraMeta })
}

export function noContent(res: Response): void {
  res.status(204).end()
}
