export function Input({ className = "", ...props }) {
  return (
    <input
      className={`flex w-full border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 text-black dark:text-white px-4 py-3 text-[16px] placeholder:text-gray-400 dark:placeholder:text-gray-600 focus:outline-none focus:ring-1 focus:ring-black dark:focus:ring-white disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
      {...props}
    />
  )
}
