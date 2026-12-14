import { omit, type ComponentProps } from "solid-js"
export * from "./lib/parts/table"

/* Styled table: the animated primitive plus the Keyframery look. Same parts as shadcn/ui's table,
   with `sort` and `onSort` (or `defaultSort` and `onSortChange`) on a header and `selected` on a row. */

/* Theming: inherit these optional variables; unset values retain the original light/dark tokens.
   --table-ink: Table text (default: --foreground).
   --table-muted: Headers and caption text (default: --muted-foreground).
   --table-border: Row and footer rules (default: --border; 70% on rows).
   --table-accent: Hover and selection tint (default: --foreground at 3% on hover and 6% when selected).
   --table-footer: Footer fill (default: --muted at 40%).
   --table-height: Body cell height (default: 2.75rem).
   --table-padding: Cell horizontal padding (default: 0.75rem).
   --table-radius: Sort button corners (default: 7px).
 */

import {
  Table as TablePrimitive,
  TableBody as TableBodyPrimitive,
  TableCaption as TableCaptionPrimitive,
  TableCell as TableCellPrimitive,
  TableFooter as TableFooterPrimitive,
  TableHead as TableHeadPrimitive,
  TableHeader as TableHeaderPrimitive,
  TableRow as TableRowPrimitive,
} from "./lib/parts/table"
import { Speed, type SpeedProps } from "./lib/speed"
import { cn, withClass } from "./lib/utils"

/* Adds the look to the caller's classes, which may be a function of the part's state. */

function Table(input: ComponentProps<typeof TablePrimitive> & SpeedProps) {
  const props = omit(input, "speed", "class")
  return (
    <Speed speed={input.speed}>
      <TablePrimitive class={withClass("text-[13px] text-[color:var(--table-ink,var(--foreground))] tabular-nums", input.class)} {...props} />
    </Speed>
  )
}

/* Quiet labels over a hairline. */
function TableHeader(input: ComponentProps<typeof TableHeaderPrimitive>) {
  const props = omit(input, "class")
  return <TableHeaderPrimitive class={withClass("[&_tr]:border-b [&_tr]:hover:bg-transparent", input.class)} {...props} />
}

function TableBody(input: ComponentProps<typeof TableBodyPrimitive>) {
  const props = omit(input, "class")
  return <TableBodyPrimitive class={withClass("[&_tr:last-child]:border-0", input.class)} {...props} />
}

function TableFooter(input: ComponentProps<typeof TableFooterPrimitive>) {
  const props = omit(input, "class")
  return (
    <TableFooterPrimitive
      class={withClass("border-t border-[color:var(--table-border,var(--border))] bg-[var(--table-footer,color-mix(in_oklab,var(--muted)_40%,transparent))] font-medium [&>tr]:last:border-b-0 [&_tr]:hover:bg-transparent", input.class)}
      {...props}
    />
  )
}

function TableRow(input: ComponentProps<typeof TableRowPrimitive>) {
  const props = omit(input, "class")
  return (
    <TableRowPrimitive
      class={withClass(
        cn(
          "border-b border-[color:color-mix(in_oklab,var(--table-border,var(--border))_70%,transparent)] hover:bg-[color-mix(in_oklab,var(--table-accent,var(--foreground))_3%,transparent)]",
          "data-selected:bg-[color-mix(in_oklab,var(--table-accent,var(--foreground))_6%,transparent)]",
        ),
        input.class,
      )}
      {...props}
    />
  )
}

/* A sortable header's button fills the cell and lights up on hover. Numbers align right. */
function TableHead(input: ComponentProps<typeof TableHeadPrimitive>) {
  const props = omit(input, "class")
  return (
    <TableHeadPrimitive
      class={withClass(
        cn(
          "h-9 px-[var(--table-padding,0.75rem)] text-left align-middle text-[12px] font-medium whitespace-nowrap text-[color:var(--table-muted,var(--muted-foreground))]",
          "[&:has([role=checkbox])]:w-px [&:has([role=checkbox])]:pr-0 [&>[role=checkbox]]:flex",
          "data-sort:px-1.5",
          "[&_[data-slot=table-sort]]:inline-flex [&_[data-slot=table-sort]]:h-7 [&_[data-slot=table-sort]]:cursor-pointer [&_[data-slot=table-sort]]:items-center [&_[data-slot=table-sort]]:gap-1 [&_[data-slot=table-sort]]:rounded-[var(--table-radius,7px)] [&_[data-slot=table-sort]]:px-1.5 [&_[data-slot=table-sort]]:outline-none",
          "[&_[data-slot=table-sort]]:transition-[color,background-color] [&_[data-slot=table-sort]]:duration-[calc(150ms*var(--kf-speed,1))] [&_[data-slot=table-sort]]:hover:bg-accent [&_[data-slot=table-sort]]:hover:text-[color:var(--table-ink,var(--foreground))]",
          "[&_[data-slot=table-sort]]:focus-visible:ring-2 [&_[data-slot=table-sort]]:focus-visible:ring-ring",
          "data-[sort=ascending]:text-[color:var(--table-ink,var(--foreground))] data-[sort=descending]:text-[color:var(--table-ink,var(--foreground))]",
          "[&_[data-slot=table-sort-arrow]]:size-3.5",
        ),
        input.class,
      )}
      {...props}
    />
  )
}

function TableCell(input: ComponentProps<typeof TableCellPrimitive>) {
  const props = omit(input, "class")
  return (
    <TableCellPrimitive
      class={withClass(
        "h-[var(--table-height,2.75rem)] px-[var(--table-padding,0.75rem)] align-middle whitespace-nowrap [&:has([role=checkbox])]:w-px [&:has([role=checkbox])]:pr-0 [&>[role=checkbox]]:flex",
        input.class,
      )}
      {...props}
    />
  )
}

function TableCaption(input: ComponentProps<typeof TableCaptionPrimitive>) {
  const props = omit(input, "class")
  return <TableCaptionPrimitive class={withClass("mt-3 text-[12px] text-[color:var(--table-muted,var(--muted-foreground))]", input.class)} {...props} />
}

export { type SortDirection } from "./lib/parts/table"
export { Table, TableBody, TableCaption, TableCell, TableFooter, TableHead, TableHeader, TableRow }
