# State management

Start with the component that needs the value. Keep a tentative input, disclosure or one-screen filter in React state. A controlled control requests changes through its callback; the parent may decline them. Do not synchronize a second copy of a controlled prop using effects.

Use Context for a value scoped to a subtree, such as theme, focus or a particular editor session. Two independent editors should not share a module-level draft. Provide a store per editor if many descendants need independent subscriptions.

For filters shared across a feature, create `src/features/users/stores/users.store.ts`:

```ts
import { create } from 'zustand'

type State = { activeOnly: boolean; toggle: () => void }
export const useUsers = create<State>((set) => ({
  activeOnly: false,
  toggle: () => set((state) => ({ activeOnly: !state.activeOnly })),
}))
```

Subscribe with `useUsers(state => state.activeOnly)` and select the action separately. Promote a store to `src/stores/` only when features share ownership. Keep server data in its query cache. Use search parameters for filters that must survive a deep link. See [features](features.md) and [routing](routing.md).
