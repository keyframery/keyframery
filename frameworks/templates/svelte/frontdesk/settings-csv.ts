/* CSV uses comma separators and supports BOM, CRLF, and quoted fields. */
export function readMemberCsv(source: string) {
  const text = source.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n")
  const rows: string[][] = []
  let row: string[] = []
  let value = ""
  let field: "start" | "unquoted" | "quoted" | "closed" = "start"

  function finishCell() {
    row.push(value.trim())
    value = ""
    field = "start"
  }

  for (let index = 0; index < text.length; index++) {
    const char = text[index]
    if (field === "quoted") {
      if (char === '"' && text[index + 1] === '"') { value += '"'; index++ }
      else if (char === '"') field = "closed"
      else value += char
      continue
    }
    if (char === "," || char === "\n") {
      finishCell()
      if (char === "\n") { rows.push(row); row = [] }
      continue
    }
    if (char === '"' && field === "start") field = "quoted"
    else if (char === '"' || field === "closed") return { rows, malformedRow: rows.length + 1 }
    else { value += char; field = "unquoted" }
  }
  if (field === "quoted") return { rows, malformedRow: rows.length + 1 }
  if (row.length || field !== "start") { finishCell(); rows.push(row) }
  return { rows }
}
