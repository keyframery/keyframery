"use client"

import { engines, useGroup } from "@site/components/docs/install-block"
import { uiFrameworks } from "@site/lib/ui-frameworks"

export const frameworks = uiFrameworks.filter(({ supported }) => supported).map(({ name }) => name)

export function useInteractionOptions(slug: string) {
  const [framework, setFramework, frameworkRelay] = useGroup("framework", frameworks, "React")
  const [engine, setEngine, engineRelay] = useGroup("engine", engines, "CSS")
  const slugOfFramework = uiFrameworks.find((f) => f.name === framework)!.slug
  const item = slugOfFramework + "/" + slug + (engine === "Motion" ? "-motion" : "")
  return { framework, setFramework, engine, setEngine, item, relay: <>{frameworkRelay}{engineRelay}</> }
}
