import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { basename, dirname, join, relative, resolve } from 'node:path'
import { assertArchiveEntries, readArtifact } from './lib/artifact.js'

async function main() {
  const args = process.argv.slice(2),
    offline = args.includes('--offline'),
    full = args.includes('--full'),
    keep = args.includes('--keep'),
    directoryArg = args.indexOf('--directory'),
    root = resolve(import.meta.dir, '..'),
    directory =
      directoryArg >= 0
        ? resolve(args[directoryArg + 1] ?? '')
        : join(root, 'artifacts/release')
  const { info } = await readArtifact(directory),
    parent = join(root, '.verification')
  await mkdir(parent, { recursive: true })
  const working = await mkdtemp(join(parent, 'packed-smoke-'))
  if (
    dirname(working) !== parent ||
    !basename(working).startsWith('packed-smoke-')
  )
    throw new Error('Unsafe smoke cleanup target')
  function run(command: string[], cwd = working) {
    const result = Bun.spawnSync(command, {
      cwd,
      stdout: 'inherit',
      stderr: 'inherit',
      stdin: 'ignore',
    })
    if (result.exitCode !== 0)
      throw new Error(
        `Smoke command failed: ${command.join(' ')} (${result.exitCode})`,
      )
  }
  try {
    const archive = relative(working, join(directory, info.file)).replaceAll(
        '\\',
        '/',
      ),
      listing = Bun.spawnSync(['tar', '-tzf', info.file], {
        cwd: directory,
        stdout: 'pipe',
        stderr: 'pipe',
      })
    if (listing.exitCode !== 0) throw new Error(listing.stderr.toString())
    assertArchiveEntries(listing.stdout.toString().trim().split(/\r?\n/))
    run(['tar', '-xzf', archive])
    const cli = join(working, 'package/dist/cli.js'),
      version = Bun.spawnSync(['node', cli, '--version'], {
        stdout: 'pipe',
        stderr: 'pipe',
      })
    if (
      version.exitCode !== 0 ||
      version.stdout.toString().trim() !== info.version
    )
      throw new Error('Packed CLI version mismatch')
    run(['node', cli, 'init', 'app', '--no-install'])
    const app = join(working, 'app'),
      pkg = JSON.parse(await readFile(join(app, 'package.json'), 'utf8')) as {
        dependencies?: Record<string, string>
      }
    if (pkg.dependencies?.tcn)
      throw new Error('Generated app must not depend on tcn')
    run(['node', cli, 'add', 'button', '--cwd', app, '--no-install'])
    run(['node', cli, 'diff', 'button', '--cwd', app])
    const m = JSON.parse(
      await readFile(join(app, '.tcn/manifest.json'), 'utf8'),
    ) as { items: Record<string, { explicit: boolean }> }
    if (
      Object.entries(m.items).filter(
        ([id, item]) => item.explicit && !id.startsWith('icons/'),
      ).length !== info.components
    )
      throw new Error('Generated component tracking is incomplete')
    if (full) {
      const embedded = join(working, 'host')
      await mkdir(join(embedded, 'src/api'), { recursive: true })
      await writeFile(
        join(embedded, 'package.json'),
        JSON.stringify({
          name: 'host',
          private: true,
          scripts: { dev: 'echo host', check: 'tsc --noEmit' },
          devDependencies: { typescript: '^5.9.3' },
        }),
      )
      await writeFile(
        join(embedded, 'src/api/users.ts'),
        'export const getUsers=()=>["Ada"]',
      )
      await writeFile(
        join(embedded, 'src/index.ts'),
        `export {getUsers} from '@/api/users'`,
      )
      await writeFile(
        join(embedded, 'tsconfig.json'),
        JSON.stringify({
          compilerOptions: {
            module: 'preserve',
            target: 'ESNext',
            strict: true,
            skipLibCheck: true,
            jsx: 'react-jsx',
            paths: { '@/*': ['./src/*'] },
          },
          include: ['src'],
          exclude: ['src/archive'],
        }),
      )
      run(
        [process.execPath, 'install', ...(offline ? ['--offline'] : [])],
        embedded,
      )
      run([process.execPath, 'run', 'check'], embedded)
      run([
        'node',
        cli,
        'init',
        'host',
        '--root',
        'src/tui',
        '--alias',
        '@tui',
        '--no-install',
      ])
      const configPath = join(embedded, 'tcn.json')
      const config = JSON.parse(await readFile(configPath, 'utf8'))
      const hostConfig = JSON.parse(
        await readFile(join(embedded, 'tsconfig.json'), 'utf8'),
      )
      if (
        config.build.outDir !== 'dist/tui' ||
        !hostConfig.exclude.includes('src/archive') ||
        !hostConfig.exclude.includes('src/tui')
      )
        throw new Error('Incorrect embedded configuration')
      await writeFile(
        join(embedded, 'src/tui/app/page.tsx'),
        `
        import {getUsers} from '@/api/users'
        import {Button} from '@tui/components/ui/button'
        export default function Home(){ return <Button>{getUsers().join(', ')}</Button> }
      `,
      )
      config.build.outDir = 'output/terminal'
      await writeFile(
        join(embedded, 'src/tui/typed-probe.tsx'),
        `
        import {push, useRouter} from 'tcn-router/navigation'
        import Link from 'tcn-router/link'
        export function Probe(){
          const router = useRouter()
          push('/gallery/button?from=/home')
          // @ts-expect-error Missing dynamic segment
          push('/gallery/')
          // @ts-expect-error Extra dynamic segment
          router.replace('/gallery/button/extra')
          // @ts-expect-error Link follows the same path rules
          return <Link href="/gallery/button/extra">Bad</Link>
        }
      `,
      )
      await writeFile(configPath, JSON.stringify(config))
      const custom = join(working, 'custom')
      const ui = join(working, 'ui')
      run([
        'node',
        cli,
        'init',
        'custom',
        '--root',
        'src/tui',
        '--alias',
        '@tui',
        '--preset',
        'b1YnVEjCC',
        '--no-install',
      ])
      run(['node', cli, 'init', 'ui', '--no-router', '--no-install'])
      for (const cwd of [app, embedded, custom, ui]) {
        const path = join(cwd, 'package.json')
        const pkg = JSON.parse(await readFile(path, 'utf8'))
        if (cwd === embedded && pkg.scripts.dev !== 'echo host')
          throw new Error('Overwrote host script')
        for (const [section, name, file] of [
          ['dependencies', 'tcn-router', info.router.file],
          ['devDependencies', 'tcn', info.file],
        ] as const) {
          if (cwd === ui && name === 'tcn-router') {
            if (pkg[section][name])
              throw new Error('UI-only project depends on the router')
            continue
          }
          if (
            pkg[section][name] !==
            `https://github.com/chipguys2026/tcn/releases/download/${info.tag}/${file}`
          )
            throw new Error(`Invalid release URL for ${name}`)
          pkg[section][name] =
            `file:${relative(cwd, join(directory, file)).replaceAll('\\', '/')}`
        }
        await writeFile(path, `${JSON.stringify(pkg, null, 2)}\n`)
        run(
          [process.execPath, 'install', ...(offline ? ['--offline'] : [])],
          cwd,
        )
        if (cwd === ui) {
          run([process.execPath, 'run', 'typecheck'], cwd)
          run(['node', cli, 'add', 'button', '--no-install'], cwd)
          run([process.execPath, 'run', 'typecheck'], cwd)
          continue
        }
        if (cwd === custom) {
          run([process.execPath, 'run', 'typecheck'], cwd)
          run([process.execPath, 'run', 'lint'], cwd)
          const diff = Bun.spawnSync(['node', cli, 'diff'], { cwd })
          if (
            diff.exitCode !== 0 ||
            !diff.stdout.toString().startsWith('No differences')
          )
            throw new Error('Custom scaffold differs from registry')
          continue
        }
        run([process.execPath, 'run', 'check'], cwd)
        run([process.execPath, 'run', cwd === app ? 'build' : 'build:tui'], cwd)
        if (
          !(await Bun.file(
            join(cwd, cwd === app ? 'dist' : config.build.outDir, 'main.js'),
          ).exists())
        )
          throw new Error('Application output missing')
      }
    }
    console.log(
      `Packed smoke passed: ${info.file}${full ? ' (app checks and build included)' : ''}`,
    )
  } finally {
    if (!keep) {
      await rm(working, {
        recursive: true,
        force: true,
        maxRetries: 5,
        retryDelay: 100,
      })
    } else console.log(`Kept smoke app at ${working}`)
  }
}
if (import.meta.main)
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : String(error))
    process.exitCode = 1
  })
