import { aiCatalog } from "@site/lib/agent-discovery"

export function GET() {
  return Response.json(aiCatalog(), { headers: { "Access-Control-Allow-Origin": "*" } })
}
