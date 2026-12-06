"use client"

import { CalendarDays, Copy, CreditCard, KeyRound, MessagesSquare, Plug, Plus } from "lucide-react"
import * as React from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"

import { isEmail } from "./auth-service"
import { API_SCOPES, type ApiKey, type Integration } from "./data"
import { date } from "./format"
import { useT } from "./i18n"
import { icon, LabelledField } from "./kit"
import { copyText, RemovalDialog } from "./settings-kit"
import { can, me, toaster, useStore } from "./store"

function integrationIcon(id: string) {
  if (/calendar|outlook/i.test(id)) return CalendarDays
  if (/slack|teams/i.test(id)) return MessagesSquare
  if (/stripe|payment/i.test(id)) return CreditCard
  return Plug
}

export function ConnectionsSettings() {
  const { state, actions } = useStore()
  const t = useT()
  const writable = can(state, "settings:write")
  const [connecting, setConnecting] = React.useState<Integration | null>(null)
  const [disconnecting, setDisconnecting] = React.useState<Integration | null>(null)
  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>{t("Connected apps")}</CardTitle>
          <CardDescription>{t("Manage the apps linked to this workspace.")}</CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="divide-y divide-border">
            {state.integrations.map((item) => {
              const Glyph = integrationIcon(item.id)
              return (
                <li key={item.id} className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3 py-3.5 first:pt-0 last:pb-0">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-[9px] bg-muted"><Glyph {...icon} /></span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 font-medium">
                        {item.name}
                        {item.connected && <Badge variant="success">{t("Connected")}</Badge>}
                      </div>
                      <p className="mt-0.5 text-xs text-muted-foreground">{item.description}</p>
                      {item.connected && item.account && <bdi className="mt-1 block break-all text-xs text-muted-foreground">{item.account}</bdi>}
                    </div>
                  </div>
                  <Button size="sm" variant={item.connected ? "ghost" : "default"} disabled={!writable} onClick={() => item.connected ? setDisconnecting(item) : setConnecting(item)}>
                    {item.connected ? t("Disconnect") : t("Connect")}
                  </Button>
                </li>
              )
            })}
          </ul>
        </CardContent>
      </Card>
      {connecting && writable && <ConnectDialog integration={connecting} onClose={() => setConnecting(null)} />}
      <RemovalDialog
        removal={disconnecting && writable ? {
          title: t("Disconnect {name}?").replace("{name}", disconnecting.name),
          description: t("This app will no longer sync with Larkspur."),
          label: t("Disconnect"), confirm: `Removes the connection to ${disconnecting.name}`,
          run: () => actions.setIntegration(disconnecting.id, false),
        } : null}
        onClose={() => setDisconnecting(null)}
      />
    </>
  )
}

