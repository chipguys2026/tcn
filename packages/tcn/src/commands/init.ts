import { loadManifest, validateConfig } from '../config.js'
import { change, json, parse, read } from '../files.js'
import { installed, makePlan, packageObject } from '../project.js'
import { names, resolveItems } from '../registry.js'
import { defaultPreset } from '../theme/preset.js'
import type { Options, Registry } from '../types.js'
import { scaffold } from './scaffold.js'
import { manageSkills } from './skills.js'

export async function planInit(
  root: string,
  registry: Registry,
  schema: string,
  options: Options = {},
) {
  const plan = makePlan(root),
    packageBytes = await read(root, 'package.json'),
    configBytes = await read(root, 'tcn.json')
  if (configBytes && !options.force)
    throw new Error(
      'Project already has tcn.json. Use --force to reinitialize CLI metadata; application files are preserved.',
    )
  const existing = !!packageBytes
  const embedded =
    existing && !configBytes && !!options.root && options.router !== false
  const raw = configBytes
    ? parse<Record<string, unknown>>(configBytes, 'tcn.json')
    : {
        $schema: './.tcn/schema.json',
        version: 2,
        registry: 'bundled',
        packageManager: 'bun',
        paths: { ui: 'components/ui', lib: 'lib/ui' },
        root: options.root ?? 'src',
        alias:
          options.alias ??
          (options.root && options.root !== 'src' ? '@tui' : '@'),
        theme: { preset: options.preset ?? defaultPreset },
        router: {
          appDir: 'app',
          enabled: options.router !== false && (!existing || embedded),
        },
        build: {
          outDir:
            embedded || (options.root && options.root !== 'src')
              ? 'dist/tui'
              : 'dist',
        },
      }
  const config = validateConfig(raw)
  plan.guards.set('package.json', packageBytes)
  plan.guards.set('tcn.json', configBytes)
  const host = existing ? packageObject(packageBytes) : undefined
  if (!existing || embedded)
    await scaffold(plan, registry, config, options, host)
  if (options.skills !== false && !configBytes)
    await manageSkills(plan, registry, 'add')
  const { manifest, bytes: manifestBytes } = await loadManifest(
    root,
    config,
    registry.release,
  )
  plan.guards.set('.tcn/manifest.json', manifestBytes)
  const planned = new Map(plan.changes.map((c) => [c.path, c.after])),
    adopted: string[] = []
  for (const id of resolveItems(registry, names(registry, 'all'))) {
    const candidate = installed(
        registry,
        id,
        config,
        !!registry.items[id]?.public,
      ),
      present = await Promise.all(
        Object.keys(candidate.files).map((path) =>
          planned.has(path) ? planned.get(path) : read(root, path),
        ),
      )
    if (present.every(Boolean) && !manifest.items[id]) {
      manifest.items[id] = candidate
      if (candidate.explicit) adopted.push(id)
    }
  }
  // Only complete graphs are adopted; partial source remains untracked until explicitly added.
  let removed = true
  while (removed) {
    removed = false
    for (const [id, item] of Object.entries(manifest.items))
      if (item.registryDependencies.some((dep) => !manifest.items[dep])) {
        delete manifest.items[id]
        removed = true
      }
  }
  // The complete catalog owns its groups; preserve only groups the user had
  // already installed explicitly before this adoption.
  if (manifest.items['icons/all']) {
    for (const id of resolveItems(registry, ['icons/all'])) {
      const item = manifest.items[id]
      if (
        id.startsWith('icons/') &&
        id !== 'icons/all' &&
        adopted.includes(id) &&
        item
      )
        item.explicit = false
    }
  }
  await change(plan, 'tcn.json', json(raw))
  await change(plan, '.tcn/schema.json', Buffer.from(schema))
  await change(plan, '.tcn/manifest.json', json(manifest))
  plan.install = (!existing || embedded) && options.install !== false
  plan.messages.push(
    embedded
      ? 'Integrated TUI into existing project.'
      : existing
        ? 'Configured existing project; application source preserved.'
        : config.router?.enabled === false
          ? 'Configured UI project.'
          : 'Created starter with Home, Gallery and Tweak.',
  )
  if (adopted.length)
    plan.messages.push(
      `Adopted existing component source; baseline is bundled registry ${registry.release}. Local edits are preserved.`,
    )
  return plan
}
