import { AskView } from "@site/components/admin/views"
import { recentAsks } from "@site/lib/admin/data"
import { requireAdmin } from "@site/lib/admin/session"

export const metadata = { title: "Ask" }

export default async function Page() {
  await requireAdmin()
  return <AskView data={await recentAsks()} />
}
