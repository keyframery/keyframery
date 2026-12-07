<script setup lang="ts">
import { DescriptionListDetails, DescriptionListItem, DescriptionListTerm, DescriptionListValue } from "@/components/keyframery/description-list"

defineProps<{ label: string }>()
</script>

<template>
  <DescriptionListItem>
      <DescriptionListTerm>{{ label }}</DescriptionListTerm>
      <DescriptionListDetails><DescriptionListValue><slot /></DescriptionListValue></DescriptionListDetails>
    </DescriptionListItem>
</template>
