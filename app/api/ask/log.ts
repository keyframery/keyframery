import { neon } from "@neondatabase/serverless"

/* What people ask, for the owner's /admin Ask page (table ask_log in db/ask.sql). One row per step: step 1 holds
   the request; every step adds the actions it took, its answer, how it ended and what it cost. Writes go to
   ASK_DATABASE_URL and never throw: logging must not break Ask. */

export type AskLog = {
  task: string
  step: number
  visitor: string
  country?: string | null
  prompt?: string
  tools?: string[]
  answer?: string
  outcome?: "answered" | "acted" | "limit" | "error" | "running"
  cost?: number
}

/** The text worth keeping: no emails, no long numbers (phones, cards), at most 500 characters. */
export function scrub(text: string, max = 500) {
  const clean = text
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, "[email]")
    .replace(/\+?\d[\d\s-]{6,}\d/g, "[number]")
    .replace(/\s+/g, " ")
    .trim()
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean
}

export async function recordAsk(entry: AskLog) {
  const address = process.env.ASK_DATABASE_URL
  if (!address) return
  try {
    const sql = neon(address, { fetchOptions: { signal: AbortSignal.timeout(3000) } })
    await sql`insert into public.ask_log (task, step, visitor, country, prompt, tools, answer, outcome, cost_microusd)
      values (${entry.task}, ${entry.step}, ${entry.visitor}, ${entry.country ?? null},
        ${entry.prompt === undefined ? null : scrub(entry.prompt)}, ${entry.tools ?? []},
        ${entry.answer === undefined ? null : scrub(entry.answer, 1000)}, ${entry.outcome ?? "running"}, ${Math.max(0, Math.round(entry.cost ?? 0))})
      on conflict (task, visitor, step) do update set
        country = coalesce(excluded.country, ask_log.country),
        prompt = coalesce(excluded.prompt, ask_log.prompt),
        tools = case when cardinality(excluded.tools) > 0 then excluded.tools else ask_log.tools end,
        answer = coalesce(excluded.answer, ask_log.answer),
        outcome = case when excluded.outcome <> 'running' then excluded.outcome else ask_log.outcome end,
        cost_microusd = greatest(ask_log.cost_microusd, excluded.cost_microusd)`
  } catch {
    // A missing table or a slow database only loses the log line.
  }
}
