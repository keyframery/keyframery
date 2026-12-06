"use client"

import { Download, Ellipsis, MailPlus, Upload } from "lucide-react"
import * as React from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { FileInput, FileInputDropzone, FileInputDropzoneIcon, FileInputItem, FileInputItemRemove, FileInputList, FileInputTrigger } from "@/components/ui/file-input"
import { Input } from "@/components/ui/input"
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/ui/menu"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

import { isEmail } from "./auth-service"
import type { Member, RoleId } from "./data"
import { count, date } from "./format"
import { translate, useLanguage, useT } from "./i18n"
import { Choice, csvCell, downloadText, icon, LabelledField, PersonAvatar } from "./kit"
import { readMemberCsv } from "./settings-csv"
import { RemovalDialog } from "./settings-kit"
import { can, me, useStore, type State } from "./store"

function roleOptions(state: State) {
  return state.roles
    .filter(({ id, permissions }) => id !== "owner" && permissions.every((permission) => can(state, permission)))
    .map(({ id, name, builtIn }) => ({ value: id, label: builtIn ? translate(state.appearance.language, name) : name }))
}

function availableSeats(state: State) {
  const plan = state.plans.find(({ id }) => id === state.workspacePlanId)
  return plan ? Math.max(0, plan.seats - state.team.length) : Infinity
}

