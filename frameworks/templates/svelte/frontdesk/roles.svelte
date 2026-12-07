<script lang="ts">
  import { Plus, Shield } from "@lucide/svelte"
  import { Badge } from "$lib/components/keyframery/badge"
  import { Button } from "$lib/components/keyframery/button"
  import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from "$lib/components/keyframery/card"

  import { count } from "./format"
  import { translate, useLanguage } from "./i18n"
  import { icon, InlineLink, PageHeader, pageStack, PeopleStack } from "./kit"
  import { countKey, usePeopleLabel, usePeopleT } from "./people-strings"
  import RoleEditor from "./role-editor-dialog.svelte"
  import { rolePath, rolesTitle } from "./roles-paths"
  import { can, useStore } from "./store.svelte"

  const store = useStore()
  const t = usePeopleT()
  const label = usePeopleLabel()
  const language = useLanguage()
  let creating = $state(false)
  let allowed = $derived(can(store.state, "team:write"))
</script>

<div class={pageStack}>
  {#snippet actions()}<Button variant="primary" onclick={() => { creating = true }}><Plus {...icon} />{t("Create role")}</Button>{/snippet}
  <PageHeader title={t(rolesTitle)} description={t("Manage what teammates can see and change in the workspace.")}
    actions={allowed ? actions : undefined} />
  <div class="grid gap-[var(--fd-gap)] sm:grid-cols-2 xl:grid-cols-3">
    {#each store.state.roles as role (role.id)}
      {@const members = store.state.team.filter((member) => member.role === role.id)}
      <Card class="gap-4">
        <CardHeader class="gap-1.5">
          <div class="mb-2 flex items-center justify-between gap-3">
            <span class="grid size-8 place-items-center rounded-lg bg-muted text-muted-foreground ring-1 ring-border/70"><Shield {...icon} /></span>
            <Badge variant="outline">{role.builtIn ? t("Built-in") : t("Custom")}</Badge>
          </div>
          <CardTitle>
            {#snippet render({ props, state, children })}<h2 {...props}>{@render children?.(state)}</h2>{/snippet}
            <InlineLink to={rolePath(role.id)} class="text-[15px]">{translate(language(), role.name)}</InlineLink>
          </CardTitle>
          <CardDescription class="min-h-10">
            {#if role.description}<bdi>{label(role.description)}</bdi>
            {:else}{t(countKey(role.permissions.length, "1 permission", "{count} permissions"), { count: count(role.permissions.length, language()) })}{/if}
          </CardDescription>
        </CardHeader>
        <CardFooter class="mt-auto flex min-h-11 justify-between gap-3 border-t border-border/70 pt-4">
          <PeopleStack people={members} limit={4} />
          <p class="ms-auto text-xs tabular-nums text-muted-foreground">{t(countKey(members.length, "1 member", "{count} members"), { count: count(members.length, language()) })}</p>
        </CardFooter>
      </Card>
    {/each}
  </div>
  {#if creating && allowed}<RoleEditor onClose={() => { creating = false }} />{/if}
</div>
