export type Block = { id: string; text: string }

declare module 'claude-code' {
  interface PluginState {
    'copy-blocks': { blocks: Shaped<Block[]> }
  }
}
