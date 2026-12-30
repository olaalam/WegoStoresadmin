"use client"

import * as React from "react"
import { cn } from "cn"
import { CheckIcon, ChevronDownIcon, ChevronUpIcon, SearchIcon } from "lucide-react"
import { Select as SelectPrimitive } from "radix-ui"
import { useI18n } from "@/i18n/I18nProvider"
import { translateChildren } from "@/i18n/translations"

const SelectSearchContext = React.createContext("")

function Select({
  ...props
}) {
  return <SelectPrimitive.Root data-slot="select" {...props} />
}

function SelectGroup({
  ...props
}) {
  return <SelectPrimitive.Group data-slot="select-group" {...props} />
}

function SelectValue({
  placeholder,
  ...props
}) {
  const { t } = useI18n()
  return (
    <SelectPrimitive.Value
      data-slot="select-value"
      placeholder={typeof placeholder === "string" ? t(placeholder) : placeholder}
      {...props}
    />
  )
}

function SelectTrigger({
  className,
  size = "default",
  children,
  ...props
}) {
  const { t } = useI18n()
  return (
    <SelectPrimitive.Trigger
      data-slot="select-trigger"
      data-size={size}
      className={cn(
        "flex w-full min-w-0 max-w-full items-center justify-between overflow-hidden gap-2 rounded-xl border border-input bg-background px-3.5 py-2 text-sm whitespace-nowrap shadow-sm transition-all duration-200 outline-none hover:border-zinc-400 hover:bg-zinc-50/70 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 data-[placeholder]:text-muted-foreground data-[size=default]:h-10 data-[size=sm]:h-9 *:data-[slot=select-value]:block *:data-[slot=select-value]:min-w-0 *:data-[slot=select-value]:flex-1 *:data-[slot=select-value]:truncate *:data-[slot=select-value]:text-start dark:hover:border-zinc-600 dark:hover:bg-zinc-800/60 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='text-'])]:text-muted-foreground",
        className
      )}
      {...props}
      onPointerEnter={(event) => {
        props.onPointerEnter?.(event)
        // Show the full value on hover when it is cut off.
        const value = event.currentTarget.querySelector('[data-slot="select-value"]')
        event.currentTarget.title = value?.textContent ?? ""
      }}
    >
      {translateChildren(children, t)}
      <SelectPrimitive.Icon asChild>
        <ChevronDownIcon className="size-4 opacity-50" />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  )
}

function SelectContent({
  className,
  children,
  position = "item-aligned",
  align = "center",
  searchable = true,
  searchPlaceholder = "Search...",
  ...props
}) {
  const { t } = useI18n()
  const [search, setSearch] = React.useState("")
  const query = search.trim().toLocaleLowerCase()
  // Clear the search when the list closes (the search box unmounts).
  const searchBoxRef = React.useCallback((node) => {
    if (!node) setSearch("")
  }, [])

  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Content
        data-slot="select-content"
        className={cn(
          "relative z-50 max-h-(--radix-select-content-available-height) max-w-[min(92vw,28rem)] min-w-[8rem] origin-(--radix-select-content-transform-origin) overflow-x-hidden overflow-y-auto rounded-xl border border-border/80 bg-popover/95 text-popover-foreground shadow-xl shadow-black/10 backdrop-blur-md data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95",
          position === "popper" &&
            "data-[side=bottom]:translate-y-1 data-[side=left]:-translate-x-1 data-[side=right]:translate-x-1 data-[side=top]:-translate-y-1",
          className
        )}
        position={position}
        align={align}
        {...props}
      >
        {searchable && (
          <div ref={searchBoxRef} className="sticky top-0 z-10 border-b bg-popover p-2">
            <div className="flex h-9 items-center gap-2 rounded-lg border border-input bg-background px-3 shadow-sm">
              <SearchIcon className="size-4 shrink-0 opacity-50" />
              <input
                type="text"
                data-slot="select-search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                onKeyDown={(event) => event.stopPropagation()}
                placeholder={t(searchPlaceholder)}
                className="h-full w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                aria-label={t(searchPlaceholder)}
              />
            </div>
          </div>
        )}
        <SelectScrollUpButton />
        <SelectPrimitive.Viewport
          className={cn(
            "p-1",
            position === "popper" &&
              "h-[var(--radix-select-trigger-height)] w-full min-w-[var(--radix-select-trigger-width)] scroll-my-1"
          )}
        >
          <SelectSearchContext.Provider value={query}>
            {children}
          </SelectSearchContext.Provider>
        </SelectPrimitive.Viewport>
        <SelectScrollDownButton />
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  )
}

