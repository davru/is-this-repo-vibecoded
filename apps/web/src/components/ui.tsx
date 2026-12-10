import type { ComponentProps, ReactNode } from 'react'

const cx = (...classes: Array<string | false | null | undefined>) =>
  classes.filter(Boolean).join(' ')

export function Card({ className, ...props }: ComponentProps<'section'>) {
  return (
    <section
      className={cx(
        'border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900',
        className,
      )}
      {...props}
    />
  )
}

export function CardHeader({
  title,
  description,
  aside,
}: {
  title: ReactNode
  description?: ReactNode
  aside?: ReactNode
}) {
  return (
    <header className="flex items-start justify-between gap-4 border-b border-gray-200 p-4 sm:p-6 dark:border-gray-800">
      <div>
        <h2 className="text-lg font-light tracking-tight text-black sm:text-xl dark:text-white">
          {title}
        </h2>
        {description && (
          <p className="mt-1 text-xs text-gray-600 sm:text-sm dark:text-gray-400">{description}</p>
        )}
      </div>
      {aside}
    </header>
  )
}

export function Eyebrow({ icon, children }: { icon?: ReactNode; children: ReactNode }) {
  return (
    <div className="inline-flex items-center gap-2 border border-gray-200 px-3 py-1.5 text-xs uppercase tracking-wider text-gray-700 sm:px-4 sm:py-2 dark:border-gray-800 dark:text-gray-300">
      {icon}
      {children}
    </div>
  )
}

/** Decorative bar: the number it shows is always printed next to it. */
export function Meter({ value, className }: { value: number; className?: string }) {
  return (
    <div aria-hidden="true" className={cx('h-1.5 w-full bg-gray-100 dark:bg-gray-800', className)}>
      <div
        className="h-full bg-black transition-[width] duration-700 ease-out dark:bg-white"
        style={{ width: `${value}%` }}
      />
    </div>
  )
}

export function Tag({ children, strong }: { children: ReactNode; strong?: boolean }) {
  return (
    <span
      className={cx(
        'inline-flex shrink-0 items-center px-2 py-0.5 font-mono text-xs',
        strong
          ? 'bg-black text-white dark:bg-white dark:text-black'
          : 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
      )}
    >
      {children}
    </span>
  )
}

export function GitHubIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
    </svg>
  )
}

export { cx }
