import type { Express } from 'express'

interface LayerLike {
  route?: { path: string; methods: Record<string, boolean> }
  handle: { stack?: LayerLike[] }
  match(path: string): boolean
  path: string | undefined
}

/**
 * Paths used to find where each router is mounted. A router layer reports the part of a path it
 * matched, so one probe per top-level mount is enough. A new mount needs a new probe: an unknown one
 * makes `listRoutes` throw instead of silently skipping routes.
 */
const MOUNT_PROBES = ['/api/v1/admin/auth/x', '/api/v1/internal/cron/x', '/api/v1/x']

/** Express stores the router of an app here (Express 5). */
function rootStack(app: Express): LayerLike[] {
  const router = (app as unknown as { router: { stack: LayerLike[] } }).router
  return router.stack
}

function walk(stack: LayerLike[], prefix: string, probe: string, found: Set<string>): void {
  for (const layer of stack) {
    const { route } = layer
    if (route !== undefined) {
      for (const method of Object.keys(route.methods)) {
        if (method.startsWith('_')) continue
        found.add(`${method.toUpperCase()} ${prefix}${route.path}`)
      }
      continue
    }
    const children = layer.handle.stack
    if (children === undefined) continue
    if (!layer.match(probe)) continue
    const mount = layer.path ?? ''
    walk(children, `${prefix}${mount}`, probe.slice(mount.length), found)
  }
}

/**
 * Every route of the real app as `METHOD /full/path/:param`, found by walking its router tree.
 * Mount points are discovered with `MOUNT_PROBES`; a router that matches none is reported by throwing.
 */
export function listRoutes(app: Express): string[] {
  const found = new Set<string>()
  for (const probe of MOUNT_PROBES) walk(rootStack(app), '', probe, found)

  // Every router layer must have been reached by at least one probe.
  const reachable = new Set<LayerLike>()
  const mark = (stack: LayerLike[], probe: string) => {
    for (const layer of stack) {
      const children = layer.handle.stack
      if (layer.route !== undefined || children === undefined || !layer.match(probe)) continue
      reachable.add(layer)
      mark(children, probe.slice((layer.path ?? '').length))
    }
  }
  for (const probe of MOUNT_PROBES) mark(rootStack(app), probe)
  const unreached = collectRouterLayers(rootStack(app)).filter((layer) => !reachable.has(layer))
  if (unreached.length > 0) {
    throw new Error(
      `${unreached.length} router(s) are mounted at a path that no entry of MOUNT_PROBES reaches ` +
        '(tests/helpers/routes.ts): add a probe for the new mount point.',
    )
  }
  return [...found].sort()
}

function collectRouterLayers(stack: LayerLike[]): LayerLike[] {
  const layers: LayerLike[] = []
  for (const layer of stack) {
    const children = layer.handle.stack
    if (layer.route !== undefined || children === undefined) continue
    layers.push(layer, ...collectRouterLayers(children))
  }
  return layers
}

/** `/outlets/:slug` and `/outlets/{slug}` both become `/outlets/{slug}`. */
export function normalizePath(path: string): string {
  return path.replace(/:([A-Za-z0-9_]+)/g, '{$1}')
}
