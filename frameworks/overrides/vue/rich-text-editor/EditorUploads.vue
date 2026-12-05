<script setup lang="ts">
import { Image, X } from "@lucide/vue"
import { Button as Key } from "@ui-sdk/vue/button"
import { Button } from "@/components/keyframery/button"
import { Input } from "@/components/keyframery/input"
import EditorDecorativeField from "./EditorDecorativeField.vue"
import { editorIconKey, editorKey, parts, type LabelFor } from "./parts"

defineProps<{ labelFor: LabelFor }>()
</script>

<template>
  <parts.UploadStatus v-slot="{ state }">
    <form v-for="upload in state.uploads" :key="upload.id" class="kf-editor-upload-row" :data-upload-id="upload.id" :data-upload-state="upload.state">
      <input type="hidden" name="id" :value="upload.id" />
      <span class="kf-editor-upload-name"><Image :size="16" :stroke-width="1.5" aria-hidden="true" />{{ upload.name }}</span>
      <template v-if="upload.state === 'needs-alt'">
        <Input name="alt" :aria-label="labelFor('altText', 'Alt text')" :placeholder="labelFor('altText', 'Alt text')" />
        <EditorDecorativeField :label="labelFor('decorativeImage', 'Decorative image')" />
        <Button type="submit" size="sm" variant="primary">{{ labelFor("uploadImage", "Upload image") }}</Button>
      </template>
      <span v-if="upload.state === 'uploading'" class="kf-editor-upload-progress" role="progressbar"
        :aria-label="labelFor('uploadProgress', 'Image upload progress')" :aria-valuemin="0" :aria-valuemax="100" :aria-valuenow="Math.round(upload.progress * 100)">
        <span :style="{ inlineSize: Math.round(upload.progress * 100) + '%' }" />
      </span>
      <template v-if="upload.state === 'error'">
        <span class="kf-editor-upload-error">{{ labelFor("uploadFailed", "Upload failed") }}</span>
        <Key type="button" :class="editorKey" data-upload-action="retry">{{ labelFor("retry", "Retry") }}</Key>
      </template>
      <Key type="button" :class="editorIconKey" :aria-label="labelFor('removeUpload', 'Remove upload')" data-upload-action="remove">
        <X :size="16" :stroke-width="1.5" aria-hidden="true" />
      </Key>
    </form>
  </parts.UploadStatus>
</template>
