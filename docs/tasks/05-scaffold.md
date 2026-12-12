# 05 — Make generated projects pass their own checks

Priority: P1 · Status: Done

## Acceptance criteria

Verify custom aliases with lint, typecheck and diff. A fresh UI-only project must typecheck before and after installing a control.

## Verification

A packed project with src/tui, @tui and b1YnVEjCC passed lint, typecheck and a clean registry diff. A router-free project passed typecheck before and after adding Button.
