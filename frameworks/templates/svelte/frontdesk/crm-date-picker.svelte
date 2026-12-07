<script lang="ts">
  /* Frontdesk's date field: the calendar, its buttons and the chosen date in the reader's language. */
  import {
    CalendarGrid, CalendarHeader, CalendarHeading, CalendarNext, CalendarPrevious,
    DatePicker, DatePickerContent, DatePickerField, DatePickerInput, DatePickerTrigger,
  } from "$lib/components/keyframery/date-picker"

  import type { Language } from "./data"
  import { date, fill, localeForLanguage } from "./format"
  import { useLanguage } from "./i18n"

  let { label, value, onChange, min, fieldClassName }: {
    label: string; value: string | null; onChange: (value: string | null) => void; min?: string; fieldClassName?: string
  } = $props()

  const labels = {
    en: { choose: "Choose date", selected: "Choose date, {date}", previous: "Previous month", next: "Next month" },
    es: { choose: "Elegir fecha", selected: "Elegir fecha, {date}", previous: "Mes anterior", next: "Mes siguiente" },
    ar: { choose: "اختيار التاريخ", selected: "اختيار التاريخ، {date}", previous: "الشهر السابق", next: "الشهر التالي" },
  } satisfies Record<Language, Record<string, string>>
  const language = useLanguage()
  let copy = $derived(labels[language()])
</script>

<DatePicker
  locale={localeForLanguage(language())}
  weekdayFormat={language() === "ar" ? "narrow" : undefined}
  {value}
  {min}
  onValueChange={(next) => onChange(typeof next === "string" ? next : null)}
>
  <DatePickerField class={fieldClassName}>
    <DatePickerInput aria-label={label} />
    <DatePickerTrigger aria-label={value ? fill(copy.selected, { date: date(value, language()) }) : copy.choose} />
  </DatePickerField>
  <DatePickerContent aria-label={copy.choose}>
    <CalendarHeader>
      <CalendarPrevious aria-label={copy.previous} />
      <CalendarHeading />
      <CalendarNext aria-label={copy.next} />
    </CalendarHeader>
    <CalendarGrid />
  </DatePickerContent>
</DatePicker>
