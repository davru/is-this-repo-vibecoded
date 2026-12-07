import { useState } from 'react'

/** Copies text to the clipboard and reports success for two seconds. */
export function useCopy(): [boolean, (text: string) => Promise<void>] {
  const [copied, setCopied] = useState(false)
  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard blocked: the text stays selectable on screen.
    }
  }
  return [copied, copy]
}
