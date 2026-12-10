# Command

A searchable command list, optionally in a modal palette.

[Source](../../src/components/ui/command.tsx) · Gallery: `/gallery/command` · [Customization](../styling.md)

## Usage

```tsx
import {
  Command,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandItem,
  CommandGroup,
  CommandShortcut,
  CommandDialog,
  CommandSeparator,
} from '@/components/ui/command'

<Command>
  <CommandInput placeholder="Search actions" />
  <CommandList>
    <CommandEmpty />
    <CommandGroup heading="Actions">
      <CommandItem onSelect={() => run()}>Run</CommandItem>
      <CommandItem value="assistant" onSelect={() => focusAssistant()}>
        Focus Assistant
        <CommandShortcut>F7</CommandShortcut>
      </CommandItem>
    </CommandGroup>
  </CommandList>
</Command>
```

## API

Exports: `Command`, `CommandInput`, `CommandList`, `CommandEmpty`, `CommandItem`, `CommandGroup`, `CommandShortcut`, `CommandDialog`, `CommandSeparator`.

| Component | Props contract |
| --- | --- |
| Command | `PropsWithChildren<{ value?: string defaultValue?: string onValueChange?: (value: string) => void shouldFilter?: boolean loop?: boolean }>` |
| CommandInput | `{ placeholder?: string autoFocus?: boolean focusRing?: boolean value?: string onValueChange?: (value: string) => void }` |
| CommandList | `PropsWithChildren<{ height?: number }>` |
| CommandEmpty | `{ children?: string }` |
| CommandItem | `{ children: ReactNode value?: string textValue?: string keywords?: readonly string[] disabled?: boolean focusRing?: boolean onSelect?: (value: string) => void }` |
| CommandGroup | `PropsWithChildren<{ heading?: string }>` |
| CommandShortcut | `{ children: string }` |
| CommandDialog | `FloatingRootProps` |

## State and interaction

Focus stays in the search input while Up and Down change the active result. Enter invokes that result when enabled. Filtering matches every query word against item labels, values and keywords.

`focusRing` defaults to `true` for the input and items. It only affects a control that receives focus; an active result stays highlighted while the input holds focus.

The item infers its label from text in `children`, excluding `CommandShortcut`. Set `textValue` for a custom label component whose text is not passed as children, or to override the inferred label.

## Appearance

Defaults are defined in [styles.ts](../../src/lib/ui/styles.ts). Edit this local file to change appearance across your application.

Put `CommandShortcut` directly inside `CommandItem` to show a muted, right-aligned hint. The label truncates first as the row narrows. The label, gap and shortcut share the same click target. Use CommandDialog for a modal palette or embed Command directly in a screen.

Default values:

| Parameter | Default |
| --- | --- |
| Command.defaultValue | `''` |
| Command.shouldFilter | `true` |
| Command.loop | `true` |
| CommandInput.placeholder | `'Type a command...'` |
| CommandInput.autoFocus | `true` |
| CommandList.height | `8` |
| CommandEmpty.children | `'No results found.'` |
| CommandItem.textValue | Text from `children`, excluding `CommandShortcut` |
| CommandItem.value | The item label (`textValue` or inferred text) |
| CommandItem.keywords | `[]` |
| CommandItem.disabled | `false` |

## Usage guidance

Control the search text with `CommandInput`'s `value` and `onValueChange`. The root `value` identifies the active result. Register application shortcuts separately; `CommandShortcut` is display-only. To make a hint searchable, add its text to the item's `keywords`.
