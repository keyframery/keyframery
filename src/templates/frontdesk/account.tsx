"use client"

import { Button as ButtonPart } from "@ui-sdk/react/button"
import { useShortcut } from "@ui-sdk/react/shortcuts"
import { ChevronsUpDown, Keyboard, LockKeyhole, LogOut, Shield, SlidersHorizontal } from "lucide-react"

import { AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogMedia, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { KbdCombo } from "@/components/ui/kbd"
import { Menu, MenuContent, MenuGroup, MenuItem, MenuItemIcon, MenuRadioGroup, MenuRadioItem, MenuSeparator, MenuSub, MenuSubContent, MenuSubTrigger, MenuTrigger } from "@/components/ui/menu"
import { SidebarLabel, SidebarMenuButton } from "@/components/ui/sidebar"

import { translate, useLanguage, useT } from "./i18n"
import { icon, PersonAvatar, WorkspaceMark } from "./kit"
import { accountLinks } from "./routes"
import { linkProps, useRouter } from "./router"
import { useShellState } from "./shell-state"
import { effectiveRole, me, useStore } from "./store"

export function WorkspaceSwitcher() {
  const { state } = useStore()
  const router = useRouter()
  const language = useLanguage()
  const plan = state.plans.find(({ id }) => id === state.workspacePlanId)
  return (
    <SidebarMenuButton
      aria-label={state.settings.name} render={<ButtonPart render={<a {...linkProps(router, "/")} />} />}
      className="h-12 gap-2.5 px-2 group-data-collapsed/sidebar:px-[3px]"
    >
      <WorkspaceMark />
      <SidebarLabel className="flex min-w-0 flex-col gap-1 text-start">
        <span className="truncate text-[13px] leading-none font-semibold">{state.settings.name}</span>
        <span className="truncate text-[11.5px] leading-none font-normal opacity-75">{plan && translate(language, plan.name)}</span>
      </SidebarLabel>
    </SidebarMenuButton>
  )
}

function AccountMenuContent({ align }: { align: "start" | "end" }) {
  const { state, actions } = useStore()
  const router = useRouter()
  const { setOpen } = useShellState()
  const t = useT()
  const language = useLanguage()
  const person = me(state)
  const links = accountLinks.filter((link) => router.canOpen(link.to))
  const role = effectiveRole(state)
  const roleName = role ? translate(language, role.name) : undefined
  return (
    <MenuContent align={align} className="w-64">
      <div className="flex items-center gap-2.5 px-2 pt-1.5 pb-2">
        <PersonAvatar person={person ?? undefined} size="md" />
        <div className="flex min-w-0 flex-col gap-1">
          <span className="truncate text-[13px] leading-none font-semibold">{person?.name}</span>
          <span className="truncate text-[12px] leading-none text-muted-foreground" dir="ltr">{person?.email}</span>
        </div>
      </div>
      <MenuSeparator />
      <MenuGroup>
        {links.map((link) => (
          <MenuItem key={link.to} render={<a {...linkProps(router, link.to)} />}>
            {link.icon && <MenuItemIcon><link.icon {...icon} /></MenuItemIcon>}
            {t(link.label)}
          </MenuItem>
        ))}
        <MenuItem onClick={() => setOpen("appearance", true)}>
          <MenuItemIcon><SlidersHorizontal {...icon} /></MenuItemIcon>
          {t("Appearance")}
        </MenuItem>
        <MenuItem onClick={() => setOpen("shortcuts", true)} shortcut="shift+?">
          <MenuItemIcon><Keyboard {...icon} /></MenuItemIcon>
          {t("Keyboard shortcuts")}
        </MenuItem>
        {person?.role === "owner" && (
          <MenuSub>
            <MenuSubTrigger>
              <Shield {...icon} />
              {t("View as")}
              {state.viewAs && <span className="ms-auto text-xs text-muted-foreground">{roleName}</span>}
            </MenuSubTrigger>
            <MenuSubContent className="w-44">
              <MenuRadioGroup value={state.viewAs ?? "current"} onValueChange={(id) => typeof id === "string" && actions.setViewAs(id === "current" ? null : id)}>
                <MenuRadioItem value="current" label={t("Your role")}>{t("Your role")}</MenuRadioItem>
                {state.roles.filter(({ id }) => id !== person.role).map(({ id, name }) => (
                  <MenuRadioItem key={id} value={id} label={translate(language, name)}>{translate(language, name)}</MenuRadioItem>
                ))}
              </MenuRadioGroup>
            </MenuSubContent>
          </MenuSub>
        )}
      </MenuGroup>
      <MenuSeparator />
      <MenuItem data-agent-confirm={`Locks the screen for ${person?.name ?? "the current account"}`} onClick={() => {
        actions.lockSession()
        const next = router.path + (router.query.size ? `?${router.query}` : "")
        router.navigate(`/lock-screen?next=${encodeURIComponent(next)}`)
      }}>
        <MenuItemIcon><LockKeyhole {...icon} /></MenuItemIcon>
        {t("Lock screen")}
      </MenuItem>
      <MenuItem destructive onClick={() => setOpen("signOut", true)}>
        <MenuItemIcon><LogOut {...icon} className="rtl:-scale-x-100" /></MenuItemIcon>
        {t("Sign out")}
      </MenuItem>
    </MenuContent>
  )
}

export function SidebarAccount() {
  const { state } = useStore()
  const t = useT()
  const person = me(state)
  if (!person) return null
  return (
    <Menu>
      <MenuTrigger
        aria-label={`${t("Account")} · ${person.name}`}
        render={<SidebarMenuButton className="h-12 gap-2.5 px-2 data-open:bg-foreground/[0.05] group-data-collapsed/sidebar:px-1" />}
      >
        <PersonAvatar person={person} size="md" />
        <SidebarLabel className="flex min-w-0 flex-col gap-1 text-start">
          <span className="truncate text-[13px] leading-none font-medium">{person.name}</span>
          <span className="truncate text-[11.5px] leading-none font-normal opacity-75" dir="ltr">{person.email}</span>
        </SidebarLabel>
        <ChevronsUpDown {...icon} className="ms-auto shrink-0 opacity-75 group-data-collapsed/sidebar:opacity-0" />
      </MenuTrigger>
      <AccountMenuContent align="start" />
    </Menu>
  )
}

export function HeaderAccount() {
  const { state } = useStore()
  const t = useT()
  const person = me(state)
  if (!person) return null
  return (
    <Menu>
      <MenuTrigger aria-label={`${t("Account")} · ${person.name}`} render={<Button variant="ghost" size="icon" className="rounded-full p-0 shadow-none dark:shadow-none" />}>
        <PersonAvatar person={person} size="md" />
      </MenuTrigger>
      <AccountMenuContent align="end" />
    </Menu>
  )
}

export function SignOutDialog() {
  const { open, setOpen } = useShellState()
  const { state, actions } = useStore()
  const router = useRouter()
  const t = useT()
  return (
    <AlertDialog open={open.signOut} onOpenChange={(next) => setOpen("signOut", next)}>
      <AlertDialogBackdrop />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogMedia><LogOut {...icon} className="rtl:-scale-x-100" /></AlertDialogMedia>
          <AlertDialogTitle>{t("Sign out of this workspace?")}</AlertDialogTitle>
          <AlertDialogDescription>{t("Use your email and password to sign back in.")}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogClose>{t("Stay signed in")}</AlertDialogClose>
          <AlertDialogClose
            variant="destructive"
            data-agent-confirm={`Signs ${me(state)?.name ?? "you"} out of ${state.settings.name}`}
            onClick={() => { actions.signOut(); router.navigate("/signed-out") }}
          >
            {t("Sign out")}
          </AlertDialogClose>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

const shortcuts = [
  { keys: ["mod", "k"], label: "Search and commands" },
  { keys: ["mod", "b"], label: "Toggle the sidebar" },
  { keys: ["shift", "?"], label: "Show keyboard shortcuts" },
  { keys: ["esc"], label: "Close a menu, dialog or panel" },
] as const

export function ShortcutsDialog() {
  const { open, setOpen } = useShellState()
  const t = useT()
  useShortcut("shift+?", () => setOpen("shortcuts", true))
  return (
    <Dialog open={open.shortcuts} onOpenChange={(next) => setOpen("shortcuts", next)}>
      <DialogBackdrop />
      <DialogContent className="[--dialog-width:420px]">
        <DialogHeader>
          <DialogTitle>{t("Keyboard shortcuts")}</DialogTitle>
          <DialogDescription>{t("These shortcuts work across Frontdesk.")}</DialogDescription>
        </DialogHeader>
        <DialogClose variant="icon" aria-label={t("Close")} />
        <ul className="mt-4 flex flex-col divide-y divide-border">
          {shortcuts.map(({ keys, label }) => (
            <li key={label} className="flex items-center justify-between gap-4 py-2.5 text-[13px]">
              <span>{t(label)}</span>
              <KbdCombo keys={[...keys]} />
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  )
}
