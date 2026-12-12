# 03 — Integrate Link and restore focus

Priority: P1 · Status: Done

## Acceptance criteria

Exercise mixed controls, forward and reverse traversal, history restoration, traps and router-only links without introducing a router dependency in UI-only projects.

## Verification

The mixed-control headless test traverses Button → Link → Button, reverses with Shift+Tab and restores the link by stable ID on Back. Reverse traversal stays inside a trap and Forward restores its Link. Router-only traversal uses the independent fallback.
