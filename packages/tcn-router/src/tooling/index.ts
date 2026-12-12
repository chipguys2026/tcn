import { pathToFileURL } from 'node:url'
import { startDev } from './dev'
import { generate, project } from './project'

export { generate, startDev }
// Increment when run(command, config, path) changes incompatibly.
export const toolingProtocol = 1

export async function run(
  command: string,
  config: Parameters<typeof project>[1],
  path?: string,
) {
  const cwd = process.cwd()
  if (path) process.env.TCN_INITIAL_PATH = path
  if (command === 'start') {
    await import(pathToFileURL(project(cwd, config).production).href)
    return
  }
  if (command === 'dev') {
    const dev = await startDev(cwd, console, config)
    process.once('SIGINT', () => void dev.stop())
    process.once('SIGTERM', () => void dev.stop())
    return
  }
  const { entry, outDir, count } = await generate(cwd, config)
  console.log(`Routes: ${count}`)
  if (command === 'typegen') return
  if (command !== 'build') throw new Error(`Unknown command: ${command}`)
  const tsconfig = `${config?.root ?? 'src'}/tsconfig.json`
  const scope = (await Bun.file(tsconfig).exists()) ? ['-p', tsconfig] : []
  const tsc = Bun.spawn(
    [process.execPath, 'x', '--no-install', 'tsc', '--noEmit', ...scope],
    { cwd, stdout: 'inherit', stderr: 'inherit' },
  )
  if ((await tsc.exited) !== 0) throw new Error('Typecheck failed')
  const result = await Bun.build({
    entrypoints: [entry],
    outdir: outDir,
    naming: { entry: 'main.js' },
    target: 'bun',
    format: 'esm',
    sourcemap: 'external',
    external: ['@opentui/*', 'react', 'react/*', 'zustand', 'zustand/*'],
  })
  if (!result.success)
    throw new AggregateError(result.logs, 'Application build failed')
  console.log(`Built ${outDir}/main.js`)
}
