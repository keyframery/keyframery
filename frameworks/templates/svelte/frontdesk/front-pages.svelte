<script lang="ts">
  import Checkout from "./checkout.svelte"
  import FrontFrame from "./front-frame.svelte"
  import FrontLanding from "./front-landing.svelte"
  import HelpArticle from "./help-article.svelte"
  import HelpCenter from "./help-center.svelte"
  import Pricing from "./pricing.svelte"

  let { view, id = "" }: {
    view: "landing" | "pricing" | "help" | "article" | "checkout"
    id?: string
  } = $props()
</script>

<FrontFrame>
  {#if view === "landing"}<FrontLanding />
  {:else if view === "pricing"}<Pricing publicPage />
  {:else if view === "help"}<HelpCenter publicPage />
  {:else if view === "article"}<HelpArticle {id} publicPage />
  {:else}<Checkout publicPage />
  {/if}
</FrontFrame>
