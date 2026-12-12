# tcn-router

Bun filesystem router for React and OpenTUI. Install the router archive from [GitHub Releases](https://github.com/chipguys2026/tcn/releases) alongside its peers React, @opentui/react and @opentui/core. Set `jsxImportSource` to `@opentui/react`.

Create `src/app/page.tsx` with a default component and run `import { start } from 'tcn-router'; const app = await start()` in a Bun entry. Call `app.shutdown()` to unmount. For an existing renderer, render `<Router manifest={routeManifest} />` under your own React root. Generate the manifest with `await generate(process.cwd())` from `tcn-router/tooling` or `tcn typegen`. Import navigation hooks from `tcn-router/navigation` and default `Link` from `tcn-router/link`.
