"use client"

import { Check, Copy, Plus, Shield, Trash2, UserPlus } from "lucide-react"
import * as React from "react"

import { AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { AvatarGroup } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"

import type { Member, Permission, Role } from "./data"
import { ErrorPage } from "./errors"
import { count } from "./format"
import { translate, useLanguage } from "./i18n"
import { Choice, icon, InlineLink, LabelledField, PageHeader, pageStack, PersonAvatar } from "./kit"
import { canEditMember, canGrantRole, permissionAreas } from "./people-access"
import { countKey, usePeopleLabel, usePeopleT } from "./people-strings"
import { stripIsolates } from "./store-messages"
import { type RouteDef, useRouter } from "./router"
import { can, useStore } from "./store"

const rolesPath = "/team/roles"
const rolesTitle = "Roles & permissions"

function RolesPage() {
  const { state } = useStore()
  const t = usePeopleT()
  const [creating, setCreating] = React.useState(false)
  const allowed = can(state, "team:write")

  return (
    <div className={pageStack}>
      <PageHeader
        title={t(rolesTitle)} description={t("Manage what teammates can see and change in the workspace.")}
        actions={allowed && <Button variant="primary" onClick={() => setCreating(true)}><Plus {...icon} />{t("Create role")}</Button>}
      />
      <div className="grid gap-[var(--fd-gap)] sm:grid-cols-2 xl:grid-cols-3">
        {state.roles.map((role) => <RoleCard key={role.id} role={role} members={state.team.filter((member) => member.role === role.id)} />)}
      </div>
      {creating && allowed && <RoleEditorDialog onClose={() => setCreating(false)} />}
    </div>
  )
}

function RoleCard({ role, members }: { role: Role; members: Member[] }) {
  const readerLanguage = useLanguage()
  const language = useLanguage()
  const t = usePeopleT()
  const label = usePeopleLabel()
  const name = translate(language, role.name)

  return (
    <Card className="gap-4">
      <CardHeader className="gap-1.5">
        <div className="mb-2 flex items-center justify-between gap-3">
          <span className="grid size-8 place-items-center rounded-lg bg-muted text-muted-foreground ring-1 ring-border/70"><Shield {...icon} /></span>
          <Badge variant="outline">{role.builtIn ? t("Built-in") : t("Custom")}</Badge>
        </div>
        <CardTitle render={<h2 />}>
          <InlineLink to={`${rolesPath}/${role.id}`} className="text-[15px]">{name}</InlineLink>
        </CardTitle>
        <CardDescription className="min-h-10">{role.description ? <bdi>{label(role.description)}</bdi> : t(countKey(role.permissions.length, "1 permission", "{count} permissions"), { count: role.permissions.length })}</CardDescription>
      </CardHeader>
      <CardFooter className="mt-auto flex min-h-11 justify-between gap-3 border-t border-border/70 pt-4">
        {members.length > 0 &&
          <AvatarGroup aria-label={members.slice(0, 5).map(({ name }) => name).join(", ")} className="[--avatar-ring:var(--card)] rtl:[&>*:not(:first-child)]:ml-0 rtl:[&>*:not(:first-child)]:-mr-1">
            {members.slice(0, 5).map((member) => <PersonAvatar key={member.id} person={member} />)}
          </AvatarGroup>}
        <p className="ms-auto text-xs tabular-nums text-muted-foreground">{t(countKey(members.length, "1 member", "{count} members"), { count: count(members.length, readerLanguage) })}</p>
      </CardFooter>
    </Card>
  )
}

function RoleEditorDialog({ source, onClose }: { source?: Role; onClose: () => void }) {
  const { state, actions } = useStore()
  const router = useRouter()
  const t = usePeopleT()
  const label = usePeopleLabel()
  const [name, setName] = React.useState(source ? stripIsolates(t("{name} copy", { name: label(source.name) })) : "")
  const [description, setDescription] = React.useState("")
  const [error, setError] = React.useState("")
  const [failure, setFailure] = React.useState("")

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) return setError(t("Enter a role name."))
    if (state.roles.some((role) => role.name.toLowerCase() === trimmed.toLowerCase())) return setError(t("Choose a name that isn’t already in use."))
    try {
      const role = source
        ? actions.duplicateRole(source.id, trimmed)
        : actions.createRole({ name: trimmed, description: description.trim(), permissions: [] })
      onClose()
      router.navigate(`${rolesPath}/${role.id}`)
    } catch (error) {
      setFailure(error instanceof Error ? error.message : t("The role could not be saved."))
    }
  }

  const title = source ? t("Duplicate role") : t("Create role")
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogBackdrop />
      <DialogContent>
        <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{source ? t("Copy the permissions from {name} into a new role.", { name: label(source.name) }) : t("Name the role, then choose its permissions.")}</DialogDescription>
          </DialogHeader>
          <LabelledField label={t("Role name")} error={error}>
            <Input value={name} maxLength={60} onChange={(event) => { setName(event.target.value); setError(""); setFailure("") }} />
          </LabelledField>
          {!source && <LabelledField label={t("Description")}>
            <Textarea value={description} maxLength={200} rows={3} onChange={(event) => setDescription(event.target.value)} />
          </LabelledField>}
          {failure && <p role="alert" className="text-[13px] text-destructive">{failure}</p>}
          <DialogFooter>
            <DialogClose>{t("Cancel")}</DialogClose>
            <Button variant="primary" type="submit" data-agent-confirm={source ? `Copies the permissions from ${source.name} into a new role` : "Creates a new role with no access"}>{title}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function RolePage({ id }: { id: string }) {
  const { state } = useStore()
  const role = state.roles.find((entry) => entry.id === id)
  if (!role) return <ErrorPage code="404" />
  return <RoleDetail key={id} role={role} />
}

