<script lang="ts">
  import { untrack, type ComponentProps } from "svelte"
  import { Button } from "$lib/components/keyframery/button"
  import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "$lib/components/keyframery/card"
  import { Input } from "$lib/components/keyframery/input"
  import { Textarea } from "$lib/components/keyframery/textarea"

  import type { Member, Role } from "./data"
  import { ErrorPage } from "./errors"
  import { translate, useLanguage } from "./i18n"
  import { Choice, InlineLink, LabelledField, PageHeader, pageStack } from "./kit"
  import LinkButton from "./link-button.svelte"
  import { canEditMember, canGrantRole } from "./people-access"
  import { usePeopleT } from "./people-strings"
  import { linkProps, useRouter } from "./router.svelte"
  import { useStore } from "./store.svelte"
  import { userPath, usersPath } from "./users-paths"

  type Form = Pick<Member, "name" | "email" | "title" | "role"> & { department: string; phone: string; bio: string }
  const blank: Form = { name: "", email: "", title: "", role: "", department: "", phone: "", bio: "" }

  let { id }: { id?: string } = $props()
  const t = usePeopleT()
  const language = useLanguage()
  const router = useRouter()
  const store = useStore()

  let member = $derived(store.state.team.find((entry) => entry.id === id))
  let roles = $derived(store.state.roles.filter((role) => role.id !== "owner" && canGrantRole(store.state, role)))
  let assigned = $derived(store.state.roles.find((role) => role.id === member?.role))
  let back = $derived(member ? userPath(member.id) : usersPath)
  let values = $state<Form>(untrack(() => member ? {
    name: member.name, email: member.email, title: member.title, role: member.role,
    department: member.department ?? "", phone: member.phone ?? "", bio: member.bio ?? "",
  } : { ...blank, role: roles.find((role) => role.id === "member")?.id ?? roles[0]?.id ?? "" }))
  let errors = $state<Partial<Record<keyof Form, string>>>({})
  let failure = $state("")
  const roleLabel = (role: Role) => translate(language(), role.name)

  function change(field: keyof Form, value: string) {
    values[field] = value
    delete errors[field]
    failure = ""
  }

  function submit(event: SubmitEvent) {
    event.preventDefault()
    const name = values.name.trim()
    const email = values.email.trim().toLowerCase()
    const next: typeof errors = {}
    if (!name) next.name = t("Enter a full name.")
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next.email = t("Enter a valid email address.")
    else if (store.state.team.some((user) => user.id !== member?.id && user.email === email)) next.email = t("This email already belongs to a user.")
    if (!member && !roles.some((role) => role.id === values.role)) next.role = t("Choose a role for this user.")
    errors = next
    failure = ""
    if (Object.keys(next).length) return

    const profile = { name, email, title: values.title.trim(), department: values.department.trim() || undefined }
    try {
      if (member) {
        store.actions.updateMember(member.id, { ...profile, phone: values.phone.trim() || undefined, bio: values.bio.trim() || undefined })
        router.navigate(back)
      } else {
        const created = store.actions.createMember({ ...profile, role: values.role })
        router.navigate(userPath(created.id))
      }
    } catch (error) {
      failure = error instanceof Error ? error.message : t("The user could not be saved.")
    }
  }
</script>

{#snippet field(key: keyof Form, label: string, props?: ComponentProps<typeof Input>)}
  <LabelledField {label} error={errors[key]}>
    <Input maxlength={120} {...props} value={values[key]} oninput={(event) => change(key, event.currentTarget.value)} />
  </LabelledField>
{/snippet}

{#if id && !member}
  <ErrorPage code="404" />
{:else if member && !canEditMember(store.state, member)}
  <ErrorPage code="403" />
{:else}
  <div class={pageStack}>
    <PageHeader title={member ? t("Edit user") : t("Create user")}
      description={member ? member.name : t("Add a teammate to {workspace}.", { workspace: store.state.settings.name })}
      back={{ to: back, label: member ? member.name : t("Users") }} />
    <form novalidate onsubmit={submit} class="w-full max-w-3xl">
      <Card class="gap-4">
        <CardHeader><CardTitle>{#snippet render({ props, state, children })}<h2 {...props}>{@render children?.(state)}</h2>{/snippet}{t("User details")}</CardTitle></CardHeader>
        <CardContent class="grid gap-4 sm:grid-cols-2">
          {@render field("name", t("Full name"), { autocomplete: "off", "data-page-autofocus": "" })}
          {@render field("email", t("Email"), { type: "email", maxlength: 254, dir: "ltr", class: "rtl:text-right", autocomplete: "off" })}
          {@render field("title", t("Job title"))}
          {@render field("department", t("Department"))}
          {#if !member}
            <LabelledField label={t("Role")} error={errors.role} class="sm:col-span-2">
              <Choice label={t("Role")} value={values.role || null} onChange={(value) => change("role", value)}
                options={roles.map((role) => ({ value: role.id, label: roleLabel(role) }))} placeholder={t("Choose a role")} />
            </LabelledField>
          {:else}
            {@render field("phone", t("Phone"), { type: "tel", dir: "ltr", class: "rtl:text-right" })}
            {#if assigned}
              <div class="flex flex-col gap-1.5">
                <p class="text-[13px] font-medium">{t("Role")}</p>
                <InlineLink to={`/team/roles/${assigned.id}`} class="self-start">{roleLabel(assigned)}</InlineLink>
              </div>
            {/if}
            <LabelledField label={t("About")} class="sm:col-span-2">
              <Textarea value={values.bio} rows={3} maxlength={500} oninput={(event) => change("bio", event.currentTarget.value)} />
            </LabelledField>
          {/if}
          {#if failure}<p role="alert" class="text-[13px] text-destructive sm:col-span-2">{failure}</p>{/if}
        </CardContent>
        <CardFooter class="flex justify-end gap-2 border-t border-border/70 pt-4">
          <LinkButton link={linkProps(router, back)}>{t("Cancel")}</LinkButton>
          <Button type="submit" variant="primary" data-agent-confirm={member ? `Saves the profile for ${member.name}` : `Creates an active user with the ${roles.find((role) => role.id === values.role)?.name ?? "selected"} role`}>
            {member ? t("Save changes") : t("Create user")}
          </Button>
        </CardFooter>
      </Card>
    </form>
  </div>
{/if}
