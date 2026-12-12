# 01 — Isolate embedded TypeScript

Priority: P0 · Status: Done

## Acceptance criteria

Keep host checks working after embedding and resolve both host and TUI aliases. Preserve existing configuration, scripts and source. Verify JSONC and custom roots.

## Verification

A JSONC regression covers comments, inherited paths, existing exclusions and a dry plan. The guarded transaction appends an exclusion only when host discovery reaches TUI source.
