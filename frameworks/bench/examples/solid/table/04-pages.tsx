import { createSignal } from "solid-js"
import { Pagination, PaginationList } from "@/components/keyframery/pagination"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/keyframery/table"

const logs = Array.from({ length: 24 }, (_, i) => ({ id: 2400 - i, path: ["/", "/pricing", "/docs", "/blog", "/login"][i % 5], ms: 40 + ((i * 37) % 300) }))
const pageSize = 6

export default function TablePages() {
  const [page, setPage] = createSignal(1)
  const rows = () => logs.slice((page() - 1) * pageSize, page() * pageSize)
  return (
    <div class="flex w-full max-w-[440px] flex-col gap-3">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Request</TableHead>
            <TableHead>Path</TableHead>
            <TableHead class="text-right">Time</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows().map((r) => (
            <TableRow>
              <TableCell class="text-muted-foreground">#{r.id}</TableCell>
              <TableCell class="font-medium">{r.path}</TableCell>
              <TableCell class="text-right">{r.ms} ms</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <Pagination aria-label="Log pages" total={logs.length} pageSize={pageSize} page={page()} onPageChange={setPage} class="self-center">
        <PaginationList />
      </Pagination>
    </div>
  )
}
