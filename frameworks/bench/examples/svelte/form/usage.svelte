<script lang="ts">
import { Form, FormItem, FormLabel, FormMessage, FormSubmit } from "$lib/components/keyframery/form"
import { Input } from "$lib/components/keyframery/input"
</script>

<Form submit={async (data) => console.log(data.get("email"))}>
  <FormItem name="email">
    <FormLabel>Email</FormLabel>
    <Input type="email" required />
    <FormMessage />
  </FormItem>
  <FormSubmit>Subscribe</FormSubmit>
</Form>
