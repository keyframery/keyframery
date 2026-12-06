<script setup lang="ts">
import { computed, mergeProps } from "vue"

import { Button } from "@/components/keyframery/button"

import { ErrorPage } from "../errors"
import { PageHeader, pageStack } from "../kit"
import { usePeopleT } from "../people-strings"
import { linkProps, useRouter } from "../router"
import { useStore } from "../store"
import { listPath } from "./invoice-path"
import InvoiceEditor from "./InvoiceEditor.vue"

const props = defineProps<{ id?: string }>()
const { state } = useStore()
const router = useRouter()
const t = usePeopleT()
const invoice = computed(() => state.invoices.find((row) => row.id === props.id))
</script>

<template>
  <ErrorPage v-if="id && !invoice" code="404" />
  <div v-else-if="invoice?.status === 'paid' || invoice?.status === 'void'" :class="pageStack">
        <PageHeader :title="t('Edit invoice')" :back="{ to: `${listPath}/${id}`, label: t('Back to invoice') }"><template #description><bdi>{{ invoice.number }}</bdi></template></PageHeader>
        <p class="max-w-2xl text-sm text-muted-foreground">
          {{ t("Paid and void invoices can’t be changed. Void an unpaid invoice to cancel it, or duplicate this one to start a new draft.") }}
        </p>
        <Button class="self-start"><template #render="{ props, children }"><a v-bind="mergeProps(props, linkProps(router, `${listPath}/${id}`))"><component :is="children" /></a></template>{{ t("Back to invoice") }}</Button>
      </div>
  <InvoiceEditor v-else :invoice="invoice" />
</template>
