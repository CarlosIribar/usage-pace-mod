import type { ClientModule } from 'claude-code'

type Props = {
  color: string
  width: number
  filled: number
  markAt: number
}

/** The pace mark's width, in cells. */
const MARK_WIDTH = 0.2

/**
 * The little bar floating above the message box: spent cells solid, today's
 * pace mark a thin dark line, what is left dotted. A press anywhere on it
 * tells the hooks module, which answers with the full figures.
 */
const Chip: ClientModule<Props> = (props, surface) => {
  const { Box, Text } = surface.elements
  surface.onPointer(e => {
    if (e.type === 'down') surface.post({ type: 'click' })
  })

  const cells = Array.from({ length: props.width }, (_, i) =>
    i < props.filled ? <Text color={props.color}>█</Text> : <Text color={props.color}>░</Text>,
  )

  // The pace mark is a thin line laid over the cells at its exact place, so it
  // takes no cell of its own and leaves no blank beside it. Centered on the
  // spot, kept inside the bar at both ends.
  const left = Math.max(0, Math.min(props.width - MARK_WIDTH, props.markAt - MARK_WIDTH / 2))

  return (
    <Box width={props.width}>
      {cells}
      <Box position="absolute" top={0} left={left} width={MARK_WIDTH} height={1} backgroundColor="text" />
    </Box>
  )
}

export default Chip
