// Code Mode (experimental): an env flag the engine reads only at launch. A mod
// may not change settings (settings.json is not its to write, and the built-in
// security plugin keeps settings.read hooks out), so the switch sets this
// process's env and puts it in force by a restart: `/restart` where the engine
// has it (it relaunches with this env), else the session ends and the person
// relaunches with the command the sidebar copies.
import type { EngineInterface } from 'claude-code'

import type { CodeMode } from '../types'

export const CODE_MODE_ENV = 'CLAUDE_CODE_EXPERIMENTAL_CODE_MODE'
// The tool Code Mode gives the model: present only while the session runs in it.
const REPL_TOOL = 'REPL'
const ANTHROPIC_API_HOST = 'api.anthropic.com'
const RESTART_COMMAND = 'restart'
const EXIT_COMMAND = 'exit'
const TRUTHY = ['1', 'true', 'yes', 'on']
const LATER = 'Depois'
const CLIPBOARD_TIMEOUT_MS = 5_000

export type Shell = 'powershell' | 'posix'

export type RestartPlan = {
  question: string
  go: string
  later: string
  command: typeof RESTART_COMMAND | typeof EXIT_COMMAND
  note?: string
}

export function isOnValue(value: unknown): boolean {
  return typeof value === 'string' && TRUTHY.includes(value.trim().toLowerCase())
}

function envValue(settings: unknown): unknown {
  const env = (settings as { env?: unknown } | undefined)?.env
  return typeof env === 'object' && env !== null ? (env as Record<string, unknown>)[CODE_MODE_ENV] : undefined
}

// The line that relaunches with Code Mode as asked: on resumes this
// conversation, off starts a new one (a Code Mode conversation resumes only in
// it). PowerShell keeps `$env:` for the rest of the tab, so off sets 0 there.
export function launchCommand(shell: Shell, isOn: boolean, sessionId: string): string {
  const value = isOn ? '1' : '0'
  const claude = isOn ? `claude --resume ${sessionId}` : 'claude'
  return shell === 'powershell' ? `$env:${CODE_MODE_ENV}="${value}"; ${claude}` : `${CODE_MODE_ENV}=${value} ${claude}`
}

// What the confirmation offers once the switch and the session differ.
export function restartPlan(isOn: boolean, canRestart: boolean, launch: string, isCopied: boolean): RestartPlan {
  if (isOn && canRestart) {
    return {
      question: 'Code Mode só vale ao iniciar o Claude Code. Reiniciar agora e continuar esta conversa com ele?',
      go: 'Reiniciar agora',
      later: LATER,
      command: RESTART_COMMAND,
    }
  }
  const how = isCopied ? `O comando já está copiado; cole no terminal depois de encerrar: ${launch}` : `Depois de encerrar, rode: ${launch}`
  const what = isOn
    ? 'Code Mode só vale ao iniciar o Claude Code. Encerrar agora para continuar esta conversa com ele?'
    : 'Esta conversa só pode ser retomada com Code Mode ligado. Encerrar agora e começar uma nova sem ele?'
  return { question: `${what} ${how}`, go: 'Encerrar agora', later: LATER, command: EXIT_COMMAND, note: `Code Mode: ${launch}` }
}

async function readShell($: EngineInterface): Promise<Shell> {
  return (await $.env.get('OS')) === 'Windows_NT' ? 'powershell' : 'posix'
}

// The first clipboard tool the system has; false when none took the text.
async function copyText($: EngineInterface, text: string, shell: Shell): Promise<boolean> {
  const tools =
    shell === 'powershell'
      ? [['clip']]
      : [['pbcopy'], ['wl-copy'], ['xclip', '-selection', 'clipboard'], ['xsel', '--clipboard', '--input']]
  for (const argv of tools) {
    try {
      const ran = await $.process.run(argv, { stdin: text, timeoutMs: CLIPBOARD_TIMEOUT_MS })
      if (ran.exitCode === 0) return true
    } catch {
      // ponytail: a missing tool just means the next one; none, and the dialog shows the command.
    }
  }
  return false
}

// Null where Code Mode cannot run: it needs the terminal (not the Desktop app
// or an IDE). The switch starts as the session runs.
export async function readCodeMode($: EngineInterface): Promise<CodeMode | null> {
  const surfaces = await $.session.surfaces()
  if (!surfaces.includes('terminal')) return null
  const [policy, tools, baseUrl] = await Promise.all([
    $.settings.read({ source: 'policy' }),
    $.tool.list(),
    $.env.get('ANTHROPIC_BASE_URL'),
  ])
  const locked = envValue(policy)
  const isRunning = tools.some(tool => tool.name === REPL_TOOL)
  const blockedBy = locked !== undefined && !isOnValue(locked) ? 'admin' : isProxyUrl(baseUrl) ? 'proxy' : null
  return { isOn: isRunning, isRunning, blockedBy }
}

// The engine (2.1.332) refuses Code Mode for any API base URL whose host is
// not api.anthropic.com (reason "provider"), so a proxy rules it out.
export function isProxyUrl(url: string | undefined): boolean {
  if (url === undefined || url.trim() === '') return false
  try {
    return new URL(url).host !== ANTHROPIC_API_HOST
  } catch {
    return true
  }
}

// Sets the flag in this process's env, the one `/restart` relaunches with;
// the refusal's reason when the engine denies it.
export async function setSessionCodeMode($: EngineInterface, isOn: boolean): Promise<string | undefined> {
  const set = await $.env.set('CLAUDE_CODE_EXPERIMENTAL_CODE_MODE', isOn ? '1' : '0')
  return set.deny
}

// Asks before restarting; a dismissed dialog counts as "later".
export async function offerRestart($: EngineInterface, isOn: boolean): Promise<void> {
  const canRestart = isOn && (await $.command.list()).some(command => command.name === RESTART_COMMAND)
  const shell = await readShell($)
  const launch = launchCommand(shell, isOn, await $.session.id())
  const isCopied = !canRestart && (await copyText($, launch, shell))
  const plan = restartPlan(isOn, canRestart, launch, isCopied)
  const answer = await $.ui.ask(plan.question, { header: 'Code Mode', options: [plan.go, plan.later] }).catch(() => plan.later)
  if (answer !== plan.go) return
  if (plan.note !== undefined) $.ui.log(plan.note)
  await $.command.run({ command: plan.command })
}
