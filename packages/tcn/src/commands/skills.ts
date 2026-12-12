import { change, hash, json, parse, read, safeRelative } from '../files.js'
import type { Plan, Registry } from '../types.js'

const directory = '.agents/skills/tcn/'
const metadata = '.tcn/skills.json'
type Inventory = { release: string; files: Record<string, string> }
export async function manageSkills(
  plan: Plan,
  registry: Registry,
  action: string,
) {
  if (!['add', 'update', 'remove'].includes(action))
    throw new Error('Expected skills add, update or remove')
  const bytes = await read(plan.root, metadata)
  plan.guards.set(metadata, bytes)
  if (action === 'update' && !bytes) throw new Error('Run tcn skills add first')
  const old = bytes ? parse<Inventory>(bytes, metadata).files : {}
  const files: Record<string, string> = {}
  for (const { path, content } of registry.skills ?? []) {
    const dest = directory + safeRelative(path)
    if (action === 'remove') continue
    const before = await read(plan.root, dest)
    const after = Buffer.from(content)
    if (
      before &&
      !after.equals(before) &&
      (action === 'add' || hash(before) !== old[path])
    )
      throw new Error(`Preserve local skill: ${dest}`)
    files[path] = hash(after)
    plan.guards.set(dest, before)
    await change(plan, dest, after, before)
  }
  for (const [path, digest] of Object.entries(old)) {
    if (files[path]) continue
    const dest = directory + safeRelative(path)
    const before = await read(plan.root, dest)
    if (before && hash(before) !== digest)
      throw new Error(`Preserve local skill: ${dest}`)
    await change(plan, dest, null, before)
  }
  await change(
    plan,
    metadata,
    action === 'remove' ? null : json({ release: registry.release, files }),
    bytes,
  )
}
