import * as React from "react"
import { cn } from "cn"
import { Label as LabelPrimitive } from "radix-ui"
import { useI18n } from "@/i18n/I18nProvider"
import { translateChildren } from "@/i18n/translations"

function Label({
  className,
  ...props
}) {
  const { t } = useI18n()
  return (
    <LabelPrimitive.Root
      data-slot="label"
      className={cn(
        "flex items-center gap-2 text-sm leading-none font-medium select-none group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:opacity-50",
        className
      )}
      {...props}
    >
      {translateChildren(props.children, t)}
    </LabelPrimitive.Root>
  )
}

export { Label }
