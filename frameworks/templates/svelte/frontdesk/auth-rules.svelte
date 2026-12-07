<script lang="ts">
  import { cn } from "$lib/utils"

  import { passwordRules } from "./auth-service"
  import { useT } from "./i18n"

  let { password }: { password: string } = $props()
  const t = useT()
</script>

<ul class="flex flex-wrap gap-x-4 gap-y-1 text-[12px]" aria-label={t("Password rules")}>
  {#each passwordRules as rule (rule.label)}
    {@const met = rule.test(password)}
    <li class={cn("flex items-center gap-1.5 transition-colors", met ? "text-foreground" : "text-muted-foreground")}>
      <span aria-hidden="true" class={cn("size-1.5 rounded-full transition-colors", met ? "bg-[oklch(0.62_0.16_150)]" : "bg-muted-foreground/40")}></span>
      {t(rule.label)}
      <span class="sr-only">{met ? t(", done") : t(", not yet")}</span>
    </li>
  {/each}
</ul>
