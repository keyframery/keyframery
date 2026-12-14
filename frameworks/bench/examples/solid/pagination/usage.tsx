import { Pagination, PaginationList } from "@/components/keyframery/pagination"

export default function Usage() {
  return (
    <Pagination aria-label="Pages" total={120} pageSize={10}>
      <PaginationList />
    </Pagination>
  )
}
