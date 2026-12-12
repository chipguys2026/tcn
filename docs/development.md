# Development

Use Node 22 or newer and Bun 1.4.4. From the repository root:

```sh
bun install --frozen-lockfile
bun run template:install
bun run build
bun run dev
```

Edit application components in `templates/starter`. Run `bun run --cwd templates/starter dev` for application work. To test a CLI change, rebuild before running `node packages/tcn/dist/cli.js --help`. Use a disposable project, not the repository root, for `init`. After adding files to a local package, refresh starter dependencies if the file installation is stale.

| Change | Verification |
| --- | --- |
| CLI, compiler, router | `bun run check` |
| Components or renderer | `bun run template:check` and `bun run --cwd templates/starter build` |
| Icon snapshot | `bun run icons:check` |
| Template, registry, skill or packaging | `bun run pack:release` followed by `bun run smoke:release` |

Keep temporary fixture output out of Git. `bun scripts/smoke.ts --full --keep` retains the generated applications for inspection. Local packing creates archives and checksums; publication is a separate [release workflow](releasing.md).
