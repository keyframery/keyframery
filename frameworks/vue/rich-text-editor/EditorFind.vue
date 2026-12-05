<script setup lang="ts">
import { ChevronDown, ChevronUp, Search, X } from "@lucide/vue"
import { Button as Key } from "@ui-sdk/vue/button"
import { Input } from "@/components/keyframery/input"
import { cn } from "@/lib/utils"
import { editorIconKey, editorKey, editorPanel, parts, type LabelFor } from "./parts"

defineProps<{ labelFor: LabelFor }>()
</script>

<template>
  <parts.FindBar :class="cn(editorPanel, 'kf-editor-find')" v-slot="{ state: { find } }">
    <template v-if="find">
      <div class="kf-editor-find-row">
        <Search :size="16" :stroke-width="1.5" aria-hidden="true" />
        <Input name="find" :aria-label="labelFor('find', 'Find')" :placeholder="labelFor('find', 'Find')" :default-value="find.query" />
        <output aria-live="polite" class="kf-editor-match-count">
          {{ find.query && (find.total
            ? labelFor("matchCount", "{index} of {total}").replace("{index}", String(find.index)).replace("{total}", String(find.total))
            : labelFor("noMatches", "No matches")) }}
        </output>
        <Key type="button" :class="editorIconKey" data-editor-action="find-previous" :aria-label="labelFor('previousMatch', 'Previous match')">
          <ChevronUp :size="16" :stroke-width="1.5" aria-hidden="true" />
        </Key>
        <Key type="button" :class="editorIconKey" data-editor-action="find-next" :aria-label="labelFor('nextMatch', 'Next match')">
          <ChevronDown :size="16" :stroke-width="1.5" aria-hidden="true" />
        </Key>
        <Key type="button" :class="editorIconKey" data-editor-action="cancel" :aria-label="labelFor('closeFind', 'Close find')">
          <X :size="16" :stroke-width="1.5" aria-hidden="true" />
        </Key>
      </div>
      <div class="kf-editor-find-row">
        <Input name="replace" :aria-label="labelFor('replaceWith', 'Replace with')" :placeholder="labelFor('replaceWith', 'Replace with')" />
        <Key type="button" :class="editorKey" data-editor-action="replace">{{ labelFor("replace", "Replace") }}</Key>
        <Key type="button" :class="editorKey" data-editor-action="replace-all">{{ labelFor("replaceAll", "Replace all") }}</Key>
      </div>
    </template>
  </parts.FindBar>
</template>
