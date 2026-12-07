<script lang="ts">
  import { Progress, ProgressIndicator, ProgressTrack } from "$lib/components/keyframery/progress"

  import type { Task } from "./data"
  import { localeForLanguage } from "./format"
  import { useLanguage } from "./i18n"
  import { useProjectsT } from "./projects-strings"

  let { tasks }: { tasks: Task[] } = $props()
  const t = useProjectsT()
  const language = useLanguage()
  let done = $derived(tasks.filter((task) => task.status === "done").length)
  let value = $derived(tasks.length ? done / tasks.length : 0)
  let percent = $derived(new Intl.NumberFormat(localeForLanguage(language()), { style: "percent" }).format(value))
</script>

<div class="flex items-center gap-3">
  <Progress value={Math.round(value * 100)} aria-label={t("Task progress")} locale={localeForLanguage(language())} class="min-w-12 flex-1 [--progress-fill:var(--chart-1)] [--progress-height:0.25rem]">
    <ProgressTrack><ProgressIndicator /></ProgressTrack>
  </Progress>
  <bdi aria-hidden="true" class="min-w-[4ch] text-end text-xs text-muted-foreground tabular-nums">{percent}</bdi>
</div>
