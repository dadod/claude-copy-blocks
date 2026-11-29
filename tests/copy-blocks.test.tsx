import { expect, test } from 'claude-code/testing'

const LONG =
  "gh run view 46160354814 --json status,conclusion,jobs --jq '.status+\" \"+(.conclusion//\"\")+\" | \"+([.jobs[]|.name+\":\"+.status+\"/\"+(.conclusion//\"\")]|join(\", \"))'"

const PANE = {
  plugin: 'copy-blocks',
  component: 'Pane',
  requestId: 'copy-blocks',
  props: {
    title: 'Copy',
    isFocused: false,
    bodyColumns: 40,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 20 },
    view: {},
  },
} as const

test('Copy puts a long command on the clipboard as one line', async ($, on) => {
  let copied: string | undefined
  on('command.register', () => ({ value: { command: 'copy-blocks' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('turn.complete', (_, e) => ({ text: e.answer }))
  on('ui.copy', (_, e) => {
    copied = e.text
    return { value: { isCopied: true } }
  })
  on('ui.toast', () => ({ value: undefined }))

  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  await $.turn.complete({
    answer: `Run this:\n\n\`\`\`bash\n${LONG}\n\`\`\`\n\nand paste:\n\n\`\`\`text\nhello\n\`\`\`\n`,
    turnId: 't1',
    durationMs: 1,
    isAborted: false,
    reason: 'answer',
  })

  for (const surface of ['terminal', 'desktop'] as const) {
    copied = undefined
    const ui = await $.ui.mount({ ...PANE, surface })
    const first = await ui.find({ type: 'Button', key: 'copy:t1:0' })
    expect(first?.text).toBe('Copy 1')
    await ui.press({ key: 'copy:t1:0' })
    expect(copied).toBe(LONG)
    await ui.press({ key: 'copy:t1:1' })
    expect(copied).toBe('hello')
    await ui.unmount()
  }

  copied = undefined
  const ran = await $.command.run({ command: 'copy-blocks', args: '2' })
  expect(copied).toBe('hello')
  expect(ran.text).toBe('Copied 2.')
})
