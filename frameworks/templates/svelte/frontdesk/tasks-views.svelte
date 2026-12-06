<script lang="ts">
  import { LayoutGrid, ListChecks } from "@lucide/svelte"

  import { useT } from "./i18n"
  import { icon } from "./kit"
  import LinkButton from "./link-button.svelte"
  import { linkProps, useRouter } from "./router.svelte"

  let { view }: { view: "board" | "todo" } = $props()
  const router = useRouter()
  const t = useT()
</script>

<nav aria-label={t("Tasks")} class="flex items-center gap-1">
  <LinkButton size="sm" variant={view === "board" ? "default" : "ghost"} link={linkProps(router, "/tasks")} aria-current={view === "board" ? "page" : undefined}>
    <LayoutGrid {...icon} />{t("Board")}
  </LinkButton>
  <LinkButton size="sm" variant={view === "todo" ? "default" : "ghost"} link={linkProps(router, "/tasks/todo")} aria-current={view === "todo" ? "page" : undefined}>
    <ListChecks {...icon} />{t("Todo")}
  </LinkButton>
</nav>
