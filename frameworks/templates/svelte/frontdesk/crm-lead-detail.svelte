<script lang="ts">
  import { ArrowUpRight, Check } from "@lucide/svelte"
  import type { Snippet } from "svelte"
  import { Button } from "$lib/components/keyframery/button"
  import { Card, CardContent, CardHeader, CardTitle } from "$lib/components/keyframery/card"
  import { DescriptionList, DescriptionListDetails, DescriptionListItem, DescriptionListTerm, DescriptionListValue } from "$lib/components/keyframery/description-list"

  import { dealPath } from "./crm-deal-paths"
  import ConvertLeadDialog from "./crm-lead-convert.svelte"
  import { leadPath, leadSources } from "./crm-lead-fields"
  import { useQualify } from "./crm-lead-qualify"
  import LeadStatus from "./crm-lead-status.svelte"
  import ErrorPage from "./error-page.svelte"
  import { date } from "./format"
  import { translate, useLanguage, useT } from "./i18n"
  import { icon, InlineLink, PageHeader, pageStack, PersonAvatar } from "./kit"
  import { can, useStore } from "./store.svelte"

  let { id }: { id: string } = $props()
  const language = useLanguage()
  const store = useStore()
  const t = useT()
  const qualify = useQualify()
  let converting = $state(false)
  let lead = $derived(store.state.leads.find((row) => row.id === id))
  let owner = $derived(store.state.team.find((person) => person.id === lead?.ownerId))
  let company = $derived(store.state.companies.find((row) => row.id === lead?.companyId))
  let contact = $derived(store.state.contacts.find((row) => row.id === lead?.contactId))
  let deal = $derived(store.state.deals.find((row) => row.id === lead?.dealId))
  let writable = $derived(can(store.state, "crm:write"))
</script>

{#snippet field(term: string, content: Snippet)}
  <DescriptionListItem>
    <DescriptionListTerm>{term}</DescriptionListTerm>
    <DescriptionListDetails><DescriptionListValue>{@render content()}</DescriptionListValue></DescriptionListDetails>
  </DescriptionListItem>
{/snippet}

{#if lead}
  {@const row = lead}
  {#snippet email()}<bdi>{row.email}</bdi>{/snippet}
  {#snippet companyCell()}
    {#if company}<InlineLink to={`/crm/companies/${encodeURIComponent(company.id)}`} class="whitespace-normal text-start">{company.name}</InlineLink>
    {:else}{row.company}{/if}
  {/snippet}
  {#snippet source()}{t(leadSources[row.source])}{/snippet}
  {#snippet ownerCell()}
    {#if owner}<span class="flex items-center gap-2"><PersonAvatar person={owner} />{owner.name}</span>
    {:else}{t("Unassigned")}{/if}
  {/snippet}
  {#snippet added()}<time datetime={row.createdAt}>{date(row.createdAt, language())}</time>{/snippet}
  <div class={pageStack}>
    <PageHeader title={row.name} back={{ to: leadPath, label: t("Leads") }} description={[row.title && translate(language(), row.title), row.company].filter(Boolean).join(" · ")}>
      {#snippet lead()}<PersonAvatar person={row} size="lg" />{/snippet}
      {#snippet badges()}<LeadStatus status={row.status} />{/snippet}
      {#snippet actions()}
        {#if writable && row.status !== "converted"}
          {#if row.status === "qualified"}<Button variant="primary" onclick={() => { converting = true }}><ArrowUpRight {...icon} class="rtl:-scale-x-100" />{t("Convert lead")}</Button>
          {:else}<Button variant="primary" onclick={() => qualify(id)}><Check {...icon} />{t("Qualify lead")}</Button>{/if}
        {/if}
      {/snippet}
    </PageHeader>
    <div class="grid items-start gap-[var(--fd-gap)] lg:grid-cols-[minmax(0,1fr)_minmax(16rem,19rem)]">
      <div class="flex min-w-0 flex-col gap-[var(--fd-gap)]">
        <Card class="gap-3">
          <CardHeader><CardTitle>{#snippet render({ props })}<h2 {...props}>{t("Inquiry details")}</h2>{/snippet}</CardTitle></CardHeader>
          <CardContent>
            <DescriptionList layout="grid" columns={2} class="[--description-list-gap:0.5rem]">
              {@render field(t("Email"), email)}
              {@render field(t("Company"), companyCell)}
              {@render field(t("Source"), source)}
              {@render field(t("Owner"), ownerCell)}
              {@render field(t("Added"), added)}
            </DescriptionList>
          </CardContent>
        </Card>
        {#if row.status === "converted"}
          {#snippet contactCell()}
            {#if contact}<InlineLink to={`/crm/contacts/${encodeURIComponent(contact.id)}`}>{contact.name}</InlineLink>
            {:else}{t("Contact unavailable")}{/if}
          {/snippet}
          {#snippet dealCell()}
            {#if deal}<InlineLink to={dealPath(deal.id)} class="whitespace-normal text-start">{deal.name}</InlineLink>
            {:else}{t("Deal unavailable")}{/if}
          {/snippet}
          <Card class="gap-3">
            <CardHeader><CardTitle>{#snippet render({ props })}<h2 {...props}>{t("Conversion records")}</h2>{/snippet}</CardTitle></CardHeader>
            <CardContent>
              <DescriptionList layout="rows" class="[--description-list-gap:0.5rem]">
                {@render field(t("Contact"), contactCell)}
                {@render field(t("Deal"), dealCell)}
              </DescriptionList>
            </CardContent>
          </Card>
        {/if}
      </div>
      <Card class="gap-3">
        <CardHeader><CardTitle>{#snippet render({ props })}<h2 {...props}>{t("Lead notes")}</h2>{/snippet}</CardTitle></CardHeader>
        <CardContent>
          <p class="whitespace-pre-wrap leading-relaxed text-muted-foreground">{row.notes || t("No notes have been recorded for this lead.")}</p>
        </CardContent>
      </Card>
    </div>
    {#if writable}<ConvertLeadDialog lead={row} open={converting} onOpenChange={(open) => { converting = open }} />{/if}
  </div>
{:else}
  <ErrorPage code="404" />
{/if}