function RoleDetail({ role }: { role: Role }) {
  const readerLanguage = useLanguage()
  const { state, actions } = useStore()
  const router = useRouter()
  const t = usePeopleT()
  const label = usePeopleLabel()
  const language = useLanguage()
  const name = translate(language, role.name)
  const editable = canGrantRole(state, role) && role.id !== "owner" && role.id !== "admin"
  const members = state.team.filter((member) => member.role === role.id)
  const candidates = state.team.filter((member) => member.role !== role.id && member.role !== "owner" && canEditMember(state, member))
  const canAssign = canGrantRole(state, role) && role.id !== "owner" && candidates.length > 0
  const [dialog, setDialog] = React.useState<"duplicate" | "delete" | "assign" | null>(null)
  const [error, setError] = React.useState("")

  function remove() {
    try {
      actions.deleteRole(role.id)
      router.navigate(rolesPath)
    } catch (error) {
      setError(error instanceof Error ? error.message : t("The role could not be deleted."))
    }
  }

  return (
    <div className={pageStack}>
      <PageHeader
        title={name} description={role.description && <bdi>{label(role.description)}</bdi>} back={{ to: rolesPath, label: t(rolesTitle) }}
        badges={<Badge variant="outline">{role.builtIn ? t("Built-in") : t("Custom")}</Badge>}
        actions={canGrantRole(state, role) && (
          <>
            <Button onClick={() => setDialog("duplicate")}><Copy {...icon} />{t("Duplicate role")}</Button>
            {!role.builtIn && !members.length && <Button onClick={() => { setError(""); setDialog("delete") }}>
              <Trash2 {...icon} />{t("Delete role")}
            </Button>}
          </>
        )}
      />
      <div className="grid items-start gap-[var(--fd-gap)] lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <PermissionMatrix key={role.permissions.join(",")} role={role} editable={editable} />
        <Card className="gap-3">
          <CardHeader>
            <CardTitle render={<h2 />}>{t("Assigned users")}</CardTitle>
            <CardDescription>{t(countKey(members.length, "1 member", "{count} members"), { count: count(members.length, readerLanguage) })}</CardDescription>
          </CardHeader>
          {members.length > 0 && (
            <CardContent>
              <ul className="divide-y divide-border/70">
                {members.map((member) => (
                  <li key={member.id} className="flex min-h-11 items-center gap-2.5 py-1.5">
                    <PersonAvatar person={member} size="md" />
                    <InlineLink to={`/team/users/${member.id}`}>{member.name}</InlineLink>
                  </li>
                ))}
              </ul>
            </CardContent>
          )}
          {canAssign && <CardFooter>
            <Button onClick={() => setDialog("assign")}><UserPlus {...icon} />{t("Assign member")}</Button>
          </CardFooter>}
        </Card>
      </div>
      {dialog === "duplicate" && <RoleEditorDialog source={role} onClose={() => setDialog(null)} />}
      {dialog === "assign" && canAssign && <AssignRoleDialog role={role} candidates={candidates} onClose={() => setDialog(null)} />}
      <AlertDialog open={dialog === "delete"} onOpenChange={(open) => !open && setDialog(null)}>
        <AlertDialogBackdrop />
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("Delete {name}?", { name })}</AlertDialogTitle>
            <AlertDialogDescription>{t("This role will be removed from the workspace.")}</AlertDialogDescription>
          </AlertDialogHeader>
          {error && <p role="alert" className="mt-3 text-[13px] text-destructive">{error}</p>}
          <AlertDialogFooter>
            <AlertDialogClose>{t("Cancel")}</AlertDialogClose>
            <Button variant="destructive" data-agent-confirm={`Deletes the unassigned role ${role.name}`} onClick={remove}>{t("Delete role")}</Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function PermissionMatrix({ role, editable }: { role: Role; editable: boolean }) {
  const readerLanguage = useLanguage()
  const { state, actions } = useStore()
  const t = usePeopleT()
  const label = usePeopleLabel()
  const language = useLanguage()
  const roleName = translate(language, role.name)
  const [draft, setDraft] = React.useState(role.permissions)
  const [confirm, setConfirm] = React.useState(false)
  const [error, setError] = React.useState("")
  const dirty = draft.length !== role.permissions.length || draft.some((permission) => !role.permissions.includes(permission))
  const roleMemberCount = state.team.filter((member) => member.role === role.id).length

  function change(permission: Permission, read: Permission, write: Permission | null, checked: boolean) {
    setDraft((previous) => checked
      ? [...new Set([...previous, permission, read])]
      : previous.filter((value) => value !== permission && (permission !== read || value !== write)))
    setError("")
  }

  function save() {
    try {
      actions.updateRole(role.id, { permissions: draft })
      setConfirm(false)
    } catch (error) {
      setError(error instanceof Error ? error.message : t("The permissions could not be saved."))
    }
  }

  return (
    <Card className="min-w-0 gap-3">
      <CardHeader>
        <CardTitle render={<h2 />}>{t("Permission matrix")}</CardTitle>
        <CardDescription>{editable ? t("Manage includes permission to view.") : t("Access granted to this role.")}</CardDescription>
      </CardHeader>
      <CardContent>
        <Table aria-label={t("Permission matrix")} className="[--table-height:2.25rem]">
          <TableHeader>
            <TableRow>
              <TableHead scope="col" className="text-start">{t("Area")}</TableHead>
              <TableHead scope="col" className="w-20 text-center">{t("View")}</TableHead>
              <TableHead scope="col" className="w-20 text-center">{t("Manage")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {permissionAreas.map(({ label: area, read, write }) => (
              <TableRow key={area}>
                <TableCell className="font-medium">{label(area)}</TableCell>
                {[read, write].map((permission, index) => (
                  <TableCell key={index} className="px-3! text-center">
                    {permission && editable ? (
                      <span className="inline-flex align-middle">
                        <Checkbox
                          aria-label={t("{action} {area}", { action: index === 0 ? t("View") : t("Manage"), area: label(area) })}
                          checked={draft.includes(permission)}
                          disabled={!can(state, permission) || !can(state, read)}
                          onCheckedChange={(checked) => change(permission, read, write, checked === true)}
                        />
                      </span>
                    ) : permission && role.permissions.includes(permission) ? (
                      <span className="inline-flex items-center">
                        <Check {...icon} className="text-foreground" /><span className="sr-only">{t("Allowed")}</span>
                      </span>
                    ) : <span className="text-muted-foreground">{permission ? "—" : <span className="sr-only">{t("Not available")}</span>}</span>}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
      {editable && <CardFooter className="flex flex-wrap justify-end gap-2 border-t border-border/70 pt-3">
        <Button disabled={!dirty} onClick={() => { setDraft(role.permissions); setError("") }}>{t("Discard changes")}</Button>
        <Button variant="primary" disabled={!dirty} onClick={() => setConfirm(true)}>{t("Save permissions")}</Button>
      </CardFooter>}
      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogBackdrop />
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("Save these permissions?")}</AlertDialogTitle>
            <AlertDialogDescription>{roleMemberCount
              ? t("The changes apply immediately to {members} with the {role} role.", { members: t(countKey(roleMemberCount, "1 member", "{count} members"), { count: count(roleMemberCount, readerLanguage) }), role: roleName })
              : t("These permissions apply when someone is assigned the {role} role.", { role: roleName })}</AlertDialogDescription>
          </AlertDialogHeader>
          {error && <p role="alert" className="mt-3 text-[13px] text-destructive">{error}</p>}
          <AlertDialogFooter>
            <AlertDialogClose>{t("Cancel")}</AlertDialogClose>
            <Button variant="primary" data-agent-confirm={`Changes workspace access for the ${role.name} role`} onClick={save}>{t("Save permissions")}</Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  )
}

function AssignRoleDialog({ role, candidates, onClose }: { role: Role; candidates: Member[]; onClose: () => void }) {
  const { state, actions } = useStore()
  const t = usePeopleT()
  const language = useLanguage()
  const [memberId, setMemberId] = React.useState<string | null>(null)
  const [error, setError] = React.useState("")
  const member = candidates.find((candidate) => candidate.id === memberId)
  const previous = state.roles.find((entry) => entry.id === member?.role)
  const roleName = translate(language, role.name)

  function assign() {
    if (!member) return
    try {
      actions.changeRole(member.id, role.id)
      onClose()
    } catch (error) {
      setError(error instanceof Error ? error.message : t("The role could not be assigned."))
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogBackdrop />
      <DialogContent>
        <div className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>{t("Assign {role}", { role: roleName })}</DialogTitle>
            <DialogDescription>{t("Choose a teammate. Their access changes immediately.")}</DialogDescription>
          </DialogHeader>
          <LabelledField label={t("User")} hint={member && previous && `${member.name}: ${translate(language, previous.name)} → ${roleName}`} error={error}>
            <Choice label={t("User")} options={candidates.map((candidate) => ({ value: candidate.id, label: candidate.name }))} value={memberId}
              onChange={(value) => { setMemberId(value); setError("") }} placeholder={t("Choose a user")} />
          </LabelledField>
          <DialogFooter>
            <DialogClose>{t("Cancel")}</DialogClose>
            <Button variant="primary" disabled={!member} data-agent-confirm={member ? `Changes ${member.name}’s workspace role to ${role.name}` : undefined} onClick={assign}>{t("Assign role")}</Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export const rolesRoutes: RouteDef[] = [
  { pattern: rolesPath, title: rolesTitle, permission: "team:read", render: () => <RolesPage /> },
  { pattern: `${rolesPath}/:id`, title: "Role", permission: "team:read", crumbs: () => [{ label: rolesTitle, to: rolesPath }, { label: "Role" }], render: ({ params }) => <RolePage id={params.id} /> },
]
