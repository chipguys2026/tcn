import { Component, type ErrorInfo, type PropsWithChildren } from 'react'
import { RouteContext, RouteSignal } from './context'
import type { RouteComponent, RouteErrorProps } from './types'

type BoundaryProps = PropsWithChildren<{
  notFound?: RouteComponent
  fallback?: RouteComponent<RouteErrorProps>
  resetKey: string
}>

type BoundaryState = { error: Error | null; resetKey: string }

export class RouteErrorBoundary extends Component<
  BoundaryProps,
  BoundaryState
> {
  static override contextType = RouteContext
  declare context: React.ContextType<typeof RouteContext>
  override state: BoundaryState = { error: null, resetKey: this.props.resetKey }

  static getDerivedStateFromProps(props: BoundaryProps, state: BoundaryState) {
    return props.resetKey === state.resetKey
      ? null
      : { error: null, resetKey: props.resetKey }
  }

  static getDerivedStateFromError(error: unknown) {
    return { error: error instanceof Error ? error : new Error(String(error)) }
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    if (error instanceof RouteSignal) {
      if (error.href) this.context?.store.getState().replace(error.href)
      return
    }
    console.error('Route render failed', error, info.componentStack)
  }

  private reset = () => this.setState({ error: null })

  override render() {
    if (this.state.error) {
      const { error } = this.state
      if (error instanceof RouteSignal) {
        if (error.href) return null
        const Missing = this.props.notFound
        if (!Missing) throw error
        return <Missing />
      }
      const Fallback = this.props.fallback
      if (!Fallback) throw error
      return <Fallback error={this.state.error} reset={this.reset} />
    }
    return this.props.children
  }
}
