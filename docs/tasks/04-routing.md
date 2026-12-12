# 04 — Validate typed routes and programmatic startup

Priority: P1 · Status: Done

## Acceptance criteria

Reject empty and extra dynamic segments, retain catch-alls, search and typed parameters, accept ./src/tui safely and test the public entry.

## Verification

Router tests cover relative roots, traversal rejection and a custom entry. Packed TypeScript probes check missing/extra segments, Link and query strings.

An independent application installed only the router archive and its peers. `start({ root: './src/tui', path: '/users/42' })` rendered `User 42` and shut down cleanly. TypeScript accepted nested catch-all paths and an omitted optional catch-all, and rejected missing required segments.
