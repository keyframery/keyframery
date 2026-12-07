<script lang="ts">
  import { Button as ButtonPart } from "@ui-sdk/svelte/button"

  import { SidebarLabel, SidebarMenuButton } from "$lib/components/keyframery/sidebar"

  import { translate, useLanguage } from "./i18n"
  import { WorkspaceMark } from "./kit"
  import { linkProps, useRouter } from "./router.svelte"
  import { useStore } from "./store.svelte"

  const store = useStore()
  const router = useRouter()
  const language = useLanguage()
  let plan = $derived(store.state.plans.find(({ id }) => id === store.state.workspacePlanId))
  let link = $derived(linkProps(router, "/"))
</script>

<SidebarMenuButton aria-label={store.state.settings.name} class="h-12 gap-2.5 px-2 group-data-collapsed/sidebar:px-[3px]" onclick={link.onclick}>
  {#snippet render({ props, state, children })}
    <ButtonPart {...props}>
      {#snippet render({ props: part, children: face, state: pressed })}
        <a {...part} href={link.href}>{@render face?.(pressed)}</a>
      {/snippet}
      {@render children?.(state)}
    </ButtonPart>
  {/snippet}
  <WorkspaceMark />
  <SidebarLabel class="flex min-w-0 flex-col gap-1 text-start">
    <span class="truncate text-[13px] leading-none font-semibold">{store.state.settings.name}</span>
    <span class="truncate text-[11.5px] leading-none font-normal opacity-75">{plan && translate(language(), plan.name)}</span>
  </SidebarLabel>
</SidebarMenuButton>
