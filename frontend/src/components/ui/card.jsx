export function Card({ className = "", children, ...props }) {
  return (
    <div
      className={`border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 ${className}`}
      {...props}
    >
      {children}
    </div>
  )
}

export function CardHeader({ className = "", children, ...props }) {
  return (
    <div
      className={`border-b border-gray-200 dark:border-gray-800 p-4 sm:p-6 ${className}`}
      {...props}
    >
      {children}
    </div>
  )
}

export function CardTitle({ className = "", children, ...props }) {
  return (
    <h3
      className={`text-xl sm:text-2xl font-light text-black dark:text-white tracking-tight ${className}`}
      {...props}
    >
      {children}
    </h3>
  )
}

export function CardDescription({ className = "", children, ...props }) {
  return (
    <p
      className={`text-xs sm:text-sm text-gray-500 dark:text-gray-400 ${className}`}
      {...props}
    >
      {children}
    </p>
  )
}

export function CardContent({ className = "", children, ...props }) {
  return (
    <div
      className={`p-4 sm:p-6 ${className}`}
      {...props}
    >
      {children}
    </div>
  )
}

export function CardFooter({ className = "", children, ...props }) {
  return (
    <div
      className={`border-t border-gray-200 dark:border-gray-800 p-4 sm:p-6 bg-gray-50 dark:bg-gray-950 ${className}`}
      {...props}
    >
      {children}
    </div>
  )
}
