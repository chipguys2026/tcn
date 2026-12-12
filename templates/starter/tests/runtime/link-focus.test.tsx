import { expect, test } from 'bun:test'
import { testRender } from '@opentui/react/test-utils'
import { act } from 'react'
import { createNavigationStore, Router } from 'tcn-router'
import Link from 'tcn-router/link'
import { Button } from '@/components/ui/button'
import { FocusScope } from '@/lib/ui/focus/focus-scope'

function Mixed() {
  return (
    <FocusScope>
      <Button id="one" autoFocus>
        One
      </Button>
      <Link id="next" href="/">
        Home
      </Link>
      <Button id="two">Two</Button>
    </FocusScope>
  )
}
function Home() {
  return (
    <FocusScope>
      <Link id="outside" href="/">
        Outside
      </Link>
      <FocusScope trap autoFocus>
        <Button id="inside">Inside</Button>
        <Link id="trapped" href="/">
          Trapped
        </Link>
      </FocusScope>
    </FocusScope>
  )
}
test('links share tab order with buttons and recover focus on back', async () => {
  const store = createNavigationStore('/mixed')
  const app = await testRender(
    <Router
      store={store}
      manifest={{
        root: { id: '.' },
        routes: [
          {
            path: '/mixed',
            segments: [{ kind: 'static', value: 'mixed' }],
            layers: [],
            page: Mixed,
          },
          { path: '/', segments: [], layers: [], page: Home },
        ],
      }}
    />,
    { width: 60, height: 12 },
  )
  const focused = () => app.renderer.currentFocusedRenderable?.id
  try {
    await app.renderOnce()
    expect(focused()).toBe('one')
    await act(async () => app.mockInput.pressTab())
    expect(focused()).toBe('next')
    await act(async () => app.mockInput.pressTab())
    expect(focused()).toBe('two')
    await act(async () => app.mockInput.pressTab({ shift: true }))
    expect(focused()).toBe('next')
    await act(async () => app.mockInput.pressEnter())
    expect(store.getState().pathname).toBe('/')
    expect(focused()).toBe('inside')
    await act(async () => app.mockInput.pressTab({ shift: true }))
    expect(focused()).toBe('trapped')
    await act(async () => store.getState().back())
    expect(focused()).toBe('next')
    await act(async () => store.getState().forward())
    expect(focused()).toBe('trapped')
  } finally {
    await act(async () => app.renderer.destroy())
  }
})
