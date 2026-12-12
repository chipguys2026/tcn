import { resolve } from 'node:path'
import type { Options } from './types.js'

const help = `TCN — source-owned React + OpenTUI components

Usage:
  tcn migrate                         Convert a compatible v1 configuration to v2
  tcn dev | build | start | typegen   Use project-local tcn-router
  tcn theme apply --preset <code>     Apply shadcn colors
  tcn skills add | update | remove    Manage project skill
  tcn init [directory]       Create a starter, or configure an existing project
  tcn add <components...>    Add components and required source dependencies
  tcn remove <components...> Remove unused managed source
  tcn diff [components...]   Compare local source with the bundled registry
  tcn list                  List available component families
  tcn list --icons          List available Nerd Fonts sets
  tcn add icons/fa          Install an icon set (or icons/all for every set)

Options:
  --root <path>             Source root; use src/tui to embed
  --alias <prefix>          Import alias
  --preset <code>           shadcn preset (default b27GcrRo)
  --no-skills               Skip project skill
  --no-router               UI-only setup
  --path <href>             Initial route for dev/start
  --cwd, -c <directory>      Project directory (default: current directory)
  --all, -a                 Select all public components (add/remove/diff)
  --force, -f               Overwrite modified source; never bypass dependencies
  --dry-run                 Show the complete file plan without writing/installing
  --no-install              Update files/package.json without running bun install
  --help, -h                Show help
  --version, -v             Show bundled release

The CLI runs on Node >=22 or Bun. Generated OpenTUI applications require Bun.
`
export function parseArguments(args: string[]) {
  if (args.includes('--help') || args.includes('-h') || !args.length) {
    console.log(help)
    return
  }
  const options: Options = {},
    positionals: string[] = []
  let path: string | undefined
  let cwd = process.cwd(),
    all = false,
    listIcons = false,
    version = false
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]
    if (arg === '--cwd' || arg === '-c') {
      const value = args[++i]
      if (!value || value.startsWith('-'))
        throw new Error('--cwd requires a directory')
      cwd = resolve(value)
    } else if (
      arg === '--root' ||
      arg === '--alias' ||
      arg === '--preset' ||
      arg === '--path'
    ) {
      const v = args[++i]
      if (!v || v.startsWith('-')) throw new Error(`${arg} requires a value`)
      if (arg === '--path') path = v
      else if (arg === '--root') options.root = v
      else if (arg === '--alias') options.alias = v
      else options.preset = v
    } else if (arg === '--no-skills') options.skills = false
    else if (arg === '--no-router') options.router = false
    else if (arg === '--force' || arg === '-f') options.force = true
    else if (arg === '--dry-run') options.dryRun = true
    else if (arg === '--no-install') options.install = false
    else if (arg === '--all' || arg === '-a') all = true
    else if (arg === '--icons') listIcons = true
    else if (arg === '--version' || arg === '-v') version = true
    else if (arg?.startsWith('-')) throw new Error(`Unknown option: ${arg}`)
    else if (arg) positionals.push(arg)
  }
  const [command, ...requested] = positionals
  if (
    command !== 'init' &&
    (options.root ||
      options.alias ||
      options.skills === false ||
      options.router === false)
  )
    throw new Error('Layout and setup flags require init')
  if (options.preset && command !== 'init' && command !== 'theme')
    throw new Error('--preset requires init or theme apply')
  return { command, requested, options, path, cwd, all, listIcons, version }
}
