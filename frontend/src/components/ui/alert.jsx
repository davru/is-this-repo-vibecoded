import { AlertCircle, Info, XCircle, AlertTriangle } from 'lucide-react'

export function Alert({ className = "", variant = "default", children, ...props }) {
  const variants = {
    default: "bg-gray-50 dark:bg-gray-900 border-gray-200 dark:border-gray-800 text-gray-900 dark:text-gray-100",
    error: "bg-gray-50 dark:bg-gray-900 border-gray-300 dark:border-gray-700 text-gray-900 dark:text-gray-100",
    warning: "bg-gray-50 dark:bg-gray-900 border-gray-300 dark:border-gray-700 text-gray-900 dark:text-gray-100",
    info: "bg-gray-50 dark:bg-gray-900 border-gray-200 dark:border-gray-800 text-gray-900 dark:text-gray-100"
  }

  return (
    <div
      className={`border p-4 ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </div>
  )
}

export function AlertTitle({ className = "", children, ...props }) {
  return (
    <h5
      className={`text-sm font-medium mb-1 ${className}`}
      {...props}
    >
      {children}
    </h5>
  )
}

export function AlertDescription({ className = "", children, ...props }) {
  return (
    <div
      className={`text-sm text-gray-700 dark:text-gray-300 ${className}`}
      {...props}
    >
      {children}
    </div>
  )
}
