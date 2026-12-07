<script lang="ts">
  import { Files, HardDrive, Share2, Upload } from "@lucide/svelte"

  import { Meter, MeterIndicator, MeterTrack } from "$lib/components/keyframery/meter"

  import { bytes, filesData, filesReport, KINDS, kindOf } from "./dashboard-files"
  import StandaloneDashboardHeader from "./dashboard-standalone-header.svelte"
  import {
    change, dashboardGrid, dashboardStack, Metrics, MixChart, NoRecords, Panel, PanelLink, RankedList, RecordLink,
    SeriesChart, share, useDashboardFormat,
  } from "./dashboard-widgets"
  import type { WorkspaceFile } from "./data"
  import { ago, counted, fill } from "./format"
  import { useLanguage, useT } from "./i18n"
  import { icon, pageStack, PeopleStack } from "./kit"
  import { useRouter } from "./router.svelte"
  import { useStore } from "./store.svelte"

  const store = useStore()
  const router = useRouter()
  const t = useT()
  const language = useLanguage()
  const getFormat = useDashboardFormat()
  let format = $derived(getFormat())
  let state = $derived(store.state)
  let period = $derived(([7, 30, 90] as const).find((days) => days === Number(router.query.get("period"))) ?? 30)
  let data = $derived(filesData(state, period))
  let size = $derived((n: number) => bytes(language(), n))
  let stats = $derived([
    { label: t("Storage used"), value: data.used, format: size, comparison: data.plan ? fill(t("{share} of {quota} on {plan}"), { share: format.percent(share(data.used, data.quota)), quota: size(data.quota), plan: data.plan.name }) : undefined, icon: HardDrive },
    { label: t("Files"), value: state.files.length, format: format.number, comparison: counted(t, state.folders.length, "In {count} folder", "In {count} folders"), icon: Files },
    { label: t("Files added"), value: data.added.length, format: format.number, delta: change(data.added.length, data.addedBefore.length), comparison: t("vs previous period"), icon: Upload },
    { label: t("Shared files"), value: data.shared.length, format: format.number, comparison: fill(t("{share} of all files"), { share: format.percent(share(data.shared.length, state.files.length)) }), icon: Share2 },
  ])
</script>

{#snippet fileList(files: WorkspaceFile[], shared = false)}
  <ul class="divide-y divide-border">
    {#each files as file (file.id)}
      {@const Kind = KINDS.find((kind) => kind.id === kindOf(file))!.icon}
      {@const avatars = shared ? file.sharedWith.map(({ memberId }) => data.team.find((member) => member.id === memberId)).filter((member) => !!member) : []}
      {@const owner = !shared && data.team.find((member) => member.id === file.ownerId)}
      <li class="flex min-w-0 items-center gap-3 py-2.5 first:pt-0 last:pb-0">
        <span aria-hidden="true" class="grid size-8 shrink-0 place-items-center rounded-[8px] bg-muted"><Kind {...icon} /></span>
        <div class="min-w-0 flex-1">
          <RecordLink to={`/files/${encodeURIComponent(file.id)}`}>{file.name}</RecordLink>
          <p class="truncate text-[12px] text-muted-foreground">
            {#if shared}
              {counted(t, file.sharedWith.length, "Shared with {count} person", "Shared with {count} people")}
            {:else}
              {#if owner}{owner.name} · {/if}<bdi>{ago(file.updatedAt, language())}</bdi>
            {/if}
          </p>
        </div>
        {#if avatars.length}
          <PeopleStack people={avatars} />
        {:else}
          <bdi class="shrink-0 text-[12px] text-muted-foreground tabular-nums">{size(file.size)}</bdi>
        {/if}
      </li>
    {/each}
  </ul>
{/snippet}

<div class={pageStack}>
  <StandaloneDashboardHeader title={t("Files dashboard")} {period} report={() => filesReport(state, period)} name="files" />
  <section aria-label={t("Files dashboard")} class={dashboardStack}>
    <Metrics label={t("File metrics")} items={stats} />
    <div class={dashboardGrid}>
      <Panel title={t("Storage by type")} description={t("What takes up your space")} class="lg:col-span-2">
        <div class="flex flex-col gap-5">
          <Meter value={data.used} max={Math.max(1, data.quota)} aria-label={t("Storage used")} locale={format.locale} getValueLabel={() => `${size(data.used)} / ${size(data.quota)}`} class="flex flex-col gap-2">
            <div class="flex items-baseline justify-between gap-3 text-[13px]">
              <span class="font-medium"><bdi>{size(data.used)}</bdi> <span class="font-normal text-muted-foreground">{fill(t("of {quota}"), { quota: size(data.quota) })}</span></span>
              <span class="text-muted-foreground tabular-nums">{fill(t("{size} free"), { size: size(Math.max(0, data.quota - data.used)) })}</span>
            </div>
            <MeterTrack class="h-2 [--meter-fill:var(--chart-1)]"><MeterIndicator /></MeterTrack>
          </Meter>
          <ul class="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {#each data.byKind as kind (kind.id)}
              {@const Glyph = kind.icon}
              <li class="flex min-w-0 flex-col gap-1 rounded-[10px] p-3 shadow-[inset_0_0_0_1px_var(--border)]">
                <span class="flex items-center gap-1.5 text-[12px] text-muted-foreground"><Glyph {...icon} class="size-3.5" />{t(kind.label)}</span>
                <bdi class="text-[16px] font-semibold tabular-nums">{size(kind.size)}</bdi>
                <span class="text-[12px] text-muted-foreground">{counted(t, kind.files, "{count} file", "{count} files")}</span>
              </li>
            {/each}
          </ul>
        </div>
      </Panel>
      <Panel title={t("Share of storage")} description={t("By file type")}>
        <MixChart title={t("Storage used")} items={data.byKind.map((kind) => ({ label: t(kind.label), value: kind.size }))} format={size} />
      </Panel>
    </div>
    <div class={dashboardGrid}>
      <Panel title={t("Uploads")} description={period === 7 ? t("Files added each day") : t("Files added each week")} class={data.showProjects ? "lg:col-span-2" : "lg:col-span-3"}>
        <SeriesChart
          title={t("Uploads")}
          type="bar"
          data={data.series.map((row) => ({ period: format.day(row.from), files: row.files }))}
          config={{ files: { label: t("Files added"), color: "var(--chart-1)" } }}
          formatValue={format.number}
        />
      </Panel>
      {#if data.showProjects}
        <Panel title={t("Storage by project")} description={t("Largest projects first")}>
          {#snippet action()}<PanelLink to="/projects">{t("All projects")}</PanelLink>{/snippet}
          <RankedList items={data.byProject.map((row) => ({ label: row.projectId ? row.name : t("No project"), value: row.value }))} total={data.used} format={size} />
        </Panel>
      {/if}
    </div>
    <div class="grid gap-[var(--fd-gap)] lg:grid-cols-2">
      <Panel title={t("Recently changed")}>
        {#snippet action()}<PanelLink to="/files">{t("All files")}</PanelLink>{/snippet}
        {@render fileList(data.recent)}
      </Panel>
      <Panel title={t("Shared with teammates")} description={counted(t, data.shared.length, "{count} file shared", "{count} files shared")}>
        {#if data.shared.length}
          {@render fileList([...data.shared].sort((a, b) => b.sharedWith.length - a.sharedWith.length).slice(0, 6), true)}
        {:else}
          <NoRecords>{t("No files are shared yet.")}</NoRecords>
        {/if}
      </Panel>
    </div>
  </section>
</div>
