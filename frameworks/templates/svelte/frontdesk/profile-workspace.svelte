<script lang="ts">
  import { Building2, FolderKanban, Pencil, Users } from "@lucide/svelte"
  import { Badge } from "$lib/components/keyframery/badge"
  import { Roll, Stat, StatComparison, StatGroup, StatIcon, StatLabel, StatValue } from "$lib/components/keyframery/stat"

  import { userPath } from "./feed-kit"
  import { count, date } from "./format"
  import { useLanguage, useT } from "./i18n"
  import { icon, InlineLink, PageHeader, pageStack, PersonAvatar } from "./kit"
  import LinkButton from "./link-button.svelte"
  import { departmentsOf } from "./profiles-kit"
  import { linkProps, useRouter } from "./router.svelte"
  import { can, useStore } from "./store.svelte"
  import { Fact, Facts, Quiet, Section, useDataText } from "./team-kit"
  import { counted, fill } from "./team-strings"

  const store = useStore()
  const router = useRouter()
  const t = useT()
  const dt = useDataText()
  const language = useLanguage()
  const number = (value: number) => count(value, language())
  let settings = $derived(store.state.settings)
  let workspace = $derived(store.state.workspaces.find((row) => row.id === store.state.workspace) ?? store.state.workspaces[0])
  let plan = $derived(store.state.plans.find((row) => row.id === store.state.workspacePlanId))
  let departments = $derived(departmentsOf(store.state.team))
  let owner = $derived(store.state.team.find((member) => member.role === "owner"))
  let seesSettings = $derived(can(store.state, "settings:read"))
  let seesProjects = $derived(can(store.state, "projects:read"))
  let canEdit = $derived(can(store.state, "settings:write") && router.canOpen("/settings"))
  let connected = $derived(seesSettings ? store.state.integrations.filter((integration) => integration.connected) : [])
  let address = $derived([settings.address.line1, settings.address.city, settings.address.region, settings.address.postcode, settings.address.country].filter(Boolean).join(", "))
  let stats = $derived([
    { label: t("People"), value: store.state.team.length, glyph: Users, detail: plan ? fill(t("{count} of {seats} seats used"), { count: number(store.state.team.length), seats: number(plan.seats) }) : "" },
    { label: t("Departments"), value: departments.length, glyph: Building2, detail: departments[0] ? fill(t("Largest: {name}"), { name: dt(departments[0][0]) }) : "" },
    ...(seesProjects ? [{ label: t("Active projects"), value: store.state.projects.filter((project) => project.status === "active").length, glyph: FolderKanban,
      detail: counted(t, store.state.projects.length, "{count} project in total", "{count} projects in total") }] : []),
  ])
</script>

{#snippet actions()}<LinkButton link={linkProps(router, "/settings")}><Pencil {...icon} />{t("Edit details")}</LinkButton>{/snippet}

<div class={pageStack}>
  <PageHeader title={settings.name} description={workspace.description} actions={canEdit ? actions : undefined}>
    {#snippet lead()}<span aria-hidden="true" class="grid size-10 place-items-center rounded-[10px] bg-[var(--chart-1)] text-[16px] font-semibold text-white">{workspace.shortcut}</span>{/snippet}
    {#snippet badges()}{#if plan}<Badge variant="secondary">{fill(t("{plan} plan"), { plan: plan.name })}</Badge>{/if}{/snippet}
  </PageHeader>
  <StatGroup aria-label={t("The organization in figures")} gridClassName={seesProjects ? "grid-cols-1 sm:grid-cols-3" : "grid-cols-1 sm:grid-cols-2"} style={`--stat-group-columns:${stats.length}`}>
    {#each stats as item (item.label)}
      {@const Glyph = item.glyph}
      <Stat label={item.label} value={item.value} formatValue={number} class="[--stat-padding:0.875rem] sm:[--stat-padding:1.25rem]">
        <StatLabel>{item.label}</StatLabel>
        <StatIcon class="hidden sm:grid"><Glyph aria-hidden="true" /></StatIcon>
        <StatValue class="text-[24px] sm:text-[28px]">{#snippet children(point)}<bdi dir="ltr"><Roll text={point.text} /></bdi>{/snippet}</StatValue>
        <StatComparison class="whitespace-normal">{item.detail}</StatComparison>
      </Stat>
    {/each}
  </StatGroup>
  <div class="grid items-start gap-[var(--fd-gap)] lg:grid-cols-[minmax(0,2fr)_minmax(16rem,1fr)]">
    <Section title={t("Teams")} description={t("Who works where. Open a team to see everyone in it.")}>
      <ul class="grid gap-3 sm:grid-cols-2">
        {#each departments as [name, members] (name)}
          <li>
            <a {...linkProps(router, `/profiles/team?department=${encodeURIComponent(name)}`)} class="flex h-full min-w-0 flex-col gap-3 rounded-[12px] p-3.5 shadow-[0_0_0_1px_var(--border)] transition-shadow hover:shadow-[0_0_0_1px_var(--ring)]">
              <span class="flex items-baseline justify-between gap-2">
                <span class="font-semibold">{dt(name)}</span>
                <span class="text-[12px] text-muted-foreground">{counted(t, members.length, "{count} person", "{count} people")}</span>
              </span>
              <span class="flex flex-wrap gap-1" aria-hidden="true">
                {#each members.slice(0, 6) as member (member.id)}<PersonAvatar person={member} />{/each}
                {#if members.length > 6}<span class="grid h-6 place-items-center rounded-full bg-muted px-1.5 text-[11px] font-medium">+{number(members.length - 6)}</span>{/if}
              </span>
            </a>
          </li>
        {/each}
      </ul>
    </Section>
    <div class="flex min-w-0 flex-col gap-[var(--fd-gap)]">
      <Section title={t("Details")}>
        <Facts>
          {#if seesSettings}
            <Fact label={t("Legal name")}>{settings.legalName}</Fact>
            <Fact label={t("Email")}><a class="underline-offset-4 hover:underline" href={`mailto:${settings.email}`}><bdi>{settings.email}</bdi></a></Fact>
            <Fact label={t("Address")}><bdi>{address}</bdi></Fact>
          {/if}
          <Fact label={t("Timezone")}><bdi>{settings.timezone}</bdi></Fact>
          {#if owner}<Fact label={t("Owner")}><InlineLink to={userPath(owner.id)}>{owner.name}</InlineLink></Fact>{/if}
          <Fact label={t("Since")}><bdi>{date(workspace.createdAt, language())}</bdi></Fact>
        </Facts>
      </Section>
      {#if seesSettings}
        <Section title={t("Connected tools")}>
          {#if connected.length}
            <ul class="flex flex-col gap-2 text-[13px]">
              {#each connected as integration (integration.id)}
                <li class="flex min-w-0 items-center justify-between gap-2">
                  <span class="font-medium">{integration.name}</span>
                  <span class="truncate text-muted-foreground"><bdi>{integration.account}</bdi></span>
                </li>
              {/each}
            </ul>
          {:else}<Quiet>{t("No tools connected yet.")}</Quiet>{/if}
        </Section>
      {/if}
    </div>
  </div>
</div>
