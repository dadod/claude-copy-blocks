import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import type { Block } from '../types'

const PANE = 'copy-blocks'
const KEEP = 20
const blocks = atom({ plugin: 'copy-blocks', key: 'blocks' } as const, [], {
  shape: 'blocks-1',
})

// Fenced blocks as written, without the fence lines or the final newline.
export function codeBlocks(answer: string): string[] {
  const found: string[] = []
  for (const m of answer.matchAll(/^```[^\n]*\n([\s\S]*?)^```/gm)) {
    const text = (m[1] ?? '').replace(/\n$/, '')
    if (text.trim()) found.push(text)
  }
  return found
}

// Newest answer first; an answer's own blocks in the order written. The pane's
// Copy N and `/copy-blocks N` both count in this order.
function numbered(stored: Block[]): Block[] {
  const turns: Block[][] = []
  for (const b of stored) {
    const turn = b.id.slice(0, b.id.lastIndexOf(':'))
    const last = turns[turns.length - 1]
    if (last && last[0]?.id.startsWith(`${turn}:`)) last.push(b)
    else turns.push([b])
  }
  return turns.reverse().flat()
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'copy-blocks',
      description: 'Show the code blocks from my answers; /copy-blocks N copies block N',
      argumentHint: '[N]',
    })
    void $.ui.open({ id: PANE, title: 'Copy' })
    return next(e)
  })

  on('command.run', { command: 'copy-blocks' }, async ($, e) => {
    const n = Number(e.args.trim())
    if (e.args.trim() === '' || !Number.isInteger(n) || n < 1) {
      await $.ui.open({ id: PANE, title: 'Copy' })
      return { text: 'Copy pane opened. /copy-blocks <N> copies block N.' }
    }
    const block = numbered(await read($, blocks))[n - 1]
    if (!block) return { text: `No block ${n}.` }
    const r = await $.ui.copy({ text: block.text })
    return { text: r.isCopied ? `Copied ${n}.` : `Not copied: ${r.reason}` }
  })

  on('turn.complete', async ($, e, next) => {
    const done = await next(e)
    if (e.agentId === undefined) {
      const found = codeBlocks(e.answer).map((text, i) => ({
        id: `${e.turnId}:${i}`,
        text,
      }))
      if (found.length > 0) {
        await update($, blocks, list => [...list, ...found].slice(-KEEP))
      }
    }
    return done
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Text, Button } = $.ui.resolve(e)
    const list = numbered(await read($, blocks))
    return (
      <Box flexDirection="column">
        {list.length === 0 && <Text dimColor>No code blocks yet.</Text>}
        {list.map((b, i) => (
          <Box flexDirection="column" marginBottom={1}>
            <Button
              key={`copy:${b.id}`}
              label={i < 9 ? `Copy ${i + 1}` : 'Copy'}
              hotkey={i < 9 ? String(i + 1) : undefined}
              onPress={press => {
                void $.ui
                  .copy({ text: b.text, surface: press.surface })
                  .then(r => $.ui.toast(r.isCopied ? 'Copied' : `Not copied: ${r.reason}`))
              }}
            />
            <Text>{b.text}</Text>
          </Box>
        ))}
      </Box>
    )
  })
}
