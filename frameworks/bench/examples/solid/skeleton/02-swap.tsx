import { createEffect, createSignal } from "solid-js"
import { Button } from "@/components/keyframery/button"
import { Skeleton, SkeletonSwap } from "@/components/keyframery/skeleton"

export default function SkeletonSwapExample() {
  const [loading, setLoading] = createSignal(true)
  createEffect(loading, (active) => {
    if (!active) return
    const t = setTimeout(() => setLoading(false), 1500)
    return () => clearTimeout(t)
  })
  return (
    <div class="flex w-full max-w-[300px] flex-col gap-4">
      <SkeletonSwap
        loading={loading()}
        fallback={
          <div class="space-y-2">
            <Skeleton class="h-4 w-36" />
            <Skeleton class="h-3 w-52" />
          </div>
        }
      >
        <div class="space-y-1">
          <div class="text-[14px] font-semibold">Maya Chen</div>
          <div class="text-[13px] text-muted-foreground">Product designer in Lisbon</div>
        </div>
      </SkeletonSwap>
      <Button size="sm" class="self-start" disabled={loading()} onClick={() => setLoading(true)}>
        Reload
      </Button>
    </div>
  )
}
