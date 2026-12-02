/* shadcn's names for the field parts: FormItem and FormField are Keyframery's Field (a field takes the
   `name` its control submits under, and wires its label, description and errors itself). */
export { default as Form, type FormProps } from "./form.svelte"
export { default as FormStatus, type FormStatusProps } from "./form-status.svelte"
export { default as FormSubmit, type FormSubmitProps } from "./form-submit.svelte"
export {
  FieldControl as FormControl,
  FieldDescription as FormDescription,
  Field as FormField,
  Field as FormItem,
  FieldLabel as FormLabel,
  FieldError as FormMessage,
  useFieldControl,
} from "$lib/components/keyframery/field"
export { form, type FormOptions, type FormResult, type FormStatus as FormStatusValue } from "$lib/components/keyframery/core/form-core"
