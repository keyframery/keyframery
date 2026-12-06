<script lang="ts">
  import { Check } from "@lucide/svelte"
  import { untrack } from "svelte"
  import { AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "$lib/components/keyframery/alert-dialog"
  import { Button } from "$lib/components/keyframery/button"
  import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "$lib/components/keyframery/card"
  import { Checkbox } from "$lib/components/keyframery/checkbox"
  import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "$lib/components/keyframery/table"

  import type { Permission, Role } from "./data"
  import { count } from "./format"
  import { translate, useLanguage } from "./i18n"
  import { icon } from "./kit"
  import { permissionAreas } from "./people-access"
  import { countKey, usePeopleLabel, usePeopleT } from "./people-strings"
  import { can, useStore } from "./store.svelte"

  let { role, editable }: { role: Role; editable: boolean } = $props()
  const store = useStore()
  const t = usePeopleT()
  const label = usePeopleLabel()
  const language = useLanguage()
  let draft = $state.raw<Permission[]>(untrack(() => role.permissions))
  let confirm = $state(false)
  let error = $state("")
  let dirty = $derived(draft.length !== role.permissions.length || draft.some((permission) => !role.permissions.includes(permission)))
  let memberCount = $derived(store.state.team.filter((member) => member.role === role.id).length)
  let roleName = $derived(translate(language(), role.name))

  $effect(() => { draft = role.permissions })

  function change(permission: Permission, read: Permission, write: Permission | null, checked: boolean) {
    draft = checked
      ? [...new Set([...draft, permission, read])]
      : draft.filter((value) => value !== permission && (permission !== read || value !== write))
    error = ""
  }

  function save() {
    try {
      store.actions.updateRole(role.id, { permissions: draft })
      confirm = false
    } catch (cause) {
      error = cause instanceof Error ? cause.message : t("The permissions could not be saved.")
    }
  }
</script>

<Card class="min-w-0 gap-3">
  <CardHeader>
    <CardTitle>{#snippet render({ props, state, children })}<h2 {...props}>{@render children?.(state)}</h2>{/snippet}{t("Permission matrix")}</CardTitle>
    <CardDescription>{editable ? t("Manage includes permission to view.") : t("Access granted to this role.")}</CardDescription>
  </CardHeader>
  <CardContent>
    <Table aria-label={t("Permission matrix")} class="[--table-height:2.25rem]">
      <TableHeader>
        <TableRow>
          <TableHead scope="col" class="text-start">{t("Area")}</TableHead>
          <TableHead scope="col" class="w-20 text-center">{t("View")}</TableHead>
          <TableHead scope="col" class="w-20 text-center">{t("Manage")}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {#each permissionAreas as { label: area, read, write } (area)}
          <TableRow>
            <TableCell class="font-medium">{label(area)}</TableCell>
            {#each [read, write] as permission, index (index)}
              <TableCell class="px-3! text-center">
                {#if permission && editable}
                  <span class="inline-flex align-middle">
                    <Checkbox aria-label={t("{action} {area}", { action: index === 0 ? t("View") : t("Manage"), area: label(area) })}
                      checked={draft.includes(permission)} disabled={!can(store.state, permission) || !can(store.state, read)}
                      onCheckedChange={(checked) => change(permission, read, write, checked === true)} />
                  </span>
                {:else if permission && role.permissions.includes(permission)}
                  <span class="inline-flex items-center"><Check {...icon} class="text-foreground" /><span class="sr-only">{t("Allowed")}</span></span>
                {:else}
                  <span class="text-muted-foreground">{#if permission}—{:else}<span class="sr-only">{t("Not available")}</span>{/if}</span>
                {/if}
              </TableCell>
            {/each}
          </TableRow>
        {/each}
      </TableBody>
    </Table>
  </CardContent>
  {#if editable}
    <CardFooter class="flex flex-wrap justify-end gap-2 border-t border-border/70 pt-3">
      <Button disabled={!dirty} onclick={() => { draft = role.permissions; error = "" }}>{t("Discard changes")}</Button>
      <Button variant="primary" disabled={!dirty} onclick={() => { confirm = true }}>{t("Save permissions")}</Button>
    </CardFooter>
  {/if}
  <AlertDialog bind:open={confirm}>
    <AlertDialogBackdrop />
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>{t("Save these permissions?")}</AlertDialogTitle>
        <AlertDialogDescription>{memberCount
          ? t("The changes apply immediately to {members} with the {role} role.", { members: t(countKey(memberCount, "1 member", "{count} members"), { count: count(memberCount, language()) }), role: roleName })
          : t("These permissions apply when someone is assigned the {role} role.", { role: roleName })}</AlertDialogDescription>
      </AlertDialogHeader>
      {#if error}<p role="alert" class="mt-3 text-[13px] text-destructive">{error}</p>{/if}
      <AlertDialogFooter>
        <AlertDialogClose>{t("Cancel")}</AlertDialogClose>
        <Button variant="primary" data-agent-confirm={`Changes workspace access for the ${role.name} role`} onclick={save}>{t("Save permissions")}</Button>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</Card>
