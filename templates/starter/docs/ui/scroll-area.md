# Scroll Area

A native scroll region for overflowing content.

[Source](../../src/components/ui/scroll-area.tsx) · Gallery: `/gallery/scroll-area` · [Customization](../styling.md)

## Usage

```tsx
import { ScrollArea } from '@/components/ui/scroll-area'

<box height="100%" flexDirection="column">
  <text>Results</text>
  <ScrollArea orientation="both">
    <box width={120} height={60} flexShrink={0}>
      <text>Wide content</text>
    </box>
  </ScrollArea>
</box>
```

## API

Exports: `ScrollArea`.

| Component | Props contract |
| --- | --- |
| ScrollArea | Children; OpenTUI `width`, `height`, `minWidth`, `maxWidth`, `minHeight`, `maxHeight`, `flexGrow`, `flexShrink`, `flexBasis`; optional `orientation`, `focusable`, `focusRing`, `label` and `ref` |

### Prop types

```ts
type ScrollAreaHandle = FocusableHandle & {
  scrollTo: (position: number) => void
}
```

## State and interaction

Focus the region to scroll with arrow keys. You can also use the mouse wheel, click or drag the scrollbar, or call `scrollTo` through a ref.

## Appearance

Set `orientation` to `vertical`, `horizontal` or `both`. The default is vertical. Horizontal scrollbars use half-height block glyphs with a full row available for pointer interaction.

Default values:

| Parameter | Default |
| --- | --- |
| ScrollArea.width | `'100%'` |
| ScrollArea.height | Remaining space in a bounded column |
| ScrollArea.minWidth / minHeight | `0` |
| ScrollArea.maxWidth | The requested width, or `'100%'` with auto width or explicit flex growth |
| ScrollArea.flexGrow / flexBasis | `1` / `0` when height is omitted; `0` / `'auto'` with a height |
| ScrollArea.flexShrink | `1` |
| ScrollArea.orientation | `'vertical'` |
| ScrollArea.focusable | `true` |
| ScrollArea.label | `'Scroll area'` |

## Usage guidance

Give the parent a bounded height so the viewport can grow and shrink with the terminal. Use `height="50%"` for half the parent or `height={8} flexShrink={0}` for exactly eight rows. In an unbounded parent, supply a height or minimum height. Prevent content children from shrinking away the intended overflow. `scrollTo` targets the horizontal axis in horizontal mode and the vertical axis otherwise.
