import { destination } from '../config.js'
import { change, hash, json, parse, read } from '../files.js'
import { project, sameSource } from '../project.js'
import { palettePath, paletteSource } from '../theme/preset.js'
import type { Options, Registry } from '../types.js'
import { manageSkills } from './skills.js'

export async function planExtra(
  root: string,
  registry: Registry,
  command: string,
  action: string,
  options: Options,
) {
  const { config, plan, manifest } = await project(root, registry)
  if (command === 'skills') {
    await manageSkills(plan, registry, action)
    return plan
  }
  if (action !== 'apply' || !options.preset)
    throw new Error('Expected theme apply --preset <code>')
  if (config.version !== 2)
    throw new Error('Migrate tcn.json to version 2 before using theme apply')
  const preset = options.preset,
    source = paletteSource(preset),
    path = destination(palettePath, config)
  const current = await read(root, path)
  const owner = Object.values(manifest.items).find((item) => item.files[path])
  const file = owner?.files[path]
  if (
    current &&
    !sameSource(current, source) &&
    (!file || !sameSource(current, file.base)) &&
    !options.force
  )
    throw new Error(
      `Local palette edits: ${path}. Review before using --force.`,
    )
  if (file) {
    file.base = source
    file.hash = hash(source)
    await change(plan, path, Buffer.from(source), current)
    await change(plan, '.tcn/manifest.json', json(manifest))
  } else if (current)
    throw new Error('Untracked palette: install or migrate your UI first')
  else plan.messages.push('Palette saved for the next component installation.')
  const raw = parse<Record<string, unknown>>(
    plan.guards.get('tcn.json') ?? null,
    'tcn.json',
  )
  await change(plan, 'tcn.json', json({ ...raw, theme: { preset } }))
  return plan
}
