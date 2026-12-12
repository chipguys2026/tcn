import { join, relative, resolve } from 'node:path'
import {
  createFilesMatcher,
  createPathsMatcher,
  parseTsconfig,
} from 'get-tsconfig'
import {
  applyEdits,
  modify,
  type ParseError,
  parse,
} from 'jsonc-parser/lib/esm/main.js'
import { change, portable, read } from '../files.js'
import type { Plan } from '../types.js'

// A nested tsconfig does not stop the host's include patterns from finding TSX.
// Make the exclusion part of the same guarded transaction as the new source.
export async function embeddedPaths(plan: Plan, root: string, alias: string) {
  const paths: Record<string, string[]> = { [`${alias}/*`]: ['./*'] }
  const name = 'tsconfig.json'
  const bytes = await read(plan.root, name)
  plan.guards.set(name, bytes)
  if (!bytes) return paths
  const text = bytes.toString('utf8')
  const errors: ParseError[] = []
  const raw = parse(text, errors, { allowTrailingComma: true })
  if (errors.length || !raw || Array.isArray(raw) || typeof raw !== 'object')
    throw new Error('Invalid host tsconfig.json')
  const path = join(plan.root, name)
  const config = parseTsconfig(path)
  const source = resolve(plan.root, root)
  const matches = createFilesMatcher({ path, config })
  if (
    matches(join(source, 'app/page.tsx')) ||
    matches(join(source, 'lib/ui/styles.ts'))
  ) {
    const format = {
      insertSpaces: true,
      tabSize: 2,
      eol: text.includes('\r\n') ? '\r\n' : '\n',
    }
    const edits = Array.isArray(raw.exclude)
      ? modify(text, ['exclude', -1], root, { formattingOptions: format })
      : modify(text, ['exclude'], [...(config.exclude ?? []), root], {
          formattingOptions: format,
        })
    await change(plan, name, Buffer.from(applyEdits(text, edits)), bytes)
    plan.messages.push(
      `Exclude ${root} from host TypeScript discovery; use ${root}/tsconfig.json for the TUI.`,
    )
  }
  // Resolve inherited paths against the config that declared them, then rebase
  // them for the nested project without inheriting host JSX or emit settings.
  const match = createPathsMatcher({ path, config })
  for (const [key, targets] of Object.entries(
    config.compilerOptions?.paths ?? {},
  )) {
    if (key in paths)
      throw new Error(`Host already uses ${key}. Choose a distinct --alias.`)
    const resolved = match?.(key)?.slice(0, targets.length)
    if (resolved?.length)
      paths[key] = resolved.map(
        (file) => portable(relative(source, file)) || '.',
      )
  }
  return paths
}
