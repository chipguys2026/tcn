import { spawnSync } from 'node:child_process'
import { loadConfig } from '../config.js'
import { target } from '../files.js'

export async function tooling(root: string, command: string, path?: string) {
  const { config } = await loadConfig(root)
  if (config.router?.enabled === false)
    throw new Error('Router disabled in tcn.json')
  await target(
    root,
    `${config.root ?? 'src'}/${config.router?.appDir ?? 'app'}`,
  )
  await target(root, `${config.build?.outDir ?? 'dist'}/main.js`)
  // Resolve in the consuming application. No Bun APIs in the Node CLI.
  const result = spawnSync(
    'bun',
    [
      '-e',
      `let tooling
 try { tooling=await import("tcn-router/tooling") }
 catch (cause) { throw new Error("Cannot load tcn-router/tooling; install the matching tcn-router release in this project", {cause}) }
 const {run, toolingProtocol}=tooling
 if(toolingProtocol!==1 || typeof run!=="function")throw new Error("Incompatible tcn-router; expected tooling protocol 1. Install the matching TCN release.")
 await run(...JSON.parse(process.env.TCN_TOOL_ARGS))`,
    ],
    {
      cwd: root,
      stdio: 'inherit',
      env: {
        ...process.env,
        TCN_TOOL_ARGS: JSON.stringify([command, config, path]),
      },
    },
  )
  if (result.error) throw result.error
  process.exitCode = result.status ?? 1
}
