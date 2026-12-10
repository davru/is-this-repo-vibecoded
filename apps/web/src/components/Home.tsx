import { Sparkles } from 'lucide-react'
import { useEffect } from 'react'
import { CliSection } from './CliSection.tsx'
import { SearchForm } from './SearchForm.tsx'
import { Eyebrow } from './ui.tsx'

export function Home() {
  useEffect(() => {
    document.title = 'Is this repo vibe coded? Find out how much of a GitHub repo was written by AI'
  }, [])
  return (
    <main>
      <div className="mb-12 text-center sm:mb-14">
        <Eyebrow icon={<Sparkles className="h-3 w-3" aria-hidden="true" />}>
          AI code detection
        </Eyebrow>
        <h1 className="mt-6 mb-4 px-4 text-4xl leading-none font-light tracking-tighter text-black sm:mt-8 sm:mb-6 sm:text-5xl md:text-6xl lg:text-7xl dark:text-white">
          Is this repo
          <br />
          <span className="italic">vibe coded</span>?
        </h1>
        <p className="mx-auto max-w-2xl px-4 text-sm leading-relaxed text-gray-700 sm:text-base lg:text-lg dark:text-gray-300">
          Find out how much of a repository was written by AI, with which tools, and whether anyone
          was reviewing. Agent-signed commits, Lovable and Bolt templates, agent config files and
          the habits of generated code.
        </p>
      </div>
      <SearchForm examples />
      <CliSection />
    </main>
  )
}
