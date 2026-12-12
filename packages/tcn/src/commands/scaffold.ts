import { basename, posix, resolve } from 'node:path'
import { change, json, read, same } from '../files.js'
import { wrapImports } from '../registry.js'
import { defaultPreset, palettePath, paletteSource } from '../theme/preset.js'
import type { Config, Options, Plan, Registry } from '../types.js'
import { embeddedPaths } from './embedded.js'

type Package = {
  name?: string
  scripts?: Record<string, string>
  dependencies?: Record<string, string>
  devDependencies?: Record<string, string>
}

export async function scaffold(
  plan: Plan,
  registry: Registry,
  config: Config,
  options: Options,
  host?: Package,
) {
  const root = config.root ?? 'src',
    alias = config.alias ?? '@'
  const conflicts: string[] = []
  const uiOnly = config.router?.enabled === false
  if (uiOnly && !host) {
    const declaration = `${root}/opentui.d.ts`
    const before = await read(plan.root, declaration)
    if (!before)
      await change(
        plan,
        declaration,
        Buffer.from("import '@opentui/react/jsx-runtime'\n"),
        before,
      )
  }
  for (const file of registry.template.files) {
    let path = file.path,
      content = file.content
    if (
      host &&
      !path.startsWith('src/') &&
      !['tsconfig.json', 'package.json'].includes(path)
    )
      continue
    if (
      uiOnly &&
      !['tsconfig.json', 'package.json', '.gitignore'].includes(path)
    )
      continue
    if (path === 'package.json') {
      const pkg = JSON.parse(content)
      if (uiOnly) {
        delete pkg.dependencies['tcn-router']
        pkg.scripts = { typecheck: 'tsc --noEmit' }
      }
      if (host) {
        for (const key of ['dependencies', 'devDependencies'] as const) {
          for (const [name, version] of Object.entries<string>(pkg[key])) {
            if (host.dependencies?.[name] || host.devDependencies?.[name])
              continue
            host[key] ??= {}
            host[key][name] = version
          }
        }
        if (
          host.scripts &&
          (typeof host.scripts !== 'object' || Array.isArray(host.scripts))
        )
          throw new Error('Invalid host scripts')
        host.scripts ??= {}
        if (!uiOnly)
          for (const name of ['dev', 'build', 'start', 'typegen'])
            host.scripts[`${name}:tui`] ??= `tcn ${name}`
        content = json(host).toString()
      } else {
        pkg.name =
          basename(resolve(plan.root))
            .toLowerCase()
            .replace(/[^a-z0-9._-]+/g, '-')
            .replace(/^[._-]+/, '') || 'tcn-app'
        content = json(pkg).toString()
      }
    } else if (path === 'tsconfig.json') {
      const ts = JSON.parse(content)
      if (host) {
        ts.compilerOptions.paths = await embeddedPaths(plan, root, alias)
        path = `${root}/tsconfig.json`
        const parent = posix.relative(root, '.')
        ts.compilerOptions.baseUrl = '.'
        ts.include = ['**/*.ts', '**/*.tsx', `${parent}/.tcn-router/**/*.ts`]
        content = json(ts).toString()
      } else {
        content = content
          .replace('"@/*"', `"${alias}/*"`)
          .replace('"src/*"', JSON.stringify(`${root}/*`))
          .replace('"src"', JSON.stringify(root))
      }
    } else {
      if (path === palettePath)
        content = paletteSource(config.theme?.preset ?? defaultPreset)
      if (path.startsWith('src/')) path = root + path.slice(3)
      if (/\.[cm]?[jt]sx?$/.test(path)) {
        content = content
          .replaceAll("'@/", `'${alias}/`)
          .replaceAll('"@/', `"${alias}/`)
        if (file.path.startsWith('tests/'))
          content = content.replaceAll("'src/", `'${root}/`)
        if (alias !== '@') content = wrapImports(content)
      } else if (path.endsWith('.md'))
        content = content
          .replaceAll('src/', `${root}/`)
          .replaceAll('@/', `${alias}/`)
      else if (path === 'biome.json')
        content = content
          .replace('src/**', `${root}/**`)
          .replaceAll('@/**', `${alias}/**`)
    }
    const bytes = Buffer.from(content),
      before = await read(plan.root, path)
    if (
      before &&
      !same(bytes, before) &&
      !(host && path === 'package.json') &&
      (host || !options.force)
    )
      conflicts.push(path)
    await change(plan, path, bytes, before)
  }
  if (conflicts.length)
    throw new Error(`Template conflicts:\n${conflicts.join('\n')}`)
  if (host) {
    const ignore = await read(plan.root, '.gitignore')
    if (!ignore?.toString().split(/\r?\n/).includes('.tcn-router/'))
      await change(
        plan,
        '.gitignore',
        Buffer.from(
          `${ignore?.toString() ?? ''}\n.tcn-router/\n.tcn/transaction.lock\n`,
        ),
        ignore,
      )
  }
}
