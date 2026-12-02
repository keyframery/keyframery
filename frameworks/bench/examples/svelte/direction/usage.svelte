<script lang="ts">
import { Direction, DirectionToggle, type Dir } from "$lib/components/keyframery/direction"

let dir = $state<Dir>("ltr")

function setDir(next: typeof dir | ((previous: typeof dir) => typeof dir)) {
  dir = typeof next === "function" ? next(dir) : next
}
</script>

<Direction dir={dir} onDirChange={setDir} lang={dir === "rtl" ? "ar" : "en"} class="flex w-full max-w-[320px] items-center justify-between gap-3">
  <span>{dir === "rtl" ? "تفاصيل الرحلة" : "Trip details"}</span>
  <DirectionToggle>{dir === "rtl" ? "English" : "العربية"}</DirectionToggle>
</Direction>
