import {
  appendFile,
  chmod,
  copyFile,
  readFile,
  realpath,
  writeFile,
} from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { registry } from './build-registry.js'

const root = resolve(import.meta.dir, '..')
await copyFile(
  join(root, 'packages/tcn/schemas/tcn.schema.json'),
  join(root, 'packages/tcn/dist/tcn.schema.json'),
)
const build = await Bun.build({
  entrypoints: [join(root, 'packages/tcn/src/index.ts')],
  outdir: join(root, 'packages/tcn/dist'),
  naming: 'cli.js',
  target: 'node',
  format: 'esm',
  minify: false,
  banner: '#!/usr/bin/env node',
})
if (!build.success) throw new AggregateError(build.logs, 'CLI build failed')
await chmod(join(root, 'packages/tcn/dist/cli.js'), 0o755)
await writeFile(
  join(root, 'packages/tcn/dist/THIRD_PARTY_NOTICES.md'),
  `# Third-party notices\n\nshadcn preset tables and theme values (shadcn-ui/ui c666d3c):\n${await readFile(join(root, 'packages/tcn/src/theme/LICENSE.shadcn'), 'utf8')}\nCulori:\n${await readFile(join(root, 'node_modules/culori/LICENSE'), 'utf8')}\nThe CLI bundles jsdiff (diff), BSD-3-Clause:\n\n${await readFile(join(root, 'node_modules/diff/LICENSE'), 'utf8')}\n\nNerd Fonts glyph mapping data v3.5.1 (no font binaries):\n\n${await readFile(join(root, 'registry/nerd-fonts/LICENSE'), 'utf8')}`,
)
const tsconfigPackage = await realpath(join(root, 'node_modules/get-tsconfig'))
for (const [name, path] of [
  ['get-tsconfig', join(tsconfigPackage, 'LICENSE')],
  ['resolve-pkg-maps', join(tsconfigPackage, '../resolve-pkg-maps/LICENSE')],
  ['jsonc-parser', join(root, 'node_modules/jsonc-parser/LICENSE.md')],
] as const) {
  const license = await readFile(path, 'utf8')
  await appendFile(
    join(root, 'packages/tcn/dist/THIRD_PARTY_NOTICES.md'),
    `\n\n${name}:\n${license}`,
  )
}
console.log(`Built TCN ${registry.release}`)
