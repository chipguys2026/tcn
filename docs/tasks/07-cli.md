# 07 — Separate CLI responsibilities

Priority: P2 · Status: Done

## Acceptance criteria

Separate source management, migration and command dispatch while preserving transactions, baselines, flags and Node compatibility.

## Verification

Argument parsing, guarded project loading and command planners are separate modules. The executable still commits one plan. The 114-test package check passed, including local modifications, dependency ownership, rollback, migration and Node CLI subprocesses.
