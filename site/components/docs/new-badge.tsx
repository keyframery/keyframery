import { Badge } from "@/components/ui/badge"
import { LogoMark } from "@site/components/logo"

const direction = "a"

export function NewBadge({ size = "compact", decorative }: {
  size?: "compact" | "regular"
  decorative?: boolean
}) {
  return (
    <Badge
      variant="outline"
      className="kf-new-badge"
      data-new-badge={direction}
      data-size={size}
      aria-hidden={decorative || undefined}
    >
      <LogoMark className="kf-new-badge-mark" />
      New
    </Badge>
  )
}
