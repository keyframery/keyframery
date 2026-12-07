<script lang="ts">
  import { ArrowRight, Check, Ellipsis } from "@lucide/svelte"
  import { onMount, tick, type Snippet } from "svelte"

  import { Button } from "$lib/components/keyframery/button"
  import { Input } from "$lib/components/keyframery/input"
  import { Menu, MenuContent, MenuGroup, MenuGroupLabel, MenuItemIndicator, MenuRadioGroup, MenuRadioItem, MenuTrigger } from "$lib/components/keyframery/menu"
  import { cn } from "$lib/utils"

  import { useAsk } from "./ask.svelte"
  import AskChallenge from "./ask-challenge.svelte"
  import { askConfig, askPermissionModes, type AskPermissionMode } from "./ask-config"
  import { ASK_MAX_MESSAGE_LENGTH } from "./ask-contract"
  import { useAskPointer } from "./ask-pointer-state.svelte"
  import { counted } from "./format"
  import { translate, useLanguage, useT } from "./i18n"

  let { draft = $bindable(), current, enterFocus, compact }: {
    draft: string
    current?: Snippet
    enterFocus: boolean
    compact: boolean
  } = $props()
  const ask = useAsk()
  const pointer = useAskPointer()
  const t = useT()
  const language = useLanguage()
  let thread = $state<HTMLDivElement>()
  let composer = $state<HTMLFormElement>()
  let heading = $state<HTMLHeadingElement>()
  let following = true

  $effect.pre(() => {
    void ask.turns
    void ask.notice
    void current
    void pointer.request
    void pointer.message
    tick().then(() => {
      if (following && thread) thread.scrollTop = thread.scrollHeight
    })
  })

  // Focus belongs to the opening interaction, even when a task finishes in the background.
  onMount(() => {
    if (!enterFocus) return
    const field = composer?.querySelector("input")
    const target = window.matchMedia("(max-width: 640px)").matches || !field || field.disabled ? heading : field
    target?.focus({ preventScroll: true })
  })

  function send(text: string) {
    if (!text.trim() || !ask.canSend) return
    following = true
    draft = ""
    ask.send(text.trim())
  }

  function onScroll(event: Event) {
    const { scrollTop, scrollHeight, clientHeight } = event.currentTarget as HTMLDivElement
    following = scrollHeight - scrollTop - clientHeight < 48
  }
</script>

