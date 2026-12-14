import { Form, FormItem, FormLabel, FormMessage, FormSubmit } from "@/components/keyframery/form"
import { Input } from "@/components/keyframery/input"

export default function Usage() {
  return (
    <Form submit={async (data) => console.log(data.get("email"))}>
      <FormItem name="email">
        <FormLabel>Email</FormLabel>
        <Input type="email" required />
        <FormMessage />
      </FormItem>
      <FormSubmit>Subscribe</FormSubmit>
    </Form>
  )
}
