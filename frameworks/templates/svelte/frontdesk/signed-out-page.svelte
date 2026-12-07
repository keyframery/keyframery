<script lang="ts">
  import { authAddress } from "./auth"
  import AuthFrame from "./auth-frame.svelte"
  import { useT } from "./i18n"
  import LinkButton from "./link-button.svelte"
  import { linkProps, useRouter } from "./router.svelte"

  const t = useT()
  const router = useRouter()
</script>

<AuthFrame layouts title={t("You're signed out")} description={t("Your workspace will be ready when you return.")}>
  <LinkButton size="lg" variant="primary" link={linkProps(router, authAddress(router, "/sign-in"))}>
    {t("Sign in again")}
  </LinkButton>
</AuthFrame>
