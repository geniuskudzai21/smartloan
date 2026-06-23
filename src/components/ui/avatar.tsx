import * as React from "react"
import { cn } from "@/lib/utils"

interface AvatarProps extends React.HTMLAttributes<HTMLDivElement> {
  src?: string | null
  alt?: string
  fallback?: string
  size?: number
}

const Avatar = React.forwardRef<HTMLDivElement, AvatarProps>(
  ({ className, src, alt = "", fallback, size = 40, ...props }, ref) => {
    const [error, setError] = React.useState(false)

    React.useEffect(() => {
      setError(false)
    }, [src])

    if (src && !error) {
      return (
        <div
          ref={ref}
          className={cn("relative overflow-hidden rounded-full", className)}
          style={{ width: size, height: size }}
          {...props}
        >
          <img
            src={src}
            alt={alt}
            className="h-full w-full object-cover"
            onError={() => setError(true)}
          />
        </div>
      )
    }

    return (
      <div
        ref={ref}
        className={cn(
          "flex items-center justify-center rounded-full bg-primary text-primary-foreground font-semibold",
          className,
        )}
        style={{ width: size, height: size, fontSize: size * 0.4 }}
        {...props}
      >
        {fallback ? fallback.charAt(0).toUpperCase() : "?"}
      </div>
    )
  },
)
Avatar.displayName = "Avatar"

export { Avatar }
