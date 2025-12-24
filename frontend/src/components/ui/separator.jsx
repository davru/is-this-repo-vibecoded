export function Separator({ className = "", orientation = "horizontal", ...props }) {
  return orientation === "horizontal" ? (
    <div
      className={`h-px w-full bg-gray-200 dark:bg-gray-800 ${className}`}
      {...props}
    />
  ) : (
    <div
      className={`w-px h-full bg-gray-200 dark:bg-gray-800 ${className}`}
      {...props}
    />
  )
}
