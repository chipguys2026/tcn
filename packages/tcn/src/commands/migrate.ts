import { validateConfig } from '../config.js'
import { change, json } from '../files.js'
import { project } from '../project.js'
import { defaultPreset } from '../theme/preset.js'
import type { Registry } from '../types.js'

export async function planMigration(
  root: string,
  registry: Registry,
  schema: string,
) {
  const { config, plan } = await project(root, registry)
  if (config.version === 2) return plan
  const parts = config.paths.ui.split('/')
  for (let n = parts.length - 1; n > 0; n--) {
    const source = parts.slice(0, n).join('/')
    if (!config.paths.lib.startsWith(`${source}/`)) continue
    const ui = config.paths.ui.slice(source.length + 1)
    const lib = config.paths.lib.slice(source.length + 1)
    const alias = config.aliases.ui.slice(0, -ui.length - 1)
    if (
      config.aliases.ui !== `${alias}/${ui}` ||
      config.aliases.lib !== `${alias}/${lib}`
    )
      continue
    const raw = {
      $schema: './.tcn/schema.json',
      version: 2,
      root: source,
      alias,
      paths: { ui, lib },
      router: { enabled: false },
      theme: { preset: defaultPreset },
    }
    validateConfig(raw)
    await change(plan, 'tcn.json', json(raw))
    await change(plan, '.tcn/schema.json', Buffer.from(schema))
    plan.messages.push(
      'Migrated configuration. Review tcn diff before upgrading installed components. Existing application scripts are preserved.',
    )
    return plan
  }
  throw new Error(
    'These independent v1 aliases have no equivalent v2 layout. Keep v1 until the imports are migrated.',
  )
}
