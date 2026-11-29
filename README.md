# copy-blocks

A Claude Code pane that lists the code blocks from Claude's answers, each with a Copy button that copies the block exactly (a long command stays one line). `/copy-blocks N` copies block N; `/copy-blocks` opens the pane.

## Install

At the prompt of a Claude Code terminal session:

```
/plugin install copy-blocks --marketplace dadod/claude-copy-blocks
```

From a shell:

```
claude plugin install copy-blocks --marketplace dadod/claude-copy-blocks
```

The repository is private: the machine needs read access to it and a git credential for github.com (`gh auth login`, then `gh auth setup-git`).
