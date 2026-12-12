import { readdir, readFile } from 'node:fs/promises'
import { join, posix } from 'node:path'
import { change, json, portable, read } from '../files.js'
import { depends, project, sameSource } from '../project.js'
import type { Config, Options, Registry } from '../types.js'

async function sourceFiles(root: string): Promise<string[]> {
  const result: string[] = []
  async function visit(dir: string) {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      if (
        [
          'node_modules',
          'dist',
          '.git',
          '.tcn',
          '.tcn-router',
          'coverage',
        ].includes(entry.name)
      )
        continue
      const path = join(dir, entry.name)
      if (entry.isDirectory()) await visit(path)
      else if (entry.isFile() && /\.[cm]?[jt]sx?$/.test(path)) result.push(path)
    }
  }
  await visit(root)
  return result
}
function referencedPath(from: string, specifier: string, config: Config) {
  for (const key of ['ui', 'lib'] as const) {
    const alias = config.aliases[key]
    if (specifier.startsWith(`${alias}/`))
      return `${config.paths[key]}/${specifier.slice(alias.length + 1)}`
  }
  if (specifier.startsWith('.'))
    return posix.normalize(posix.join(posix.dirname(from), specifier))
  return null
}
export async function planRemove(
  root: string,
  registry: Registry,
  requested: string[],
  options: Options = {},
) {
  const { manifest, config, plan } = await project(root, registry),
    selected = [...new Set(requested)]
  if (!selected.length)
    throw new Error('Specify installed component names or --all.')
  for (const id of selected)
    if (
      id.startsWith('_') ||
      (!registry.items[id]?.public && !manifest.items[id])
    )
      throw new Error(`Unknown component: ${id}`)
  for (const id of selected)
    if (!manifest.items[id]) throw new Error(`Component is not tracked: ${id}`)
  const retained = new Set<string>(),
    visit = (id: string) => {
      if (retained.has(id)) return
      retained.add(id)
      for (const dep of manifest.items[id]?.registryDependencies ?? [])
        visit(dep)
    }
  for (const [id, item] of Object.entries(manifest.items))
    if (item.explicit && !selected.includes(id)) visit(id)
  for (const id of selected)
    if (retained.has(id)) {
      const users = Object.entries(manifest.items)
        .filter(
          ([other, item]) =>
            other !== id &&
            item.explicit &&
            !selected.includes(other) &&
            depends(manifest, other, id),
        )
        .map(([other]) => other)
      throw new Error(
        `${id} is required by ${users.join(', ')}. Remove dependents together. --force does not bypass dependencies.`,
      )
    }
  const candidates = Object.keys(manifest.items).filter(
      (id) => !retained.has(id),
    ),
    paths = new Map<string, { path: string; base: string }>()
  for (const id of candidates)
    for (const [path, file] of Object.entries(manifest.items[id]?.files ?? {}))
      paths.set(path.toLowerCase(), { path, base: file.base })
  const references: string[] = []
  for (const absolute of await sourceFiles(plan.root)) {
    const from = portable(absolute.slice(plan.root.length + 1))
    if (paths.has(from.toLowerCase())) continue
    const bytes = await readFile(absolute),
      content = bytes.toString('utf8')
    for (const match of content.matchAll(/['"`]([^'"`\r\n]+)['"`]/g)) {
      const raw = referencedPath(from, match[1] ?? '', config)
      if (!raw) continue
      const variants = [
        raw,
        `${raw}.ts`,
        `${raw}.tsx`,
        `${raw}/index.ts`,
        `${raw}/index.tsx`,
        raw.replace(/\.js$/, '.ts'),
        raw.replace(/\.js$/, '.tsx'),
      ]
      if (variants.some((path) => paths.has(path.toLowerCase()))) {
        references.push(from)
        break
      }
    }
    plan.guards.set(from, bytes)
  }
  if (references.length)
    throw new Error(
      `Application source still references files being removed:\n${references.map((p) => `  ${p}`).join('\n')}\nRemove these usages first; --force does not rewrite application or gallery code.`,
    )
  const modified: string[] = []
  for (const { path, base } of paths.values()) {
    const local = await read(root, path)
    if (local && !sameSource(local, base) && !options.force) modified.push(path)
    await change(plan, path, null, local)
  }
  if (modified.length)
    throw new Error(
      `Modified managed files would be deleted. Review before using --force:\n${modified.map((p) => `  ${p}`).join('\n')}`,
    )
  for (const id of candidates) delete manifest.items[id]
  await change(plan, '.tcn/manifest.json', json(manifest))
  plan.messages.push(
    `Remove ${candidates.filter((id) => !id.startsWith('_')).join(', ')} and unneeded managed helpers. Package dependencies are retained.`,
  )
  return plan
}