export function TeamSettings() {
  const { state, actions } = useStore()
  const t = useT()
  const language = useLanguage()
  const person = me(state)
  const writable = can(state, "team:write")
  const seats = availableSeats(state)
  const [inviting, setInviting] = React.useState(false)
  const [importing, setImporting] = React.useState(false)
  const [editing, setEditing] = React.useState<Member | null>(null)
  const [removing, setRemoving] = React.useState<Member | null>(null)
  return (
    <>
      <Card className="gap-3">
        <CardHeader className="max-sm:has-data-[slot=card-action]:grid-cols-1">
          <CardTitle>{t("Members")}</CardTitle>
          <CardDescription>
            {t("{count} members").replace("{count}", count(state.team.length, language))}
            {Number.isFinite(seats) && <> · {t("{count} seats available").replace("{count}", count(seats, language))}</>}
          </CardDescription>
          {writable && (
            <CardAction className="flex flex-wrap gap-2 max-sm:col-start-1 max-sm:row-start-3 max-sm:mt-2 max-sm:justify-self-start">
              <Button disabled={!seats} onClick={() => setImporting(true)}><Upload {...icon} />{t("Import CSV")}</Button>
              <Button variant="primary" disabled={!seats} onClick={() => setInviting(true)}><MailPlus {...icon} />{t("Invite member")}</Button>
            </CardAction>
          )}
        </CardHeader>
        <CardContent className="overflow-x-auto px-[calc(var(--card-padding,1.25rem)-0.75rem)]">
          <Table aria-label={t("Members")} className="w-full [--table-height:var(--fd-row-tall,3.5rem)]">
            <TableHeader>
              <TableRow>
                <TableHead className="text-start">{t("Person")}</TableHead>
                <TableHead className="px-1.5 text-start sm:w-40">{t("Role")}</TableHead>
                <TableHead className="hidden text-start md:table-cell">{t("Last active")}</TableHead>
                {writable && <TableHead className="w-9 px-1 sm:w-14"><span className="sr-only">{t("Actions")}</span></TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {state.team.map((member) => {
                const self = person?.id === member.id
                const role = state.roles.find(({ id }) => id === member.role)
                const manageable = !self && member.role !== "owner" && role?.permissions.every((permission) => can(state, permission))
                return (
                  <TableRow key={member.id}>
                    <TableCell className="w-full max-w-0 py-2 sm:w-auto sm:max-w-none">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <PersonAvatar person={member} size="md" />
                        <span className="flex min-w-0 flex-col gap-0.5">
                          <span className="flex min-w-0 flex-wrap items-center gap-1.5 whitespace-normal font-medium">
                            {member.name}
                            {self && <span className="text-xs font-normal text-muted-foreground">{t("(you)")}</span>}
                            {member.status === "invited" && <Badge variant="outline">{t("Invited")}</Badge>}
                            {member.status === "unverified" && <Badge variant="outline">{t("Unverified")}</Badge>}
                          </span>
                          <bdi className="truncate text-xs text-muted-foreground">{member.email}</bdi>
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="px-1.5 whitespace-normal text-muted-foreground">{role?.builtIn ? translate(language, role.name) : role?.name ?? member.role}</TableCell>
                    <TableCell className="hidden text-muted-foreground md:table-cell">{date(member.lastActive, language)}</TableCell>
                    {writable && (
                      <TableCell className="px-1 text-end">
                        {manageable && (
                          <Menu>
                            <MenuTrigger
                              aria-label={t("Manage {name}").replace("{name}", member.name)}
                              render={<Button variant="ghost" size="icon-sm" />}
                            ><Ellipsis {...icon} /></MenuTrigger>
                            <MenuContent align="end">
                              <MenuItem onClick={() => setEditing(member)}>{t("Change role")}</MenuItem>
                              <MenuItem onClick={() => setRemoving(member)}>{t("Remove member")}</MenuItem>
                            </MenuContent>
                          </Menu>
                        )}
                      </TableCell>
                    )}
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      {inviting && writable && <InviteDialog onClose={() => setInviting(false)} />}
      {importing && writable && <ImportDialog onClose={() => setImporting(false)} />}
      {editing && writable && <RoleDialog member={editing} onClose={() => setEditing(null)} />}
      <RemovalDialog
        removal={removing && writable ? {
          title: t("Remove {name}?").replace("{name}", removing.name),
          description: t("They will lose access to this workspace."),
          label: t("Remove member"), confirm: `Removes ${removing.name} from the team`,
          run: () => actions.removeMember(removing.id),
        } : null}
        onClose={() => setRemoving(null)}
      />
    </>
  )
}

function InviteDialog({ onClose }: { onClose: () => void }) {
  const { state, actions } = useStore()
  const t = useT()
  const options = roleOptions(state)
  const [draft, setDraft] = React.useState({ name: "", email: "", role: options.find(({ value }) => value === "member")?.value ?? options[0]?.value ?? "" })
  const [error, setError] = React.useState("")
  const [actionError, setActionError] = React.useState("")
  const role = options.find(({ value }) => value === draft.role)
  function submit(event: React.FormEvent) {
    event.preventDefault()
    const email = draft.email.trim().toLowerCase()
    if (!isEmail(email)) return setError(t("Enter a valid email address."))
    if (state.team.some((member) => member.email.toLowerCase() === email)) return setError(t("A teammate already uses that address."))
    if (!role || !availableSeats(state)) return
    try {
      actions.inviteMember(email, role.value, draft.name.trim() || undefined)
      onClose()
    } catch {
      setActionError(t("The invitation could not be created. Review the details and try again."))
    }
  }
  return (
    <Dialog open onOpenChange={(next) => !next && onClose()}>
      <DialogBackdrop />
      <DialogContent>
        <form noValidate onSubmit={submit} className="flex flex-col gap-5">
          <DialogHeader>
            <DialogTitle>{t("Invite to the team")}</DialogTitle>
            <DialogDescription>{t("Choose a role for your new teammate.")}</DialogDescription>
          </DialogHeader>
          <LabelledField label={t("Name")} hint={t("Optional")}>
            <Input autoComplete="name" maxLength={100} value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} />
          </LabelledField>
          <LabelledField label={t("Email")} error={error}>
            <Input autoComplete="email" type="email" dir="ltr" maxLength={254} value={draft.email} onChange={(event) => { setDraft({ ...draft, email: event.target.value }); setError("") }} />
          </LabelledField>
          <LabelledField label={t("Role")}>
            <Choice label={t("Role")} value={draft.role} options={options} onChange={(value) => setDraft({ ...draft, role: value })} />
          </LabelledField>
          {actionError && <p role="alert" className="text-xs text-destructive">{actionError}</p>}
          <DialogFooter>
            <DialogClose>{t("Cancel")}</DialogClose>
            <Button type="submit" variant="primary" disabled={!role || !availableSeats(state)} data-agent-confirm={`Invites ${draft.email.trim()} as ${role?.label}`}>{t("Send invitation")}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function RoleDialog({ member, onClose }: { member: Member; onClose: () => void }) {
  const { state, actions } = useStore()
  const t = useT()
  const options = roleOptions(state)
  const [role, setRole] = React.useState(member.role)
  return (
    <Dialog open onOpenChange={(next) => !next && onClose()}>
      <DialogBackdrop />
      <DialogContent>
        <div className="flex flex-col gap-5">
          <DialogHeader>
            <DialogTitle>{t("Change role")}</DialogTitle>
            <DialogDescription>{t("Choose workspace access for {name}.").replace("{name}", member.name)}</DialogDescription>
          </DialogHeader>
          <LabelledField label={t("Role")}>
            <Choice label={t("Role")} value={role} options={options} onChange={setRole} />
          </LabelledField>
          <DialogFooter>
            <DialogClose>{t("Cancel")}</DialogClose>
            <DialogClose
              variant="primary" disabled={role === member.role || !options.some(({ value }) => value === role)}
              data-agent-confirm={`Changes ${member.name}’s role to ${options.find(({ value }) => value === role)?.label ?? role}`}
              onClick={() => actions.changeRole(member.id, role)}
            >{t("Save role")}</DialogClose>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  )
}

type ImportMember = { email: string; role: RoleId; name?: string }
const memberCsvTemplate = [
  ["email", "name", "role"],
  ["mira.dawn@example.com", "Mira Dawn", "member"],
].map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n"

const rowIssues = {
  length: "The column count does not match the header.",
  email: "Enter a valid email address.",
  duplicate: "This email is already in the workspace or file.",
  role: "Use an existing role ID other than owner.",
} as const

function validateCsv(result: ReturnType<typeof readMemberCsv>, state: State) {
  const headerIndex = result.rows.findIndex((row) => row.some(Boolean))
  const headers = result.rows[headerIndex]?.map((head) => head.toLowerCase()) ?? []
  const emailAt = headers.indexOf("email")
  const nameAt = headers.indexOf("name")
  const roleAt = headers.indexOf("role")
  const options = roleOptions(state)
  const seen = new Set(state.team.map((member) => member.email.toLowerCase()))
  const rows: ImportMember[] = []
  const errors: { row: number; issue: keyof typeof rowIssues }[] = []
  if (emailAt < 0 || new Set(headers).size !== headers.length || result.malformedRow !== undefined) return { rows, errors, malformedRow: result.malformedRow, validHeader: emailAt >= 0 && new Set(headers).size === headers.length }

  result.rows.slice(headerIndex + 1).forEach((cells, index) => {
    if (!cells.some(Boolean)) return
    const row = index + headerIndex + 2
    const email = (cells[emailAt] ?? "").trim().toLowerCase()
    const roleText = cells[roleAt]?.trim().toLowerCase() || "member"
    const role = options.find(({ value }) => value.toLowerCase() === roleText)
    if (cells.length !== headers.length) return void errors.push({ row, issue: "length" })
    if (!isEmail(email)) return void errors.push({ row, issue: "email" })
    if (seen.has(email)) return void errors.push({ row, issue: "duplicate" })
    if (!role) return void errors.push({ row, issue: "role" })
    seen.add(email)
    rows.push({ email, role: role.value, name: cells[nameAt] || undefined })
  })
  return { rows, errors, malformedRow: undefined, validHeader: true }
}

function ImportDialog({ onClose }: { onClose: () => void }) {
  const { state, actions } = useStore()
  const t = useT()
  const language = useLanguage()
  const [files, setFiles] = React.useState<File[]>([])
  const [loaded, setLoaded] = React.useState<{ file: File; parsed: ReturnType<typeof readMemberCsv> | null } | null>(null)
  const [fileError, setFileError] = React.useState("")
  const [actionError, setActionError] = React.useState("")
  const file = files[0]
  React.useEffect(() => {
    if (!file) return
    let active = true
    file.text().then(
      (content) => { if (active) setLoaded({ file, parsed: readMemberCsv(content) }) },
      () => { if (active) setLoaded({ file, parsed: null }) },
    )
    return () => { active = false }
  }, [file])

  const parsed = loaded?.file === file ? loaded?.parsed : undefined
  const preview = React.useMemo(() => parsed ? validateCsv(parsed, state) : null, [parsed, state])
  const options = roleOptions(state)
  const ready = !!preview?.validHeader && preview.malformedRow === undefined && preview.errors.length === 0 && preview.rows.length > 0 && preview.rows.length <= availableSeats(state)
  const error = fileError || (parsed === null ? t("This file could not be read.")
    : preview?.malformedRow ? t("Row {row} has an invalid quoted field.").replace("{row}", count(preview.malformedRow, language))
    : preview && !preview.validHeader ? t("Include an email column and use unique column headers.")
    : preview && !preview.rows.length && !preview.errors.length ? t("Add at least one member below the header.")
    : preview && preview.rows.length > availableSeats(state) ? t("Your plan does not have enough seats for this import.")
    : "")

  function submit(event: React.FormEvent) {
    event.preventDefault()
    if (!ready || !preview) return
    try {
      actions.importMembers(preview.rows)
      onClose()
    } catch {
      setActionError(t("The import could not be completed. Review the file and try again."))
    }
  }
  return (
    <Dialog open onOpenChange={(next) => !next && onClose()}>
      <DialogBackdrop />
      <DialogContent className="[--dialog-width:580px]">
        <form noValidate onSubmit={submit} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>{t("Import members")}</DialogTitle>
            <DialogDescription>{t("Upload a CSV with email, name and role columns. Only email is required.")}</DialogDescription>
          </DialogHeader>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-muted-foreground">{t("Rows without a role are invited as members.")}</span>
            <Button size="sm" variant="ghost" onClick={() => downloadText("larkspur-member-template.csv", memberCsvTemplate)}><Download {...icon} />{t("Download template")}</Button>
          </div>
          <FileInput
            name="members-csv" accept={[".csv", "text/csv"]} maxSize={1_000_000} value={files}
            onValueChange={(newFiles) => { setFiles(newFiles); setFileError(""); setActionError("") }}
            onReject={(rejected) => {
              setFiles([])
              setFileError(rejected.some(({ reasons }) => reasons.includes("file-too-large"))
                ? t("Choose a CSV file no larger than 1 MB.")
                : t("Choose a CSV file."))
            }}
          >
            <FileInputDropzone>
              <FileInputDropzoneIcon />
              <p className="font-medium text-foreground">{t("Drop your CSV here")}</p>
              <FileInputTrigger>{t("Browse files")}</FileInputTrigger>
            </FileInputDropzone>
            <FileInputList aria-label={t("Selected file")}>
              <FileInputItem>{({ file: selected }) => (
                <>
                  <span className="min-w-0 flex-1 truncate text-[13px] font-medium">{selected.name}</span>
                  <FileInputItemRemove aria-label={t("Remove file")} />
                </>
              )}</FileInputItem>
            </FileInputList>
          </FileInput>
          {file && parsed === undefined && <p role="status" className="text-xs text-muted-foreground">{t("Reading file…")}</p>}
          {error && <p role="alert" className="text-[13px] text-destructive">{error}</p>}
          {!!preview?.errors.length && (
            <div role="alert" className="rounded-[9px] border border-destructive/30 px-3 py-2 text-[13px]">
              <p className="font-medium text-destructive">{t("Fix these rows and upload the file again.")}</p>
              <ul className="mt-1.5 max-h-28 space-y-1 overflow-y-auto text-xs text-muted-foreground">
                {preview.errors.map(({ row, issue }) => <li key={row}>{t("Row {row}").replace("{row}", count(row, language))} · {t(rowIssues[issue])}</li>)}
              </ul>
            </div>
          )}
          {!!preview?.rows.length && (
            <div className="min-w-0">
              <p className="mb-1.5 text-[13px] font-medium">
                {preview.rows.length === 1 ? t("Preview · {count} valid row").replace("{count}", count(1, language)) : t("Preview · {count} valid rows").replace("{count}", count(preview.rows.length, language))}
              </p>
              <div className="max-h-44 overflow-auto rounded-[9px] border border-border">
                <Table aria-label={t("Import preview")} className="w-full">
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-start"><span className="sm:hidden">{t("Person")}</span><span className="hidden sm:inline">{t("Email")}</span></TableHead>
                      <TableHead className="hidden text-start sm:table-cell">{t("Name")}</TableHead>
                      <TableHead className="text-start">{t("Role")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {preview.rows.map(({ email, name, role }) => (
                      <TableRow key={email}>
                        <TableCell className="whitespace-normal">
                          {name && <span className="block font-medium sm:hidden">{name}</span>}
                          <bdi className="break-all">{email}</bdi>
                        </TableCell>
                        <TableCell className="hidden sm:table-cell">{name || "—"}</TableCell>
                        <TableCell>{options.find(({ value }) => value === role)?.label ?? role}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}
          {actionError && <p role="alert" className="text-[13px] text-destructive">{actionError}</p>}
          <DialogFooter>
            <DialogClose>{t("Cancel")}</DialogClose>
            <Button type="submit" variant="primary" disabled={!ready} data-agent-confirm={`Invites ${preview?.rows.length ?? 0} members from ${file?.name ?? "the CSV"}`}>{t("Import members")}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
