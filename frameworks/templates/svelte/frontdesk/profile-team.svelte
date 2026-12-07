<script lang="ts">
  import { Search } from "@lucide/svelte"
  import { Badge } from "$lib/components/keyframery/badge"
  import { Card, CardContent } from "$lib/components/keyframery/card"
  import { Input } from "$lib/components/keyframery/input"

  import type { Member } from "./data"
  import { userPath } from "./feed-kit"
  import { useLanguage, useT } from "./i18n"
  import { Choice, icon, PageHeader, pageStack, PersonAvatar } from "./kit"
  import LinkButton from "./link-button.svelte"
  import { departmentsOf } from "./profiles-kit"
  import { linkProps, useRouter } from "./router.svelte"
  import { can, useStore } from "./store.svelte"
  import { memberTitle, Quiet, useDataText } from "./team-kit"
  import { counted, fill } from "./team-strings"
  import { count } from "./format"

  const store = useStore()
  const router = useRouter()
  const t = useT()
  const dt = useDataText()
  const language = useLanguage()
  const idBase = $props.id()
  let search = $derived(router.query.get("q") ?? "")
  let department = $derived(router.query.get("department") ?? "all")
  let departments = $derived(departmentsOf(store.state.team))
  let needle = $derived(search.trim().toLowerCase())
  const matches = (member: Member) => !needle || [member.name, member.title, memberTitle(member, language()), member.email, member.department ?? "", member.department ? dt(member.department) : ""].some((value) => value.toLowerCase().includes(needle))
  let groups = $derived(departments
    .filter(([name]) => department === "all" || name === department)
    .map(([name, members]) => [name, members.filter(matches)] as const)
    .filter(([, members]) => members.length))
  let shown = $derived(groups.reduce((n, [, members]) => n + members.length, 0))
  let invite = $derived(can(store.state, "team:write") && router.canOpen("/team/users/new") && router.isReady("/team/users/new"))
</script>

{#snippet actions()}
  <LinkButton variant="primary" link={linkProps(router, "/team/users/new")}>{t("Invite people")}</LinkButton>
{/snippet}

<div class={pageStack}>
  <PageHeader title={t("Team profile")}
    description={fill(t("{people} across {departments}."), { people: counted(t, store.state.team.length, "{count} person", "{count} people"), departments: counted(t, departments.length, "{count} department", "{count} departments") })}
    actions={invite ? actions : undefined} />
  <div class="flex flex-wrap items-center gap-2">
    <div class="relative w-full sm:w-72">
      <Search {...icon} class="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input type="search" aria-label={t("Search people")} placeholder={t("Search people")} value={search} class="ps-8"
        oninput={(event) => router.setQuery({ q: event.currentTarget.value || null }, { replace: true })} />
    </div>
    <div class="w-full sm:w-52">
      <Choice label={t("Department")} value={department}
        onChange={(value) => router.setQuery({ department: value === "all" ? null : value }, { replace: false })}
        options={[{ value: "all", label: t("All departments") }, ...departments.map(([name]) => ({ value: name, label: dt(name) }))]} />
    </div>
    <span class="text-[13px] text-muted-foreground sm:ms-auto">{counted(t, shown, "{count} person", "{count} people")}</span>
  </div>
  {#if groups.length}
    {#each groups as [name, members], index (name)}
      <section aria-labelledby={`${idBase}-dept-${index}`} class="flex flex-col gap-3">
        <h2 id={`${idBase}-dept-${index}`} class="flex items-baseline gap-2 text-[15px] font-semibold">
          {dt(name)}<span class="text-[13px] font-normal text-muted-foreground tabular-nums">{count(members.length, language())}</span>
        </h2>
        <ul class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {#each members as member (member.id)}
            <li>
              <a {...linkProps(router, userPath(member.id))} class="flex h-full min-w-0 items-center gap-3 rounded-[12px] bg-card p-3.5 shadow-[0_0_0_1px_var(--border)] transition-shadow hover:shadow-[0_0_0_1px_var(--ring)] focus-visible:outline-2 focus-visible:outline-ring">
                <PersonAvatar person={member} size="md" />
                <span class="flex min-w-0 flex-1 flex-col">
                  <span class="truncate text-[13px] font-semibold">{member.name}</span>
                  <span class="truncate text-[12px] text-muted-foreground">{memberTitle(member, language())}</span>
                </span>
                {#if member.status === "invited"}<Badge variant="outline" class="shrink-0">{t("Invited")}</Badge>{/if}
              </a>
            </li>
          {/each}
        </ul>
      </section>
    {/each}
  {:else}
    <Card><CardContent class="py-10 text-center"><Quiet>{t("No one matches that search.")}</Quiet></CardContent></Card>
  {/if}
</div>
