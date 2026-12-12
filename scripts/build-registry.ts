import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { join, relative, resolve } from 'node:path'
import ts from 'typescript'
import { hash, json, portable } from '../packages/tcn/src/files.js'
import type {
  ImportLink,
  Registry,
  RegistryItem,
} from '../packages/tcn/src/types.js'
import { generateIcons } from './generate-icons.js'

const root = resolve(import.meta.dir, '..'),
  template = join(root, 'templates/starter'),
  pkg = JSON.parse(await readFile(join(root, 'package.json'), 'utf8')),
  app = JSON.parse(await readFile(join(template, 'package.json'), 'utf8'))
await generateIcons(true)
async function files(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true })
  return (
    await Promise.all(
      entries
        .filter(
          (e) =>
            ![
              'node_modules',
              'dist',
              '.git',
              '.tcn',
              'coverage',
              '.tcn-router',
              '.agents',
            ].includes(e.name),
        )
        .map((e) =>
          e.isDirectory()
            ? files(join(directory, e.name))
            : e.isFile()
              ? [join(directory, e.name)]
              : [],
        ),
    )
  ).flat()
}
const ignored = (path: string) =>
  /\.draft\.json$|\.backup\.json$|\.tmp$|(?:^|\/)\.env(?:\.|$)|\.tgz$/.test(
    path,
  )
const all = (await files(template))
  .map((p) => portable(relative(template, p)))
  .filter((p) => !ignored(p) && p !== 'bun.lock' && p !== 'tcn.json')
  .sort()
const sources = all.filter((p) =>
    /^src\/(components\/ui|lib\/ui)\/.+\.(ts|tsx)$/.test(p),
  ),
  sourceSet = new Set(sources),
  owner = new Map<string, string>(),
  items: Record<string, RegistryItem> = {}
// IDs outlive paths: a partial upgrade must keep old helpers owned by
// components still importing them, including locally customized copies.
const legacyIds: Record<string, string> = {
  'focus/focus-ring': 'focus-ring',
  'focus/roving-group': 'roving-group',
  'overlay/overlay': 'overlay',
  'overlay/backdrop': 'backdrop',
  'overlay/panel': 'overlay-panel',
  'overlay/placement': 'overlay-placement',
  'overlay/sizing': 'overlay-sizing',
  'overlay/floating': 'floating',
  'overlay/menu': 'menu',
}
for (const path of sources) {
  const iconSet = /^src\/lib\/ui\/nerd-fonts\/sets\/([a-z]+)\.ts$/.exec(
    path,
  )?.[1]
  const iconItem = iconSet
    ? `icons/${iconSet}`
    : path === 'src/lib/ui/nerd-fonts/index.ts'
      ? 'icons/all'
      : undefined
  const legacy =
    legacyIds[path.slice('src/lib/ui/'.length).replace(/\.tsx?$/, '')]
  const name = legacy
    ? `_lib/ui/${legacy}`
    : (iconItem ??
      (path.startsWith('src/components/ui/') && !path.includes('/_')
        ? (path
            .slice('src/components/ui/'.length)
            .replace(/\.tsx?$/, '')
            .split('/')[0] ?? '')
        : `_${path.slice('src/'.length).replace(/\.tsx?$/, '')}`))
  owner.set(path, name)
  items[name] ??= {
    name,
    public: !name.startsWith('_'),
    ...(iconItem ? { kind: 'icons' as const } : {}),
    revision: '',
    registryDependencies: [],
    dependencies: {},
    devDependencies: {},
    files: [],
  }
}
const options: ts.CompilerOptions = {
    baseUrl: template,
    paths: { '@/*': ['src/*'] },
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.ReactJSX,
  },
  host = ts.sys
