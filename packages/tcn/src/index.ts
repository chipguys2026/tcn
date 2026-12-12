import { spawnSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { parseArguments } from './arguments.js'
import { tooling } from './commands/tooling.js'
import { loadConfig, loadManifest } from './config.js'
import { commit } from './files.js'
import {
  diff,
  planAdd,
  planExtra,
  planInit,
  planMigration,
  planRemove,
} from './operations.js'
import { loadRegistry, names } from './registry.js'

async function main(args: string[]) {
  const parsed = parseArguments(args)
  if (!parsed) return
  const { command, requested, options, path, cwd, all, listIcons, version } =
    parsed
  if (
    command &&
    ['dev', 'start', 'build', 'typegen'].includes(command) &&
    !version
  ) {
    if (requested.length || options.dryRun || all)
      throw new Error(`Unexpected arguments for ${command}`)
    return tooling(cwd, command, path)
  }
  const registry = await loadRegistry()
  if (version) {
    console.log(registry.release)
    return
  }
  if (command === 'list') {
    if (requested.length || all)
      throw new Error('tcn list does not accept component arguments')
    console.log(names(registry, listIcons ? 'icons' : 'components').join('\n'))
    return
  }
  if (listIcons)
    throw new Error(
      '--icons is only supported by tcn list. Install sets with tcn add icons/<set>.',
    )
  if (
    !['init', 'add', 'remove', 'diff', 'theme', 'skills', 'migrate'].includes(
      command ?? '',
    )
  )
    throw new Error(`Unknown command: ${command}. Run tcn --help.`)
  if (command === 'init' && (all || requested.length > 1))
    throw new Error('tcn init accepts one optional directory')
  const root = command === 'init' ? resolve(cwd, requested[0] ?? '.') : cwd
  let selected = all ? names(registry) : requested
  if (command === 'remove' && all) {
    const { config } = await loadConfig(root),
      { manifest } = await loadManifest(root, config, registry.release)
    selected = Object.keys(manifest.items).filter((id) => !id.startsWith('_'))
  }
  if (command === 'diff') {
    console.log(await diff(root, registry, selected))
    return
  }
  if (
    (command === 'theme' || command === 'skills') &&
    (requested.length !== 1 || all)
  )
    throw new Error('Expected one subcommand')
  if (command === 'migrate' && (requested.length || all))
    throw new Error('tcn migrate takes no arguments')
  const plan =
    command === 'migrate'
      ? await planMigration(
          root,
          registry,
          await readFile(new URL('./tcn.schema.json', import.meta.url), 'utf8'),
        )
      : command === 'theme' || command === 'skills'
        ? await planExtra(root, registry, command, requested[0] ?? '', options)
        : command === 'init'
          ? await planInit(
              root,
              registry,
              await readFile(
                new URL('./tcn.schema.json', import.meta.url),
                'utf8',
              ),
              options,
            )
          : command === 'add'
            ? await planAdd(root, registry, selected, options)
            : await planRemove(root, registry, selected, options)
  for (const message of plan.messages) console.log(message)
  for (const change of plan.changes)
    console.log(
      `${change.after === null ? 'DELETE' : change.before === null ? 'CREATE' : 'UPDATE'} ${change.path}`,
    )
  if (options.dryRun) {
    console.log(
      `Dry run: ${plan.changes.length} file changes; no files written or packages installed.`,
    )
    return
  }
  if (plan.install) {
    const probe = spawnSync('bun', ['--version'], {
      stdio: 'ignore',
      shell: false,
    })
    if (probe.error || probe.status !== 0)
      throw new Error(
        'Bun is required to install application dependencies. Install Bun or pass --no-install. No files were changed.',
      )
  }
  await commit(plan)
  if (plan.install) {
    const result = spawnSync('bun', ['install'], {
      cwd: root,
      stdio: 'inherit',
      shell: false,
    })
    if (result.error || result.status !== 0)
      throw new Error(
        'Source files were saved, but bun install failed. Run bun install in the project to retry.',
      )
  }
  console.log(
    plan.changes.length
      ? `Done: ${plan.changes.length} file changes in ${root}`
      : 'Already up to date.',
  )
  const pkg = plan.changes.find((c) => c.path === 'package.json')
  if (command === 'init' && options.router !== false && pkg)
    console.log(
      `Next: ${options.install === false ? 'bun install, then ' : ''}bun run ${pkg.before ? 'dev:tui' : 'dev'} in ${root}`,
    )
}
main(process.argv.slice(2)).catch((error) => {
  console.error(
    `tcn: ${error instanceof Error ? error.message : String(error)}`,
  )
  process.exitCode = 1
})
