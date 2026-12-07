<script lang="ts">
  import { Pencil, UserMinus } from "@lucide/svelte"
  import { AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "$lib/components/keyframery/alert-dialog"
  import { Badge } from "$lib/components/keyframery/badge"
  import { Button } from "$lib/components/keyframery/button"
  import { Card, CardContent, CardDescription, CardHeader, CardTitle, type CardTitleProps } from "$lib/components/keyframery/card"
  import { Tabs, TabsList, TabsPanel, TabsPanels, TabsTab } from "$lib/components/keyframery/tabs"

  import type { Member, SecurityEvent } from "./data"
  import { ErrorPage } from "./errors"
  import { date, when } from "./format"
  import { translate, useLanguage } from "./i18n"
  import { memberTitle } from "./team-kit"
  import { icon, InlineLink, PageHeader, pageStack, PersonAvatar } from "./kit"
  import LinkButton from "./link-button.svelte"
  import { canEditMember, permissionAreas } from "./people-access"
  import { usePeopleLabel, usePeopleT } from "./people-strings"
  import { linkProps, useRouter } from "./router.svelte"
  import { can, useStore } from "./store.svelte"
  import InfoSection from "./user-info-section.svelte"
  import UserStatus from "./user-status.svelte"
  import { userPath, usersPath } from "./users-paths"

  let { id }: { id: string } = $props()
  const store = useStore()
  const router = useRouter()
  const t = usePeopleT()
  const language = useLanguage()
  const label = usePeopleLabel()
  const tabs = ["overview", "security", "activity", "permissions"] as const
  let removal = $state.raw<Member>()
  let removing = $state(false)
  let removed = $state(false)
  let error = $state("")
  let member = $derived(store.state.team.find((person) => person.id === id) ?? (removed ? removal : undefined))
  let removable = $derived(!!member && canEditMember(store.state, member) && member.role !== "owner" && member.id !== store.state.session?.memberId)
  let role = $derived(store.state.roles.find((entry) => entry.id === member?.role))
  let selected = $derived(tabs.find((key) => key === router.query.get("tab")) ?? "overview")
  let account = $derived(store.state.session?.memberId === id || can(store.state, "team:write") ? store.state.accounts[id] : undefined)
  let activity: (SecurityEvent & { to?: string })[] = $derived([
    ...store.state.feed.filter((entry) => entry.authorId === id && router.canOpen(`/team/feed/${entry.id}`)).map((entry) => ({
      id: entry.id, title: entry.title, detail: entry.body, at: entry.at, to: `/team/feed/${entry.id}`,
    })),
    ...store.state.activities.filter((entry) => entry.ownerId === id && router.canOpen(`/crm/activities/${entry.id}`)).map((entry) => ({
      id: entry.id, title: entry.title, detail: entry.body, at: entry.completedAt ?? entry.createdAt, to: `/crm/activities/${entry.id}`,
    })),
    ...(account?.securityLog ?? []),
  ].sort((a, b) => b.at.localeCompare(a.at)))

  function remove() {
    if (!removal) return
    try {
      store.actions.removeMember(removal.id)
      removed = true
      removing = false
    } catch (cause) {
      error = cause instanceof Error ? cause.message : t("The user could not be removed.")
    }
  }

  function finishRemoval(open: boolean) {
    if (open) return
    if (removed) router.navigate(usersPath)
    else removal = undefined
  }

</script>

{#snippet roleLink()}
  {#if role}<InlineLink to={`/team/roles/${role.id}`}>{translate(language(), role.name)}</InlineLink>{/if}
{/snippet}
{#snippet h2({ props, state, children }: Parameters<NonNullable<CardTitleProps["render"]>>[0])}
  <h2 {...props}>{@render children?.(state)}</h2>
{/snippet}
{#if member}
  {@const person = member}
  <div class={pageStack}>
    {#snippet lead()}<PersonAvatar person={person} size="lg" />{/snippet}
    {#snippet badges()}<UserStatus status={person.status} />{/snippet}
    {#snippet actions()}
      {#if removable}<Button onclick={() => { removal = person; error = ""; removing = true }}><UserMinus {...icon} />{t("Remove user")}</Button>{/if}
      <LinkButton link={linkProps(router, `${userPath(id)}/edit`)}><Pencil {...icon} />{t("Edit user")}</LinkButton>
    {/snippet}
    <PageHeader title={person.name} description={[memberTitle(person, language()), person.department && translate(language(), person.department)].filter(Boolean).join(" · ") || person.email}
      {lead} {badges} back={{ to: usersPath, label: t("Users") }}
      actions={canEditMember(store.state, person) ? actions : undefined} />
    <Tabs value={selected} onValueChange={(value) => typeof value === "string" && router.setQuery({ tab: value === "overview" ? null : value })}>
      <TabsList aria-label={t("User profile")} class="max-w-full overflow-x-auto">
        <TabsTab value="overview" class="px-2.5 sm:px-3">{t("Overview")}</TabsTab>
        <TabsTab value="security" class="px-2.5 sm:px-3">{t("Security")}</TabsTab>
        <TabsTab value="activity" class="px-2.5 sm:px-3">{t("Activity")}</TabsTab>
        <TabsTab value="permissions" class="px-2.5 sm:px-3">{t("Permissions")}</TabsTab>
      </TabsList>
      <TabsPanels>
        <TabsPanel value="overview">
          <div class="grid gap-[var(--fd-gap)] lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            {#snippet email()}<bdi>{person.email}</bdi>{/snippet}
            {#snippet phone()}<bdi>{person.phone}</bdi>{/snippet}
            {#snippet lastActive()}<bdi>{when(person.lastActive, language())}</bdi>{/snippet}
            <InfoSection title={t("Contact details")} items={[
              [t("Email"), email], [t("Phone"), person.phone ? phone : undefined], [t("Time zone"), person.timezone], [t("About"), person.bio],
            ]} />
            <InfoSection title={t("Workspace access")} items={[
              [t("Role"), role ? roleLink : undefined], [t("Department"), person.department && translate(language(), person.department)], [t("Last active"), person.status !== "invited" && lastActive],
            ]} />
          </div>
        </TabsPanel>
        <TabsPanel value="security">
          <div class="grid gap-[var(--fd-gap)] lg:grid-cols-2">
            <InfoSection title={t("Account security")} items={[
              [t("Email verification"), person.emailVerifiedAt ? t("Verified {date}", { date: date(person.emailVerifiedAt, language()) }) : t("Pending verification")],
              [t("Two-step verification"), account ? account.twoStep ? t("Enabled") : t("Off") : undefined],
            ]} />
            {#if account}<InfoSection title={t("Active sessions")} items={account.sessions.map((session) => [
              session.device, session.browser, session.current ? t("This session") : when(session.lastActive, language()),
            ])} empty={t("No active sessions.")} />{/if}
          </div>
        </TabsPanel>
        <TabsPanel value="activity">
          <Card class="max-w-3xl gap-3">
            <CardHeader><CardTitle render={h2}>{t("Recent activity")}</CardTitle></CardHeader>
            <CardContent>
              {#if activity.length}
                <ul class="divide-y divide-border/70">
                  {#each activity as event (event.id)}
                    <li class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3 first:pt-0 last:pb-0">
                      <div class="min-w-0 flex-1 basis-48">
                        {#if event.to}<InlineLink to={event.to}>{event.title}</InlineLink>
                        {:else}<p class="text-[13px] font-medium">{event.title}</p>{/if}
                        <p class="text-xs/5 text-muted-foreground">{event.detail}</p>
                      </div>
                      <bdi><time datetime={event.at} class="text-xs text-muted-foreground">{when(event.at, language())}</time></bdi>
                    </li>
                  {/each}
                </ul>
              {:else}<p class="text-[13px] text-muted-foreground">{t("No activity to show for this user.")}</p>{/if}
            </CardContent>
          </Card>
        </TabsPanel>
        <TabsPanel value="permissions">
          <Card class="max-w-3xl gap-3">
            <CardHeader>
              <CardTitle render={h2}>{t("Permissions")}</CardTitle>
              <CardDescription>{#if role?.description}<bdi>{label(role.description)}</bdi>{:else}{t("This user has no permissions.")}{/if}</CardDescription>
            </CardHeader>
            <CardContent>
              {#if role}<p class="mb-3 text-[13px] text-muted-foreground">{t("Role")} · {@render roleLink()}</p>{/if}
              <ul class="grid gap-x-5 sm:grid-cols-2">
                {#each permissionAreas as { label: area, read, write } (area)}
                  {@const reads = role?.permissions.includes(read)}
                  {@const writes = write && role?.permissions.includes(write)}
                  {#if reads || writes}
                    <li class="flex min-h-10 items-center justify-between gap-3 border-t border-border/70 py-1 text-[13px]">
                      {label(area)}<Badge variant="outline">{reads && writes ? t("View and manage") : writes ? t("Manage") : t("View")}</Badge>
                    </li>
                  {/if}
                {/each}
              </ul>
            </CardContent>
          </Card>
        </TabsPanel>
      </TabsPanels>
    </Tabs>
  </div>
{:else}
  <ErrorPage code="404" />
{/if}

<AlertDialog open={removing} onOpenChange={(next) => { removing = next }} onOpenChangeComplete={finishRemoval}>
  <AlertDialogBackdrop />
  <AlertDialogContent>
    {#if removal}
      <AlertDialogHeader>
        <AlertDialogTitle>{t("Remove {name}?", { name: removal.name })}</AlertDialogTitle>
        <AlertDialogDescription>{t("{name} loses access right away. Records they own or are assigned to move to you, and they leave every channel, conversation, event and file share.", { name: removal.name })}</AlertDialogDescription>
      </AlertDialogHeader>
      {#if error}<p role="alert" class="mt-3 text-[13px] text-destructive">{error}</p>{/if}
      <AlertDialogFooter>
        <AlertDialogClose>{t("Keep user")}</AlertDialogClose>
        <Button variant="destructive" data-agent-confirm={`Removes ${removal.name} from the workspace and moves their records to you`} onclick={remove}>{t("Remove user")}</Button>
      </AlertDialogFooter>
    {/if}
  </AlertDialogContent>
</AlertDialog>