for (const path of sources) {
  const absolute = join(template, path),
    content = await readFile(absolute, 'utf8'),
    sf = ts.createSourceFile(absolute, content, ts.ScriptTarget.Latest, true),
    id = owner.get(path),
    item = id ? items[id] : undefined
  if (!item) throw new Error(`Missing file owner: ${path}`)
  const imports: ImportLink[] = [],
    links = new Set<string>(),
    npm = new Set<string>()
  const visit = (node: ts.Node) => {
    let literal: ts.StringLiteralLike | undefined
    if (
      (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
      node.moduleSpecifier &&
      ts.isStringLiteralLike(node.moduleSpecifier)
    )
      literal = node.moduleSpecifier
    else if (
      ts.isImportTypeNode(node) &&
      ts.isLiteralTypeNode(node.argument) &&
      ts.isStringLiteralLike(node.argument.literal)
    )
      literal = node.argument.literal
    else if (
      ts.isCallExpression(node) &&
      node.expression.kind === ts.SyntaxKind.ImportKeyword &&
      node.arguments[0] &&
      ts.isStringLiteralLike(node.arguments[0])
    )
      literal = node.arguments[0]
    if (literal) {
      const name = literal.text
      if (name.startsWith('.') || name.startsWith('@/')) {
        const resolved = ts.resolveModuleName(name, absolute, options, host)
          .resolvedModule?.resolvedFileName
        if (!resolved) throw new Error(`Unresolved ${name} in ${path}`)
        const target = portable(relative(template, resolved))
        if (!sourceSet.has(target))
          throw new Error(
            `Reusable UI imports non-registry source: ${path} -> ${target}`,
          )
        imports.push({
          start: literal.getStart(sf) + 1,
          end: literal.getEnd() - 1,
          target,
          relative: name.startsWith('.'),
        })
        const dependency = owner.get(target)
        if (dependency && dependency !== id) links.add(dependency)
      } else if (name !== 'bun' && !name.startsWith('node:'))
        npm.add(
          name.startsWith('@')
            ? name.split('/').slice(0, 2).join('/')
            : (name.split('/')[0] ?? name),
        )
    }
    ts.forEachChild(node, visit)
  }
  visit(sf)
  if (path.endsWith('.tsx')) {
    npm.add('react')
    npm.add('@opentui/react')
  }
  if (path.endsWith('.tsx') || npm.has('react'))
    item.devDependencies['@types/react'] = app.devDependencies['@types/react']
  if (content.includes("from 'bun'"))
    item.devDependencies['@types/bun'] = app.devDependencies['@types/bun']
  item.files.push({ path, content, hash: hash(content), imports })
  item.registryDependencies = [
    ...new Set([...item.registryDependencies, ...links]),
  ].sort()
  for (const dep of npm) {
    const version = app.dependencies?.[dep]
    if (!version) throw new Error(`No version for ${dep} imported by ${path}`)
    item.dependencies[dep] = version
  }
}
for (const item of Object.values(items)) {
  item.files.sort((a, b) => a.path.localeCompare(b.path))
  item.revision = hash(
    JSON.stringify({
      files: item.files.map((f) => [f.path, f.hash]),
      registryDependencies: item.registryDependencies,
      dependencies: item.dependencies,
      devDependencies: item.devDependencies,
    }),
  )
}
const releaseUrl = (name: string) =>
  `https://github.com/chipguys2026/tcn/releases/download/v${pkg.version}/${name}-${pkg.version}.tgz`
const appPackage = structuredClone(app)
appPackage.dependencies['tcn-router'] = releaseUrl('tcn-router')
appPackage.devDependencies.tcn = releaseUrl('tcn')
const skillRoot = join(root, 'skills/tcn')
const skills = await Promise.all(
  (await files(skillRoot))
    .filter((p) => p.endsWith('.md'))
    .sort()
    .map(async (p) => ({
      path: portable(relative(skillRoot, p)),
      content: await readFile(p, 'utf8'),
    })),
)
const templateFiles = await Promise.all(
  all.map(async (path) => ({
    path,
    content:
      path === 'package.json'
        ? json(appPackage).toString()
        : await readFile(join(template, path), 'utf8'),
  })),
)
export const registry: Registry = {
  skills,
  version: 1,
  release: pkg.version,
  revision: hash(
    JSON.stringify({
      items,
      skills,
      template: templateFiles.map((f) => [f.path, hash(f.content)]),
    }),
  ),
  items,
  template: { files: templateFiles },
}
await mkdir(join(root, 'packages/tcn/dist'), { recursive: true })
await mkdir(join(root, 'registry'), { recursive: true })
await writeFile(join(root, 'packages/tcn/dist/registry.json'), json(registry))
await writeFile(join(root, 'registry/index.json'), json(registry))
