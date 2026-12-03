// The auto-compact trigger as a share of the window. The engine reads
// CLAUDE_AUTOCOMPACT_PCT_OVERRIDE on every check, so setting it applies at once;
// the choice is kept in $.store and set again in each new session. ($.env
// takes the name as a literal, so register.tsx spells it out.)
export const COMPACT_KEY = 'compactPct'
// The pane's press key for the switch.
export const COMPACT_PRESS = 'compact'
// null: the engine's own threshold (the variable unset).
const COMPACT_STEPS: (number | null)[] = [null, 50, 60, 70, 80, 90]
const MAX_PCT = 100

// A stored or environment value as a percentage, null when it is not one.
export function asCompactPct(value: unknown): number | null {
  const pct = typeof value === 'string' ? Number.parseFloat(value) : value
  return typeof pct === 'number' && pct > 0 && pct <= MAX_PCT ? pct : null
}

// The next step after `current`; a value off the steps goes to the first one above it.
export function nextCompactPct(current: number | null): number | null {
  if (current === null) return COMPACT_STEPS[1] ?? null
  return COMPACT_STEPS.find(step => step !== null && step > current) ?? null
}

export function compactLabel(pct: number | null): string {
  return pct === null ? '[Compactar: padrão]' : `[Compactar em ${pct}%]`
}
