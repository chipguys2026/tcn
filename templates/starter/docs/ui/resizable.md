# Resizable

Split a screen into panels with keyboard-accessible, draggable dividers.

[Source](../../src/components/ui/resizable.tsx) · [Defaults](../../src/lib/ui/styles.ts) · Gallery: `/gallery/resizable`

## Usage

```tsx
import {
  ResizablePanelGroup,
  ResizablePanel,
  ResizableHandle,
} from '@/components/ui/resizable'

<ResizablePanelGroup orientation="horizontal" height={12}>
  <ResizablePanel defaultSize={30} minSize={15} maxSize={60}>
    <text>Navigation</text>
  </ResizablePanel>
  <ResizableHandle withHandle label="Resize navigation" />
  <ResizablePanel minSize={20}>
    <text>Workspace</text>
  </ResizablePanel>
</ResizablePanelGroup>
```

## API and behavior

| Component | Contract |
| --- | --- |
| ResizablePanelGroup | orientation horizontal/vertical; width=100%; height=10 (cells or percentage); disabled=false |
| Controlled layout | `layout: number[]`, `onLayoutChange`; or initial `defaultLayout` |
| ResizablePanel | Children; optional id/defaultSize/minSize/maxSize |
| ResizableHandle | Optional id/label; disabled=false, autoFocus=false, withHandle=false, focusRing=true |

## Panel sizes

Sizes and layout arrays are **percentages of available panel space**, excluding handles and group gaps. Panels without a default size share the remaining space. Minimum and maximum sizes default to 0 and 100. The layout preserves a total of 100%; conflicting constraints are adjusted to fit the group.

Children must directly alternate Panel, Handle, Panel. A single panel is valid; opaque wrappers/fragments or misplaced handles throw a descriptive error. Nest another complete PanelGroup inside a panel for nested splits. Each group has isolated state. Panels clip their overflow and zero-percent panels are hidden; put a ScrollArea inside a panel for scrolling.

## Interaction

Focus a divider with Tab. Left/Right resize horizontal groups by one cell; Up/Down resize vertical groups. Hold Shift to resize by ten cells. Home/End reach the permitted limits. Drag a divider to resize its two adjacent panels while preserving their combined space. In controlled mode, apply the layout change callback to accept a resize. Disabled handles cannot receive focus or resize panels.

Set `withHandle` to show a centered bidirectional arrow on a divider. Without it, the divider is a plain line. In either case the handle occupies one cell across its resizing axis.

Set `focusRing={false}` to hide the outer ring while keeping the divider's focused color and keyboard resizing.

Persist layout in your application through the controlled layout API. See [styling](../styling.md) for appearance changes.
