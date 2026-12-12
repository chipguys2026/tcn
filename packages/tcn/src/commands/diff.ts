import { createTwoFilesPatch } from 'diff'
import { destination } from '../config.js'
import { read } from '../files.js'
import { normalizedSource, project, sameSource } from '../project.js'
import { publicItems, renderFile, resolveItems } from '../registry.js'
import type { Registry } from '../types.js'

export async function diff(
  root: string,
  registry: Registry,
  requested: string[],
) {
  const { config, manifest } = await project(root, registry),
    selected = publicItems(
      registry,
      requested.length
        ? requested
        : Object.entries(manifest.items)
            .filter(([id, i]) => i.explicit && registry.items[id]?.public)
            .map(([id]) => id),
    ),
    output: string[] = []
  for (const id of resolveItems(registry, selected))
    for (const file of registry.items[id]?.files ?? []) {
      const path = destination(file.path, config),
        local = await read(root, path),
        next = renderFile(file, config)
      if (sameSource(local, next)) continue
      const base = manifest.items[id]?.files[path]
      output.push(
        `${path}: ${local === null ? 'missing' : base && sameSource(local, base.base) ? 'unmodified locally' : 'local edits or untracked source'}; ${base && normalizedSource(next) === normalizedSource(base.base) ? 'upstream unchanged' : 'upstream differs from installed baseline'}`,
        createTwoFilesPatch(
          `a/${path}`,
          `b/${path}`,
          local?.toString('utf8') ?? '',
          next,
          'local',
          'bundled registry',
          { context: 3, stripTrailingCr: true },
        ),
      )
    }
  return output.length
    ? output.join('\n')
    : 'No differences from the bundled registry.'
}
