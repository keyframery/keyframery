import { Kbd, KbdCombo } from "@/components/keyframery/kbd"

export default function Usage() {
  return (
    <>
      <Kbd>Esc</Kbd>
      <KbdCombo keys={["mod", "k"]} />
    </>
  )
}
