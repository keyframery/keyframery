<script lang="ts">
import { Field, FieldDescription, FieldError, FieldLabel } from "$lib/components/keyframery/field"
import { Input } from "$lib/components/keyframery/input"
</script>

<Field name="email">
  <FieldLabel>Email</FieldLabel>
  <Input type="email" required />
  <FieldDescription>We never share it.</FieldDescription>
  <FieldError match="valueMissing">Enter your email.</FieldError>
</Field>
