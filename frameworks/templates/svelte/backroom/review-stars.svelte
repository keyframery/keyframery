<script lang="ts">
  import { Rating } from "$lib/components/keyframery/rating"
  import { cn } from "$lib/utils"

  let { value, size = "sm", class: className }: { value: number; size?: "sm" | "md"; class?: string } = $props()
</script>

<Rating
  value={value}
  readOnly
  getValueLabel={(v, max) => `Rated ${Math.round(v * 10) / 10} out of ${max}`}
  class={cn(size === "sm" ? "[--rating-gap:0px] [--rating-icon-size:0.875rem] [--rating-size:0.9375rem]" : "[--rating-gap:1px] [--rating-icon-size:1.125rem] [--rating-size:1.25rem]", className)}
/>
