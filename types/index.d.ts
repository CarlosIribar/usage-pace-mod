export type UsageSnapshot =
  | { status: 'ok'; spent: number; limit: number; at: number }
  | { status: 'error'; reason: string; at: number }

declare module 'claude-code' {
  interface PluginState {
    'usage-pace': { snapshot: Shaped<UsageSnapshot | null> }
  }
}
