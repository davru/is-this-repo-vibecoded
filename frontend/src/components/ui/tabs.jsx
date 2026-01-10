import { useState } from 'react'

export function Tabs({ defaultValue, children, className = "", ...props }) {
  const [activeTab, setActiveTab] = useState(defaultValue)

  return (
    <div className={className} data-active-tab={activeTab} {...props}>
      {typeof children === 'function' ? children({ activeTab, setActiveTab }) : children}
    </div>
  )
}

export function TabsList({ children, className = "", activeTab, setActiveTab, ...props }) {
  return (
    <div
      className={`inline-flex border-b border-gray-200 dark:border-gray-800 ${className}`}
      {...props}
    >
      {children}
    </div>
  )
}

export function TabsTrigger({ value, children, className = "", activeTab, setActiveTab, ...props }) {
  const isActive = activeTab === value

  return (
    <button
      onClick={() => setActiveTab(value)}
      className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px ${
        isActive
          ? 'border-black dark:border-white text-black dark:text-white'
          : 'border-transparent text-gray-700 dark:text-gray-300 hover:text-black dark:hover:text-white'
      } ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}

export function TabsContent({ value, children, className = "", activeTab, ...props }) {
  if (activeTab !== value) return null

  return (
    <div className={`pt-6 ${className}`} {...props}>
      {children}
    </div>
  )
}
