import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { UsageSnapshot } from '../types'
import { describe } from './pace'

const snapshot = atom({ plugin: 'usage-pace', key: 'snapshot' } as const, null, {
  shape: 'snapshot-1',
})

const BAR = 8
const MIN_GAP_MS = 10_000
// The desktop's gutter starts a little past the message box's visible edge;
// this pulls the bar's right end back onto it. In cells, fractions allowed.
const ALIGN_RIGHT = 1.25
// Rows of air between the bar and the message box's top edge.
const GAP_ABOVE = 0.4
// Picks up spend from other sessions and keeps an idle session current.
const POLL_MS = 5 * 60_000

async function fetchUsage($: EngineInterface): Promise<UsageSnapshot> {
  const at = await $.clock.now()
  try {
    const res = await $.mcp.call('ccd_session_mgmt', 'get_usage', {})
    if (res.isError) return { status: 'error', reason: 'get_usage failed', at }
    let data: any = res.structuredContent
    if (!data) {
      const text = res.content.find((b: any) => b.type === 'text')?.text
      data = text ? JSON.parse(text) : null
    }
    const extra = data?.plan?.extraUsage
    if (!extra?.enabled) return { status: 'error', reason: 'extra usage off', at }
    const spent = Number.parseFloat(extra.spent)
    const limit = Number.parseFloat(extra.monthlyLimit)
    if (!Number.isFinite(spent) || !Number.isFinite(limit) || limit <= 0) {
      return { status: 'error', reason: 'unreadable figures', at }
    }
    return { status: 'ok', spent, limit, at }
  } catch (err) {
    return { status: 'error', reason: String((err as Error)?.message ?? err).slice(0, 80), at }
  }
}

let isFetching = false
let poller: { cancel: () => void } | null = null

async function refresh($: EngineInterface, force = false): Promise<void> {
  const current = await read($, snapshot)
  const now = await $.clock.now()
  if (isFetching || (!force && current && now - current.at < MIN_GAP_MS)) return
  isFetching = true
  try {
    const next = await fetchUsage($)
    await update($, snapshot, () => next)
  } finally {
    isFetching = false
  }
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await refresh($, true).catch(() => {})
    // A reload stops the old timer and runs session.start again, so one
    // poller lives at a time; cancel guards a second start in the same copy.
    poller?.cancel()
    poller = $.clock.every(POLL_MS, () => {
      refresh($).catch(() => {})
    })
    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    await refresh($).catch(() => {})
    return next(e)
  })

  // A press on the chip: show the full figures.
  on('ui.message', async ($, e, next) => {
    if (e.element !== 'chip') return next(e)
    await refresh($, true).catch(() => {})
    const snap = await read($, snapshot)
    if (!snap) return next(e)
    if (snap.status === 'error') {
      $.ui.toast(`Usage · no data (${snap.reason})`)
    } else {
      const chip = describe(snap.spent, snap.limit, new Date(await $.clock.now()), BAR)
      $.ui.toast(chip.detail)
    }
    return next(e)
  })

  on('ui.render', { component: 'BesidePrompt' }, async ($, e, next) => {
    const snap = await read($, snapshot)
    if (e.surface !== 'terminal' && e.surface !== 'desktop') return next(e)
    // The cell takes no room in the gutter; the bar floats above the message
    // box instead, right-aligned with its edge, so it needs float room only.
    // No figures (get_usage failed, extra usage off, unreadable): draw nothing
    // rather than an empty bar that reads like $0 spent.
    if (!snap || snap.status === 'error') return next(e)
    if (e.props.floatColumns < BAR || e.props.floatRows < 1) return next(e)
    const { Box, Client } = $.ui.resolve(e)

    const chip = describe(snap.spent, snap.limit, new Date(await $.clock.now()), BAR)
    const props = { color: chip.color, width: BAR, filled: chip.filled, markAt: chip.markAt }

    return (
      <Box width={0}>
        <Box
          position="absolute"
          anchor="above"
          bottom={GAP_ABOVE}
          right={ALIGN_RIGHT}
          width={BAR}
        >
          <Client key="chip" module="./chip.tsx" props={props} />
        </Box>
      </Box>
    )
  })
}
