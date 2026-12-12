# 11 — Verify the integrated release candidate

Priority: P2 · Status: Local checks passed; external verification pending

## Acceptance criteria

Run package, starter, icon, migration and archive checks. Record terminal observations and distinguish local, manual and hosted platform results.

## Local results — Linux, Bun 1.4.4

| Check | Evidence |
| --- | --- |
| `bun run check` | Types, lint, build and 115 tests passed. |
| `bun run template:check` | Types, lint and 303 headless tests passed. Some suites emitted React `act` warnings. |
| `bun run icons:check` | 10,995 names across 17 sets matched. |
| `bun run --cwd templates/starter build` | Six routes compiled to the production entry. |
| `bun run pack:release` and `bun run smoke:release` | Both 0.4.0 archives were built. Standalone checks and build, embedded host checks before and after integration, TUI build with host imports, custom alias lint and diff, and UI-only typechecks passed. |
| 0.3.0 → 0.4.0 migration | After `tcn migrate` and `tcn add --all`, unchanged callers produced 43 TypeScript errors. After applying the [icon migration](../migration.md#icon-props) to application code, retained helpers and tests, typecheck and all 335 tests passed. This fixture kept its existing router. |
| Pseudo-terminal | Production Home rendered at 100×30. Enter opened the 51-family Gallery. After resize to 64×18 and Tab, Ctrl+C exited with status 0. Independent router startup and shutdown also passed; see [task 04](04-routing.md). |

## Remaining verification

- [ ] Confirm the Windows packed smoke job on the candidate revision in hosted CI.
- [ ] Review actual glyph rendering, focus visibility, clipping and mouse behavior in a terminal with a Nerd Font. Record the platform, font and terminal. Pseudo-terminal output does not verify rasterization.
