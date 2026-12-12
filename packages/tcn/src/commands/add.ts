import { change, json, read, same } from '../files.js'
import {
  depends,
  installed,
  normalizedSource,
  project,
  sameSource,
} from '../project.js'
import { publicItems, resolveItems } from '../registry.js'
import type { Options, Registry } from '../types.js'

export async function planAdd(
  root: string,
  registry: Registry,
  requested: string[],
  options: Options = {},
) {
  const selected = publicItems(registry, requested),
    ids = resolveItems(registry, selected),
    { config, manifest, plan, pkg, packageBytes } = await project(
      root,
      registry,
    ),
    conflicts: string[] = [],
    npm: Record<string, string> = {},
    dev: Record<string, string> = {}
  for (const id of ids) {
    const item = registry.items[id]
    if (!item) continue
    const old = manifest.items[id],
      next = installed(
        registry,
        id,
        config,
        selected.includes(id) || !!old?.explicit,
      )
    let touched = false
    for (const [path, file] of Object.entries(next.files)) {
      const local = await read(root, path),
        incoming = Buffer.from(file.base),
        base = old?.files[path],
        modified = local !== null && (!base || !sameSource(local, base.base))
      if (
        same(local, incoming) ||
        (!options.force && sameSource(local, file.base))
      )
        continue
      if (modified && !options.force) {
        if (
          base &&
          normalizedSource(base.base) === normalizedSource(file.base)
        ) {
          plan.messages.push(`Preserve local edits: ${path}`)
          continue
        }
        conflicts.push(path)
        continue
      }
      await change(plan, path, incoming, local)
      touched = true
    }
    let retainedRetiredFile = false
    for (const [path, file] of Object.entries(old?.files ?? {})) {
      if (next.files[path] || !(await read(root, path))) continue
      next.files[path] = file
      retainedRetiredFile = true
      plan.messages.push(
        `Upstream no longer distributes ${path}; retained and tracked until you migrate or remove the component.`,
      )
    }
    if (retainedRetiredFile)
      next.registryDependencies = [
        ...new Set([
          ...next.registryDependencies,
          ...(old?.registryDependencies ?? []),
        ]),
      ].sort()
    if (touched && old) {
      const affected = Object.entries(manifest.items)
        .filter(
          ([other, v]) =>
            v.explicit && other !== id && depends(manifest, other, id),
        )
        .map(([other]) => other)
      if (affected.length)
        plan.messages.push(
          `Shared source ${id} also affects: ${affected.join(', ')}`,
        )
    }
    manifest.items[id] = next
    Object.assign(npm, item.dependencies)
    Object.assign(dev, item.devDependencies)
  }
  if (conflicts.length)
    throw new Error(
      `Local files differ from the registry. Review with tcn diff; --force overwrites these files:\n${conflicts.map((p) => `  ${p}`).join('\n')}`,
    )
  const beforePackage = json(pkg)
  for (const [name, version] of Object.entries(npm)) {
    if (pkg.dependencies?.[name]) continue
    pkg.dependencies ??= {}
    pkg.dependencies[name] = pkg.devDependencies?.[name] ?? version
    if (pkg.devDependencies?.[name]) delete pkg.devDependencies[name]
  }
  for (const [name, version] of Object.entries(dev))
    if (!pkg.dependencies?.[name] && !pkg.devDependencies?.[name]) {
      pkg.devDependencies ??= {}
      pkg.devDependencies[name] = version
    }
  const packageChanged = !beforePackage.equals(json(pkg))
  if (packageChanged) await change(plan, 'package.json', json(pkg))
  else plan.guards.set('package.json', packageBytes)
  manifest.release = registry.release
  await change(plan, '.tcn/manifest.json', json(manifest))
  plan.install = packageChanged && options.install !== false
  return plan
}