function getNodeText(node) {
  if (typeof node === "string" || typeof node === "number") {
    return String(node)
  }
  if (!React.isValidElement(node)) return ""

  return React.Children.toArray(node.props.children)
    .map(getNodeText)
    .join(" ")
}

function SelectLabel({
  className,
  children,
  ...props
}) {
  const { t } = useI18n()
  return (
    <SelectPrimitive.Label
      data-slot="select-label"
      className={cn("px-2 py-1.5 text-xs text-muted-foreground", className)}
      {...props}
    >
      {translateChildren(children, t)}
    </SelectPrimitive.Label>
  )
}

function SelectItem({
  className,
  children,
  ...props
}) {
  const { t } = useI18n()
  const query = React.useContext(SelectSearchContext)
  const content = translateChildren(children, t)
  // Non-matching items are hidden, not removed: removing them makes Radix
  // lose the selected value and move focus out of the search box.
  const hidden =
    Boolean(query) &&
    !getNodeText(content).toLocaleLowerCase().includes(query)

  return (
    <SelectPrimitive.Item
      data-slot="select-item"
      className={cn(
        "relative flex w-full cursor-default items-center gap-2 rounded-lg py-2 pe-8 ps-2.5 text-start text-sm break-words whitespace-normal outline-hidden select-none transition-colors focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='text-'])]:text-muted-foreground *:[span]:last:flex *:[span]:last:items-center *:[span]:last:gap-2",
        className,
        hidden && "hidden"
      )}
      {...props}
      onPointerMove={(event) => {
        props.onPointerMove?.(event)
        // Keep typing in the search box when the mouse rests over an option.
        if (document.activeElement?.dataset.slot === "select-search") {
          event.preventDefault()
        }
      }}
    >
      <span
        data-slot="select-item-indicator"
        className="absolute end-2 flex size-3.5 items-center justify-center"
      >
        <SelectPrimitive.ItemIndicator>
          <CheckIcon className="size-4" />
        </SelectPrimitive.ItemIndicator>
      </span>
      <SelectPrimitive.ItemText>
        {content}
      </SelectPrimitive.ItemText>
    </SelectPrimitive.Item>
  )
}

function SelectSeparator({
  className,
  ...props
}) {
  return (
    <SelectPrimitive.Separator
      data-slot="select-separator"
      className={cn("pointer-events-none -mx-1 my-1 h-px bg-border", className)}
      {...props}
    />
  )
}

function SelectScrollUpButton({
  className,
  ...props
}) {
  return (
    <SelectPrimitive.ScrollUpButton
      data-slot="select-scroll-up-button"
      className={cn(
        "flex cursor-default items-center justify-center py-1",
        className
      )}
      {...props}
    >
      <ChevronUpIcon className="size-4" />
    </SelectPrimitive.ScrollUpButton>
  )
}

function SelectScrollDownButton({
  className,
  ...props
}) {
  return (
    <SelectPrimitive.ScrollDownButton
      data-slot="select-scroll-down-button"
      className={cn(
        "flex cursor-default items-center justify-center py-1",
        className
      )}
      {...props}
    >
      <ChevronDownIcon className="size-4" />
    </SelectPrimitive.ScrollDownButton>
  )
}

export {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
}
