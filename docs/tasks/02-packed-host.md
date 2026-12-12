# 02 — Exercise a real host in packed smoke tests

Priority: P0 · Status: Done

## Acceptance criteria

Build and typecheck an existing TypeScript host before and after integration. Import a host API in the TUI, verify custom output and retain standalone coverage.

## Verification

The packed smoke fixture checks the original host and the integrated host, then builds a page importing both @/api/users and @tui/components/ui/button into output/terminal.
