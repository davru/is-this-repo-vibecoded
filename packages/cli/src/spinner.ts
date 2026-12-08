const FRAMES = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏']

/** A tiny stderr spinner. Silent when stderr is not a terminal. */
export function createSpinner(stream: NodeJS.WriteStream = process.stderr) {
  const active = Boolean(stream.isTTY)
  let text = ''
  let frame = 0
  let timer: NodeJS.Timeout | undefined
  const draw = () => {
    stream.write(`\r\x1b[2K  ${FRAMES[frame++ % FRAMES.length]} ${text}`)
  }
  return {
    start(message: string) {
      text = message
      if (!active) return
      stream.write('\x1b[?25l')
      draw()
      timer = setInterval(draw, 80)
    },
    update(message: string) {
      text = message
    },
    stop() {
      if (!active) return
      clearInterval(timer)
      stream.write('\r\x1b[2K\x1b[?25h')
    },
  }
}
