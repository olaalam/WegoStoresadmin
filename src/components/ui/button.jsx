import * as React from "react"
import { cva } from "class-variance-authority";
import { cn } from "cn"
import { Slot } from "radix-ui"
import { useI18n } from "@/i18n/I18nProvider"
import { translateChildren } from "@/i18n/translations"

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-xl text-sm font-medium whitespace-nowrap transition-all outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "bg-gradient-to-r from-zinc-950 via-zinc-800 to-zinc-600 text-white shadow-sm hover:from-zinc-900 hover:via-zinc-700 hover:to-zinc-500 dark:from-zinc-100 dark:via-zinc-300 dark:to-zinc-400 dark:text-zinc-950 dark:hover:from-white dark:hover:via-zinc-200 dark:hover:to-zinc-300",
        destructive:
          "bg-destructive text-white hover:bg-destructive/90 focus-visible:ring-destructive/20 dark:bg-destructive/60 dark:focus-visible:ring-destructive/40",
        outline:
          "border bg-gradient-to-r from-white via-zinc-50 to-zinc-100 text-foreground shadow-xs hover:from-zinc-100 hover:via-zinc-200 hover:to-zinc-200 dark:border-input dark:from-zinc-800 dark:via-zinc-700 dark:to-zinc-700 dark:hover:from-zinc-700 dark:hover:via-zinc-600 dark:hover:to-zinc-600",
        secondary:
          "bg-gradient-to-r from-zinc-100 via-zinc-200 to-zinc-300 text-zinc-900 hover:from-zinc-200 hover:via-zinc-300 hover:to-zinc-400 dark:from-zinc-700 dark:via-zinc-600 dark:to-zinc-500 dark:text-zinc-50 dark:hover:from-zinc-600 dark:hover:via-zinc-500 dark:hover:to-zinc-400",
        ghost:
          "hover:bg-gradient-to-r hover:from-zinc-100 hover:via-zinc-200 hover:to-zinc-300 hover:text-zinc-950 dark:hover:from-zinc-700 dark:hover:via-zinc-600 dark:hover:to-zinc-500 dark:hover:text-zinc-50",
        link: "bg-gradient-to-r from-zinc-950 via-zinc-600 to-zinc-500 bg-clip-text text-transparent underline-offset-4 hover:underline dark:from-zinc-100 dark:via-zinc-300 dark:to-zinc-500",
      },
      size: {
        default: "h-10 px-4 py-2 has-[>svg]:px-3",
        xs: "h-6 gap-1 rounded-md px-2 text-xs has-[>svg]:px-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-8 gap-1.5 rounded-md px-3 has-[>svg]:px-2.5",
        lg: "h-10 rounded-md px-6 has-[>svg]:px-4",
        icon: "size-10",
        "icon-xs": "size-6 rounded-md [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-8",
        "icon-lg": "size-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  children,
  ...props
}) {
  const Comp = asChild ? Slot.Root : "button"
  const { t } = useI18n()

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    >
      {translateChildren(children, t)}
    </Comp>
  )
}

export { Button, buttonVariants }
