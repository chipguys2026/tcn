import { resolve } from 'node:path'
import { destination, loadConfig, loadManifest } from './config.js'
import { hash, parse, read } from './files.js'
import { renderFile } from './registry.js'
import type {
  Config,
  InstalledItem,
  Manifest,
  Plan,
  Registry,
} from './types.js'

export const makePlan = (root: string): Plan => ({
  root: resolve(root),
  changes: [],
  messages: [],
  install: false,
  guards: new Map(),
})
export const normalizedSource = (text: string) => text.replace(/\r\n/g, '\n')
export const sameSource = (bytes: Buffer | null, source: string) =>
  bytes !== null &&
  normalizedSource(bytes.toString('utf8')) === normalizedSource(source)
type Package = {
  name?: string
  dependencies?: Record<string, string>
  devDependencies?: Record<string, string>
  [key: string]: unknown
}
export function packageObject(bytes: Buffer | null) {
  const pkg = parse<Package>(bytes, 'package.json')
  if (!pkg || typeof pkg !== 'object' || Array.isArray(pkg))
    throw new Error('package.json must contain an object')
  for (const key of ['dependencies', 'devDependencies'] as const)
    if (
      pkg[key] &&
      (typeof pkg[key] !== 'object' ||
        Array.isArray(pkg[key]) ||
        Object.values(pkg[key]).some((v) => typeof v !== 'string'))
    )
      throw new Error(`Invalid package.json ${key}`)
  return pkg
}
export async function project(root: string, registry: Registry) {
  const { config, bytes } = await loadConfig(root),
    [{ manifest, bytes: manifestBytes }, packageBytes] = await Promise.all([
      loadManifest(root, config, registry.release),
      read(root, 'package.json'),
    ])
  const plan = makePlan(root)
  plan.guards.set('tcn.json', bytes)
  plan.guards.set('.tcn/manifest.json', manifestBytes)
  plan.guards.set('package.json', packageBytes)
  return {
    config,
    manifest,
    plan,
    pkg: packageObject(packageBytes),
    packageBytes,
  }
}
export function installed(
  registry: Registry,
  id: string,
  config: Config,
  explicit: boolean,
): InstalledItem {
  const item = registry.items[id]
  if (!item) throw new Error(`Unknown registry item: ${id}`)
  return {
    explicit,
    revision: item.revision,
    registryDependencies: item.registryDependencies,
    files: Object.fromEntries(
      item.files.map((file) => {
        const base = renderFile(file, config)
        return [
          destination(file.path, config),
          { source: file.path, base, hash: hash(base) },
        ]
      }),
    ),
  }
}

export function depends(
  manifest: Manifest,
  root: string,
  target: string,
  seen = new Set<string>(),
): boolean {
  if (root === target) return true
  if (seen.has(root)) return false
  seen.add(root)
  return (
    manifest.items[root]?.registryDependencies.some((id) =>
      depends(manifest, id, target, seen),
    ) ?? false
  )
}
