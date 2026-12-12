import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { createCliRenderer } from '@opentui/core'
import { createRoot } from '@opentui/react'
import {
  type ComponentType,
  createElement,
  type PropsWithChildren,
} from 'react'
import { navigationStore } from './navigation-store'
import { RouterView } from './router-view'
import type { RouteManifest } from './types'

export async function start(
  options: {
    root?: string
    path?: string
    manifest?: RouteManifest
    boundary?: ComponentType<PropsWithChildren>
    renderer?: Parameters<typeof createCliRenderer>[0]
  } = {},
) {
  let manifest = options.manifest
  if (!manifest) {
    const tooling = 'tcn-router/tooling'
    const { generate } = await import(tooling)
    const { outFile } = await generate(process.cwd(), { root: options.root })
    manifest = (await import(pathToFileURL(resolve(outFile)).href))
      .routeManifest
  }
  if (!manifest) throw new Error('Missing route manifest')
  navigationStore.getState().replace(options.path ?? '/')
  const renderer = await createCliRenderer({
    exitOnCtrlC: true,
    ...options.renderer,
  })
  const root = createRoot(renderer)
  let stopped = false
  function shutdown() {
    if (stopped) return
    stopped = true
    for (const event of ['SIGINT', 'SIGTERM', 'exit'] as const)
      process.off(event, shutdown)
    try {
      root.unmount()
    } finally {
      renderer.destroy()
    }
  }
  for (const event of ['SIGINT', 'SIGTERM', 'exit'] as const)
    process.once(event, shutdown)
  try {
    const view = <RouterView manifest={manifest} />
    root.render(
      options.boundary ? createElement(options.boundary, null, view) : view,
    )
  } catch (error) {
    shutdown()
    throw error
  }
  return { renderer, shutdown }
}
