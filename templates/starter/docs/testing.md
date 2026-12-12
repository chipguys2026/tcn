# Testing an application change

Run `bun run routes:generate` after moving pages. During development run focused tests such as `bun test tests/components/button.test.tsx`. Before handing off run `bun run check` and `bun run build`.

## Headless interaction

Use `testRender` from `@opentui/react/test-utils` with an explicit terminal size. Wrap controls in the same theme and focus providers as the screen. Render a frame, perform input in React `act`, then inspect the focused ID, captured frame and callback count. Destroy the renderer in a `finally` block. See `tests/runtime/link-focus.test.tsx` for a local navigation store and mixed Tab order.

Cover Tab and reverse traversal, disabled and read-only states, controlled rejection, keyboard activation, mouse release after dragging, and overlay focus restoration as appropriate. Repeat layout-sensitive assertions at narrow widths and in both themes. Prefer visible outcomes over private hook state.

## Terminal review

Run `bun run start` after building. Resize the terminal, follow a link, navigate back and check scrolling and clipping. Verify icon widths with the intended font and confirm Ctrl+C returns to the shell. Report terminal, font and platform separately from headless checks; captured cells cannot establish glyph rendering.