function ConnectDialog({ integration, onClose }: { integration: Integration; onClose: () => void }) {
  const { state, actions } = useStore()
  const t = useT()
  const [email, setEmail] = React.useState(me(state)?.email ?? "")
  const [error, setError] = React.useState("")
  function submit(event: React.FormEvent) {
    event.preventDefault()
    if (!isEmail(email)) return setError(t("Enter a valid email address."))
    actions.setIntegration(integration.id, true, email.trim().toLowerCase())
    onClose()
  }
  return (
    <Dialog open onOpenChange={(next) => !next && onClose()}>
      <DialogBackdrop />
      <DialogContent>
        <form noValidate onSubmit={submit} className="flex flex-col gap-5">
          <DialogHeader>
            <DialogTitle>{t("Connect {name}").replace("{name}", integration.name)}</DialogTitle>
            <DialogDescription>{t("Choose an email for this demo connection.")}</DialogDescription>
          </DialogHeader>
          <LabelledField label={t("Account email")} error={error}>
            <Input type="email" dir="ltr" autoComplete="email" value={email} onChange={(event) => { setEmail(event.target.value); setError("") }} />
          </LabelledField>
          <DialogFooter>
            <DialogClose>{t("Cancel")}</DialogClose>
            <Button type="submit" variant="primary" data-agent-confirm={`Connects ${integration.name} as ${email.trim()}`}>{t("Connect")}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function ApiKeysSettings() {
  const { state, actions } = useStore()
  const t = useT()
  const writable = can(state, "settings:write")
  const [creating, setCreating] = React.useState(false)
  const [revoking, setRevoking] = React.useState<ApiKey | null>(null)
  const [issued, setIssued] = React.useState<ApiKey | null>(null)
  function copy(key: ApiKey) {
    return copyText(key.token, () => toaster.success(t("API key copied")), () => toaster.error(t("Clipboard unavailable")))
  }
  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>{t("Workspace API keys")}</CardTitle>
          <CardDescription>{t("Give each integration only the scopes it needs.")}</CardDescription>
          <CardAction>
            <Button variant="primary" disabled={!writable} onClick={() => setCreating(true)}><Plus {...icon} />{t("Create key")}</Button>
          </CardAction>
        </CardHeader>
        <CardContent>
          {state.apiKeys.length === 0 && <p className="text-muted-foreground">{t("No API keys yet.")}</p>}
          <ul className="divide-y divide-border">
            {state.apiKeys.map((key) => (
              <li key={key.id} className="flex flex-wrap items-start justify-between gap-3 py-3.5 first:pt-0 last:pb-0">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-[9px] bg-muted"><KeyRound {...icon} /></span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 font-medium">
                      <span className="break-all">{key.name}</span>
                      <Badge variant={key.revokedAt ? "outline" : "success"}>{key.revokedAt ? t("Revoked") : t("Active")}</Badge>
                    </div>
                    <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                      <code dir="ltr">{key.prefix}…</code>
                      <span>{t("Created {date}").replace("{date}", date(key.createdAt))}</span>
                      <span>{key.lastUsedAt ? t("Last used {date}").replace("{date}", date(key.lastUsedAt)) : t("Never used")}</span>
                    </p>
                    <ul aria-label={t("Scopes")} className="mt-2 flex flex-wrap gap-1">
                      {key.scopes.map((scope) => <li key={scope}><Badge variant="outline"><code dir="ltr">{scope}</code></Badge></li>)}
                    </ul>
                  </div>
                </div>
                {writable && !key.revokedAt && (
                  <div className="flex flex-wrap items-center gap-2">
                    <Button size="sm" aria-label={t("Copy {name}").replace("{name}", key.name)} onClick={() => void copy(key)} data-agent-confirm={`Copies the API key ${key.name} to the clipboard`}>
                      <Copy {...icon} />{t("Copy")}
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setRevoking(key)}>{t("Revoke")}</Button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
      {creating && writable && <NewKeyDialog onClose={() => setCreating(false)} onCreate={(key) => { setCreating(false); setIssued(key) }} />}
      <Dialog open={!!issued && writable} onOpenChange={(next) => !next && setIssued(null)}>
        <DialogBackdrop />
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("API key created")}</DialogTitle>
            <DialogDescription>{t("Copy this key into your integration and keep it private.")}</DialogDescription>
          </DialogHeader>
          <div data-agent-hidden className="my-4 break-all rounded-[9px] bg-muted p-3 font-mono text-[12px]" dir="ltr">{issued?.token}</div>
          <DialogFooter>
            <Button onClick={() => issued && void copy(issued)} data-agent-confirm={`Copies the API key ${issued?.name ?? "just created"} to the clipboard`}><Copy {...icon} />{t("Copy key")}</Button>
            <DialogClose variant="primary">{t("Done")}</DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <RemovalDialog
        removal={revoking && writable ? {
          title: t("Revoke {name}?").replace("{name}", revoking.name),
          description: t("Requests made with this key will stop working immediately."),
          label: t("Revoke"), confirm: `Removes API access for the key ${revoking.name}`,
          run: () => actions.revokeApiKey(revoking.id),
        } : null}
        onClose={() => setRevoking(null)}
      />
    </>
  )
}

function NewKeyDialog({ onClose, onCreate }: { onClose: () => void; onCreate: (key: ApiKey) => void }) {
  const { actions } = useStore()
  const t = useT()
  const [name, setName] = React.useState("")
  const [scopes, setScopes] = React.useState<ApiKey["scopes"]>([])
  const [invalid, setInvalid] = React.useState(false)
  function submit(event: React.FormEvent) {
    event.preventDefault()
    if (!name.trim() || !scopes.length) return setInvalid(true)
    onCreate(actions.createApiKey({ name: name.trim(), scopes }))
  }
  return (
    <Dialog open onOpenChange={(next) => !next && onClose()}>
      <DialogBackdrop />
      <DialogContent>
        <form noValidate onSubmit={submit} className="flex flex-col gap-5">
          <DialogHeader>
            <DialogTitle>{t("Create API key")}</DialogTitle>
            <DialogDescription>{t("Choose the API operations this key can perform.")}</DialogDescription>
          </DialogHeader>
          <LabelledField label={t("Key name")} error={invalid && !name.trim() ? t("Enter a name for this key.") : null}>
            <Input value={name} maxLength={80} onChange={(event) => setName(event.target.value)} placeholder={t("e.g. Appointment sync")} />
          </LabelledField>
          <fieldset className="flex min-w-0 flex-col gap-2.5">
            <legend className="mb-2 text-[13px] font-medium">{t("Scopes")}</legend>
            {API_SCOPES.map((scope) => (
              <label key={scope} className="flex items-center gap-2.5 text-[13px]">
                <Checkbox
                  checked={scopes.includes(scope)}
                  onCheckedChange={(checked) => setScopes((previous) => checked ? [...previous, scope] : previous.filter((value) => value !== scope))}
                />
                <code dir="ltr">{scope}</code>
              </label>
            ))}
            {invalid && !scopes.length && <p role="alert" className="text-xs text-destructive">{t("Choose at least one scope.")}</p>}
          </fieldset>
          <DialogFooter>
            <DialogClose>{t("Cancel")}</DialogClose>
            <Button type="submit" variant="primary" data-agent-confirm={`Creates API key ${name.trim()} with scopes ${scopes.join(", ")}`}>{t("Create key")}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
