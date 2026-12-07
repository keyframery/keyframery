<script lang="ts">
  import { Copy, Trash2, UserPlus } from "@lucide/svelte"
  import { AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "$lib/components/keyframery/alert-dialog"
  import { Badge } from "$lib/components/keyframery/badge"
  import { Button } from "$lib/components/keyframery/button"
  import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "$lib/components/keyframery/card"

  import type { Role } from "./data"
  import { ErrorPage } from "./errors"
  import { count } from "./format"
  import { translate, useLanguage } from "./i18n"
  import { icon, InlineLink, PageHeader, pageStack, PersonAvatar } from "./kit"
  import { canEditMember, canGrantRole } from "./people-access"
  import { countKey, usePeopleLabel, usePeopleT } from "./people-strings"
  import AssignRoleDialog from "./role-assign-dialog.svelte"
  import RoleEditor from "./role-editor-dialog.svelte"
  import PermissionMatrix from "./role-permission-matrix.svelte"
  import { rolesPath, rolesTitle } from "./roles-paths"
  import { useRouter } from "./router.svelte"
  import { useStore } from "./store.svelte"

  let { id }: { id: string } = $props()
  const store = useStore()
  const router = useRouter()
  const t = usePeopleT()
  const language = useLanguage()
  const label = usePeopleLabel()
  let removed = $state.raw<Role>()
  let role = $derived(store.state.roles.find((entry) => entry.id === id) ?? removed)
  let name = $derived(role ? translate(language(), role.name) : "")
  let grantable = $derived(!!role && canGrantRole(store.state, role))
  let editable = $derived(grantable && id !== "owner" && id !== "admin")
  let members = $derived(store.state.team.filter((member) => member.role === id))
  let candidates = $derived(store.state.team.filter((member) => member.role !== id && member.role !== "owner" && canEditMember(store.state, member)))
  let canAssign = $derived(grantable && id !== "owner" && candidates.length > 0)
  let dialog = $state<"duplicate" | "assign" | null>(null)
  let deleting = $state(false)
  let error = $state("")

  function remove() {
    if (!role) return
    const target = role
    try {
      store.actions.deleteRole(target.id)
      removed = target
      deleting = false
    } catch (cause) {
      error = cause instanceof Error ? cause.message : t("The role could not be deleted.")
    }
  }
</script>

{#if role}
  {@const current = role}
  <div class={pageStack}>
    {#snippet description()}<bdi>{label(current.description)}</bdi>{/snippet}
    {#snippet badges()}<Badge variant="outline">{current.builtIn ? t("Built-in") : t("Custom")}</Badge>{/snippet}
    {#snippet actions()}
      <Button onclick={() => { dialog = "duplicate" }}><Copy {...icon} />{t("Duplicate role")}</Button>
      {#if !current.builtIn && !members.length}
        <Button onclick={() => { error = ""; deleting = true }}><Trash2 {...icon} />{t("Delete role")}</Button>
      {/if}
    {/snippet}
    <PageHeader title={name} description={current.description ? description : undefined}
      back={{ to: rolesPath, label: t(rolesTitle) }} {badges} actions={grantable ? actions : undefined} />
    <div class="grid items-start gap-[var(--fd-gap)] lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
      <PermissionMatrix role={current} {editable} />
      <Card class="gap-3">
        <CardHeader>
          <CardTitle>{#snippet render({ props, state, children })}<h2 {...props}>{@render children?.(state)}</h2>{/snippet}{t("Assigned users")}</CardTitle>
          <CardDescription>{t(countKey(members.length, "1 member", "{count} members"), { count: count(members.length, language()) })}</CardDescription>
        </CardHeader>
        {#if members.length}
          <CardContent>
            <ul class="divide-y divide-border/70">
              {#each members as member (member.id)}
                <li class="flex min-h-11 items-center gap-2.5 py-1.5">
                  <PersonAvatar person={member} size="md" /><InlineLink to={`/team/users/${member.id}`}>{member.name}</InlineLink>
                </li>
              {/each}
            </ul>
          </CardContent>
        {/if}
        {#if canAssign}<CardFooter><Button onclick={() => { dialog = "assign" }}><UserPlus {...icon} />{t("Assign member")}</Button></CardFooter>{/if}
      </Card>
    </div>

    {#if dialog === "duplicate"}<RoleEditor source={current} onClose={() => { dialog = null }} />{/if}
    {#if dialog === "assign"}<AssignRoleDialog role={current} {candidates} onClose={() => { dialog = null }} />{/if}
    <AlertDialog bind:open={deleting} onOpenChangeComplete={(open) => { if (!open && removed) router.navigate(rolesPath) }}>
      <AlertDialogBackdrop />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("Delete {name}?", { name })}</AlertDialogTitle>
          <AlertDialogDescription>{t("This role will be removed from the workspace.")}</AlertDialogDescription>
        </AlertDialogHeader>
        {#if error}<p role="alert" class="mt-3 text-[13px] text-destructive">{error}</p>{/if}
        <AlertDialogFooter>
          <AlertDialogClose>{t("Cancel")}</AlertDialogClose>
          <Button variant="destructive" data-agent-confirm={`Deletes the unassigned role ${current.name}`} onclick={remove}>{t("Delete role")}</Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>
{:else}
  <ErrorPage code="404" />
{/if}
