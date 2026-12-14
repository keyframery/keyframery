import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/keyframery/tooltip"

export default function Usage() {
  return (
    <Tooltip>
      <TooltipTrigger>Hover</TooltipTrigger>
      <TooltipContent>Add to library</TooltipContent>
    </Tooltip>
  )
}
