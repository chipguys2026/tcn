import type { PropsWithChildren } from 'react'
import { createStrictContext } from '@/lib/ui/create-context'
import { RovingGroup, useRovingItem } from '@/lib/ui/focus/roving-group'
import { Pressable } from '@/lib/ui/pressable'
import { type SelectionProps, useSelection } from '@/lib/ui/selection'
import { useComponentStyles } from '@/lib/ui/style-review'

const [Context, useGroup] = createStrictContext<{
  selected: string[]
  toggle: (value: string) => void
  disabled: boolean
}>('ToggleGroupItem')
export function ToggleGroup(
  props: PropsWithChildren<
    SelectionProps & {
      disabled?: boolean
      orientation?: 'horizontal' | 'vertical'
    }
  >,
) {
  const componentStyle = useComponentStyles('toggle-group')

  const selection = useSelection(props, true)
  return (
    <Context value={{ ...selection, disabled: props.disabled ?? false }}>
      <RovingGroup orientation={props.orientation}>
        <box
          flexDirection={props.orientation === 'vertical' ? 'column' : 'row'}
          gap={2}
          {...componentStyle('ToggleGroup', { gap: 2 }, 'box')}
        >
          {props.children}
        </box>
      </RovingGroup>
    </Context>
  )
}
export function ToggleGroupItem({
  value,
  children,
  disabled = false,
  label = value,
  focusRing,
}: PropsWithChildren<{
  value: string
  label?: string
  disabled?: boolean
  focusRing?: boolean
}>) {
  const group = useGroup()
  const inactive = disabled || group.disabled
  const roving = useRovingItem(value, inactive)
  return (
    <Pressable
      styleSource="toggle-group"
      stylePart="ToggleGroupItem"
      focusRing={focusRing}
      {...roving}
      label={label}
      disabled={inactive}
      selected={group.selected.includes(value)}
      onPress={() => group.toggle(value)}
    >
      {children ?? label}
    </Pressable>
  )
}