{#snippet suggestions(small: boolean)}
  <ul class={small ? "flex flex-wrap gap-1.5" : "grid gap-1"}>
    {#each ask.suggestions.slice(0, small ? 3 : undefined) as { id, text } (id)}
      <li>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          disabled={!ask.canSend}
          onclick={() => send(translate(language(), text))}
          class={cn(
            "h-auto min-h-8 whitespace-normal bg-none py-1.5 text-start leading-tight",
            small ? "max-w-full border border-border" : "w-full justify-between gap-3 bg-muted/55 text-[13px] hover:bg-muted",
          )}
        >
          <span class="min-w-0">{translate(language(), text)}</span>
          {#if !small}<ArrowRight class="text-muted-foreground rtl:rotate-180" aria-hidden="true" />{/if}
        </Button>
      </li>
    {/each}
  </ul>
{/snippet}

<div class="flex min-h-0 flex-1 flex-col">
  {#if !compact || !pointer.request}
    <header class="flex shrink-0 items-center justify-between gap-2 border-b border-border px-3 py-1.5">
      <h2 bind:this={heading} tabindex="-1" class="ms-1 text-[14px] leading-5 font-semibold tracking-tight outline-none">{t("Ask Larkspur")}</h2>
      <div class="flex items-center gap-1">
        <Menu modal={false}>
          <MenuTrigger aria-label={t("Ask settings")} disabled={ask.working || !!pointer.request}>
            {#snippet render({ props })}
              <Button {...props} type="button" size="icon-sm" variant="ghost" class={cn("bg-none", typeof props.class === "string" && props.class)}>
                <Ellipsis aria-hidden="true" />
              </Button>
            {/snippet}
          </MenuTrigger>
          <MenuContent align="end" data-agent-hidden="" class="min-w-48">
            <MenuGroup>
              <MenuGroupLabel>{t("Ask before changes")}</MenuGroupLabel>
              <MenuRadioGroup value={ask.permissionMode} onValueChange={(mode) => ask.setPermissionMode(mode as AskPermissionMode)}>
                {#each askConfig.modes as mode (mode)}
                  <MenuRadioItem closeOnSelect value={mode} label={translate(language(), askPermissionModes[mode])}>
                    <span>{translate(language(), askPermissionModes[mode])}</span>
                    <MenuItemIndicator class="ms-auto" />
                  </MenuRadioItem>
                {/each}
              </MenuRadioGroup>
            </MenuGroup>
          </MenuContent>
        </Menu>
      </div>
    </header>
  {/if}
  {#if compact}
    <div class="overflow-y-auto px-3 py-2">{@render current?.()}</div>
  {:else}
    <div
      bind:this={thread}
      class="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-3 text-[13px] leading-5"
      onscroll={onScroll}
    >
      {#if ask.turns.length}
        <ol class="space-y-4">
          {#each ask.turns as turn, index (turn.id)}
            <li data-ask-turn="" class="space-y-2">
              <p class="ms-auto w-fit max-w-[90%] rounded-[10px] bg-muted px-2.5 py-1.5 whitespace-pre-wrap wrap-anywhere" dir="auto">{turn.request}</p>
              {#if index === ask.turns.length - 1}{@render current?.()}{/if}
              {#if turn.changes.length}
                <ul aria-label={t("Completed changes")} class="space-y-0.5 border-s border-border ps-2.5">
                  {#each turn.changes as change, changeIndex (changeIndex)}
                    <li class="flex min-w-0 items-start gap-2 text-muted-foreground">
                      <Check class="mt-[3px] size-3.5 shrink-0 text-foreground" aria-hidden="true" />
                      <span class="min-w-0 wrap-anywhere">{change}</span>
                    </li>
                  {/each}
                </ul>
              {/if}
              {#if turn.answer}<p data-ask-answer="" dir="auto" class="whitespace-pre-wrap wrap-anywhere">{turn.answer}</p>{/if}
              {#if turn.undone}
                <p class="text-[12px] text-muted-foreground">{t("Undone")}</p>
              {:else if turn.undoLabel}
                <Button type="button" size="sm" variant="ghost" onclick={() => ask.undo(turn.id)} class="border border-border bg-none">
                  {t("Undo changes")}
                </Button>
              {/if}
              {#if turn.refused && index === ask.turns.length - 1}{@render suggestions(true)}{/if}
            </li>
          {/each}
        </ol>
      {:else}
        <div class="space-y-3">
          <p class="text-muted-foreground">{t("Find records or make changes in Larkspur.")}</p>
          {@render suggestions(false)}
          {@render current?.()}
        </div>
      {/if}
      {#if ask.notice}
        <div class="mt-3 space-y-2 border-t border-border pt-3">
          <p role="status" class="text-muted-foreground">{ask.notice}</p>
          {#if ask.fallbackAction}
            <Button type="button" size="sm" variant="ghost" onclick={ask.fallbackAction.run} disabled={ask.working} class="border border-border bg-none">
              {ask.fallbackAction.label}
            </Button>
          {/if}
        </div>
      {/if}
    </div>
    <div class="shrink-0 space-y-2 border-t border-border p-3">
      {#if ask.challenge}
        {#key ask.challenge.key}
          <AskChallenge endpoint={ask.challenge.endpoint} siteKey={ask.challenge.siteKey} onResult={ask.challenge.onResult} />
        {/key}
      {/if}
      {#if ask.remainingTries !== undefined}
        <p class="text-[12px] text-muted-foreground">{counted(t, ask.remainingTries, "{count} try left today", "{count} tries left today")}</p>
      {/if}
      <form
        bind:this={composer}
        class="flex items-center gap-2"
        onsubmit={(event) => {
          event.preventDefault()
          if (ask.working) ask.stop()
          else send(draft)
        }}
      >
        <Input
          bind:value={draft}
          aria-label={t("Ask about Larkspur")}
          placeholder={`${t("Ask about Larkspur")}…`}
          maxlength={ASK_MAX_MESSAGE_LENGTH}
          disabled={!ask.canSend}
          class="min-w-0 flex-1 text-[16px] min-[769px]:text-[13px]"
        />
        <Button variant={ask.working ? "default" : "primary"} type="submit" disabled={!ask.working && (!ask.canSend || !draft.trim())}>
          {ask.working ? t("Stop") : t("Send")}
        </Button>
      </form>
    </div>
  {/if}
</div>
