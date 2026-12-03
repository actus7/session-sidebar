# session-sidebar

A collapsible sidebar for [Claude Code](https://claude.com/claude-code) that keeps the state of your
session in view: rate limits, context usage, MCP servers, plugins and skills, agents, tasks, checks
and changed files. Collapse it and a one-line status bar takes its place above the prompt.

> The interface text is in Brazilian Portuguese for now (`LIMITES`, `Ver mais`, `Recolher`, ...).

## What you get

| Card | Shows |
|---|---|
| **Header** | running/idle, model with its reasoning level, a **Code mode** switch (terminal only), folder and git branch |
| **LIMITES** (limits) | 5-hour and weekly limits with reset times, and the **context** fill as one coloured bar. *Ver mais* opens the breakdown by category; *[Compactar em N%]* on its right cycles the auto-compact trigger (padrão, 50–90% of the window), applied at once and kept across sessions |
| **MCPs** | each MCP server with its tool count and the context its tool schemas take; click one to switch it off (its calls are refused at once, the next session holds it back) or back on |
| **PLUGINS E SKILLS** | enabled plugins and skills, ordered by what you used last, then the disabled plugins; click one to disable or enable it (through `claude plugin`, from the next session) |
| **AGENTES** | running and finished subagents, and the agent definitions you have configured |
| **TAREFAS** | the todo list with progress |
| **VERIFICAÇÕES** | the last test, type-check, lint and build runs (detected from Bash commands) |
| **ARQUIVOS** | changed files with `+/-` counts, from git (or from Edit/Write outside a repository) |

- Click a card title (`▾` / `▸`) to collapse or expand it.
- A card with a cut-off list ends with **Ver mais** / **Ver menos**.
- **▶ Recolher** hides the sidebar. A status bar with `contexto`, `custo` and `limite` pills (with the
  growth since your last prompt) and a **◀ Sidebar** button appears above the prompt.
- `/sidebar` toggles it from the prompt.
- **Code mode** shows whether the session runs Claude Code's experimental Code Mode and switches it. The
  engine reads it only at launch, and mods may not change settings, so the switch sets it for a restart:
  `/restart` keeps the conversation where Claude Code offers it (macOS and Linux, rolling out); elsewhere
  the session ends and the sidebar copies the line that relaunches with it
  (`$env:CLAUDE_CODE_EXPERIMENTAL_CODE_MODE="1"; claude --resume <id>` in PowerShell). `↻` marks a switch
  waiting for that restart. A conversation started in Code Mode resumes only with it on, so turning it off
  offers a new session. To keep it on for every session, set `env.CLAUDE_CODE_EXPERIMENTAL_CODE_MODE` to
  `"1"` in your `settings.json` yourself. Claude Code runs Code Mode only against `api.anthropic.com`:
  with `ANTHROPIC_BASE_URL` pointing anywhere else (a local proxy, a gateway) the switch shows
  `[-] Code mode (proxy)` and does nothing, since no restart would turn it on.
- Everything is live: a `/model` switch, a compaction, a `cd`, a branch change or a settings change
  redraws the sidebar at once, without waiting for the next turn.

## Install

At the prompt of a Claude Code terminal session:

```
/plugin install session-sidebar --marketplace actus7/session-sidebar
```

Answer `y` to add the marketplace, then choose a scope. From a shell:

```
claude plugin install session-sidebar --marketplace actus7/session-sidebar
```

To update an installed copy to the latest version:

```
claude plugin update session-sidebar@session-sidebar
```

In the desktop app, where `/plugin` does not run: click **+** next to the prompt box, then
**Plugins**, **Add marketplace** with `actus7/session-sidebar`, then **Add plugin**.

## Requirements

- A Claude Code version with plugin hooks modules (written and tested on `2.1.318`). The API they use
  is new and can change between versions.
- `git` on your `PATH` for the branch and the changed files.
- Terminal or desktop surface. The sidebar opens on its own from about 144 columns; below that, use
  `/sidebar`.

## What it reads and does

- Runs `git rev-parse`, `git status` and `git diff --numstat` in your working folder.
- Reads your Claude Code settings and installed plugins to count plugins, skills and agents.
- Keeps, per session, only what it draws. Across sessions it stores a small count of which skills and
  plugins you used, to sort them.
- Makes **no network requests** and writes no files.
- Only when you click **Code mode**: sets `CLAUDE_CODE_EXPERIMENTAL_CODE_MODE` in this session's
  environment, copies the relaunch line with your system's clipboard tool (`clip`, `pbcopy`, `wl-copy`,
  `xclip` or `xsel`) and, after you confirm, runs `/restart` or `/exit`.
- Only with **Retomar ao resetar** on (it starts off): after a turn stops on a rate limit, sends
  `continue` to the session a little past the window's reset, at most as many times as the resets
  left (2; **Redefinir** refills them). A prompt you type meanwhile cancels the pending one.

## Develop

```
claude plugin validate .
claude plugin test .
```

The tests draw every card at 44 columns and check that no row overflows.

## License

MIT
