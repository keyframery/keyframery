import type { AgentComponent } from "@ui-sdk/core/agent"

const decorative = new Set(["avatar", "badge", "card", "kbd-combo", "skeleton-swap", "sparkline", "stat-group", "tooltip"])

function compactEntry(entry: AgentComponent, query: boolean) {
  const { ref, component, label, actions, section, confirm, row, items, text } = entry
  const { value, checked, open, min, max, columns, selected, filters, search, page, total, more, closed, note, use, buttons, error } = entry
  return {
    ref, component, label, actions: actions?.length ? actions : undefined, section, confirm,
    row: row && !/^(?:Actions for |Adjust stock, |Select )/.test(label ?? "") ? row.slice(0, 120) : undefined,
    value, checked, open, min, max, selected, filters, search: search || undefined, page, total, more, closed, note, use, buttons, error,
    columns: Array.isArray(columns) ? columns.map(({ id, label }) => ({ id, label })) : undefined,
    items: items?.slice(0, query ? 50 : component === "data-table" ? 12 : 20).map(({ value, label }) => ({ value, label: label.slice(0, 120) })),
    text: Array.isArray(text) ? text.slice(0, 20).map((line) => line.slice(0, 240)) : undefined,
  }
}

export function compactObservation(entries: AgentComponent[], query = false) {
  const popups = new Set(entries.filter(({ component, offPage }) =>
    !offPage && (component === "menu" || component === "popover")).map(({ label }) => label))
  return entries
    .filter(({ offPage, component, label, row }) => !offPage && (query ||
      !decorative.has(component) && (component !== "button" || !row || !popups.has(label))))
    .map((entry) => compactEntry(entry, query))
}
