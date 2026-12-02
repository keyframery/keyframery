<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"
  import { parts } from "./parts"

  export type BreadcrumbListProps = PartProps<ComponentProps<typeof parts.List>>
</script>

<script lang="ts">
  import type { Attachment } from "svelte/attachments"
  import { createAttachmentKey } from "svelte/attachments"
  import { cn } from "$lib/utils"

  let { class: className, ...rest }: BreadcrumbListProps = $props()
  let settled = $state(false)

  const settle: Attachment<HTMLElement> = (element) => {
    const style = getComputedStyle(element)
    const speed = parseFloat(style.getPropertyValue("--kf-speed")) || 1
    const f = parseFloat(style.getPropertyValue("--kf-flourish"))
    const flourish = Number.isFinite(f) ? f : 1
    const timer = setTimeout(() => (settled = true), 700 * speed * flourish)
    return () => clearTimeout(timer)
  }
  const attachment = { [createAttachmentKey()]: settle }
  const classes = "group/breadcrumb flex min-w-0 flex-wrap items-center gap-[var(--breadcrumb-gap,0.25rem)] text-[length:var(--breadcrumb-font,13px)] leading-5 break-words text-[color:var(--breadcrumb-ink,var(--muted-foreground))]"
</script>

<parts.List {...rest} {...attachment} data-settled={settled || undefined} class={cn(classes, className)} />
