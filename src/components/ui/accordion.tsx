import * as React from "react"
import { cn } from "@/lib/utils"
import { ChevronDown } from "lucide-react"

interface AccordionContextValue {
  type: "single" | "multiple"
  value: string | string[]
  onItemToggle: (itemValue: string) => void
}

const AccordionContext = React.createContext<AccordionContextValue | null>(null)

function useAccordionContext() {
  const ctx = React.useContext(AccordionContext)
  if (!ctx)
    throw new Error("Accordion components must be used within an Accordion")
  return ctx
}

interface AccordionItemContextValue {
  isOpen: boolean
  onToggle: () => void
}

const AccordionItemContext =
  React.createContext<AccordionItemContextValue | null>(null)

function useAccordionItemContext() {
  const ctx = React.useContext(AccordionItemContext)
  if (!ctx)
    throw new Error(
      "AccordionItem components must be used within an AccordionItem",
    )
  return ctx
}

interface AccordionProps {
  type?: "single" | "multiple"
  value?: string | string[]
  defaultValue?: string | string[]
  onValueChange?: (value: string | string[]) => void
  children: React.ReactNode
  className?: string
}

function Accordion({
  type = "single",
  value: controlledValue,
  defaultValue,
  onValueChange,
  children,
  className,
}: AccordionProps) {
  const [internalValue, setInternalValue] = React.useState<string | string[]>(
    defaultValue ?? (type === "single" ? "" : []),
  )

  const isControlled = controlledValue !== undefined
  const currentValue = isControlled ? controlledValue : internalValue

  const onItemToggle = React.useCallback(
    (itemValue: string) => {
      const newValue =
        type === "single"
          ? currentValue === itemValue
            ? ""
            : itemValue
          : Array.isArray(currentValue)
            ? currentValue.includes(itemValue)
              ? currentValue.filter((v) => v !== itemValue)
              : [...currentValue, itemValue]
            : [itemValue]

      if (!isControlled) setInternalValue(newValue)
      onValueChange?.(newValue)
    },
    [type, currentValue, isControlled, onValueChange],
  )

  return (
    <AccordionContext.Provider value={{ type, value: currentValue, onItemToggle }}>
      <div className={cn("divide-y divide-border", className)}>
        {children}
      </div>
    </AccordionContext.Provider>
  )
}

interface AccordionItemProps {
  value: string
  children: React.ReactNode
  className?: string
}

function AccordionItem({ value, children, className }: AccordionItemProps) {
  const ctx = useAccordionContext()
  const isOpen =
    ctx.type === "single"
      ? ctx.value === value
      : Array.isArray(ctx.value) && ctx.value.includes(value)
  const onToggle = React.useCallback(() => ctx.onItemToggle(value), [ctx, value])

  return (
    <AccordionItemContext.Provider value={{ isOpen, onToggle }}>
      <div
        className={cn("py-1", className)}
        data-state={isOpen ? "open" : "closed"}
      >
        {children}
      </div>
    </AccordionItemContext.Provider>
  )
}

const AccordionTrigger = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement>
>(({ className, children, ...props }, ref) => {
  const { isOpen, onToggle } = useAccordionItemContext()
  return (
    <button
      ref={ref}
      type="button"
      onClick={onToggle}
      className={cn(
        "flex w-full items-center justify-between py-3 text-sm font-medium transition-all hover:underline text-left",
        className,
      )}
      {...props}
    >
      {children}
      <ChevronDown
        className={cn(
          "h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200",
          isOpen && "rotate-180",
        )}
      />
    </button>
  )
})
AccordionTrigger.displayName = "AccordionTrigger"

const AccordionContent = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, children, ...props }, ref) => {
  const { isOpen } = useAccordionItemContext()
  const contentRef = React.useRef<HTMLDivElement>(null)

  return (
    <div
      ref={ref}
      className={cn(
        "overflow-hidden transition-all duration-200 ease-in-out",
        isOpen ? "max-h-[500px] opacity-100" : "max-h-0 opacity-0",
      )}
      {...props}
    >
      <div
        ref={contentRef}
        className={cn("pb-3 pt-0 text-sm text-muted-foreground", className)}
      >
        {children}
      </div>
    </div>
  )
})
AccordionContent.displayName = "AccordionContent"

export { Accordion, AccordionItem, AccordionTrigger, AccordionContent }
