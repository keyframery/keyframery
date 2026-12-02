import * as React from "react"
import { Direction, DirectionToggle, type Dir } from "@/components/ui/direction"

export default function Usage() {
  const [dir, setDir] = React.useState<Dir>("ltr")
  return (
    <Direction dir={dir} onDirChange={setDir} lang={dir === "rtl" ? "ar" : "en"} className="flex w-full max-w-[320px] items-center justify-between gap-3">
      <span>{dir === "rtl" ? "تفاصيل الرحلة" : "Trip details"}</span>
      <DirectionToggle>{dir === "rtl" ? "English" : "العربية"}</DirectionToggle>
    </Direction>
  )
}
