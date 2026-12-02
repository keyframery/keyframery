<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps, type Speed, MotionSpeed } from "$lib/keyframery"
  import { parts } from "./parts"

  type OwnProps = { speed?: Speed }

  export type FormProps = Omit<PartProps<ComponentProps<typeof parts.Root>>, keyof OwnProps> & OwnProps
</script>

<script lang="ts">
  /* An animated form on UI SDK's core and UI SDK's Field (src/components/primitives/form.tsx + ui/form.tsx).
     It runs your `submit` once every field passes, keeps the submission's status and puts server errors on
     the fields they belong to. While it submits, its fields settle back a little (feedback) with a slight
     blur (flourish), and come forward again after. */

  import { cn } from "$lib/utils"

  let { class: className, children: content, speed, ...rest }: FormProps = $props()

  const base = cn(
    "[&_[data-slot=field]]:transition-[opacity,filter] [&_[data-slot=field]]:duration-[calc(320ms*var(--kf-speed,1))] [&_[data-slot=field]]:ease-house",
    "data-[status=submitting]:[&_[data-slot=field]]:opacity-55 data-[status=submitting]:[&_[data-slot=field]]:blur-[calc(0.6px*var(--kf-flourish,1))]",
    "motion-reduce:[&_[data-slot=field]]:transition-none!",
    "flex min-w-0 flex-col gap-[var(--form-gap,1rem)]",
  )
</script>

<MotionSpeed {speed}>
  <parts.Root {...rest} class={cn(base, className)} children={content} />
</MotionSpeed>
