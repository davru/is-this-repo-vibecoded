export function Badge({ className = "", variant = "default", children, ...props }) {
  const variants = {
    default: "bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100",
    critical: "bg-black dark:bg-white text-white dark:text-black",
    warning: "bg-gray-800 dark:bg-gray-200 text-white dark:text-gray-900",
    info: "bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300",
    outline: "border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300"
  }

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 text-xs font-medium ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </span>
  )
}
