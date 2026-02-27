import { Github, Heart, Loader2, Search, Sparkles } from 'lucide-react'
import { useState } from 'react'
import AnalysisResults from './components/AnalysisResults'
import CliSection from './components/CliSection'
import ErrorMessage from './components/ErrorMessage'
import { ThemeToggle } from './components/ThemeToggle'
import { Button } from './components/ui/button'
import { Card } from './components/ui/card'
import { Input } from './components/ui/input'

const API_URL = import.meta.env.VITE_API_URL || '/api'

// Friendly console greeting for curious devs
/* eslint-disable no-console */
console.log(
  '%c✨ Yes — I have been %cVIBE CODED%c ✨\n%cBuilt with ❤️ — explore more at %chttps://davru.dev',
  'background:linear-gradient(90deg,#111827,#3b82f6); color:#fff; padding:10px 14px; border-radius:8px; font-weight:700; font-size:13px;',
  'background:linear-gradient(90deg,#06b6d4,#8b5cf6); -webkit-background-clip:text; color:transparent; padding:10px 8px; font-weight:800; font-size:13px;',
  'background:transparent; color:#fff; padding:10px 6px; font-weight:700; font-size:13px;',
  'color:#9ca3af; font-size:12px; padding-top:8px;',
  'color:#fff; font-weight:700; text-decoration:underline;'
)
/* eslint-enable no-console */

function App() {
  const [repoUrl, setRepoUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState(null)
  const [error, setError] = useState(null)
  const [cache, setCache] = useState({}) // Cache for analyzed repos
  const [usedCache, setUsedCache] = useState(false) // Track if result is from cache

  const parseErrorBody = async (response) => {
    const contentType = response.headers.get('content-type') || ''
    if (contentType.includes('application/json')) {
      const data = await response.json()
      if (data?.detail) {
        return data.detail
      }
    } else {
      const text = await response.text()
      if (text) {
        try {
          const data = JSON.parse(text)
          if (data?.detail) {
            return data.detail
          }
        } catch (parseError) {
          // Ignore parse errors and fall back to default
        }
      }
    }
    return 'Analysis failed'
  }

  const analyzeRepo = async (e) => {
    e.preventDefault()
    
    if (!repoUrl.trim()) {
      setError({ 
        type: 'validation',
        message: 'Please enter a repository URL' 
      })
      return
    }

    // Normalize repo URL for caching
    const normalizedUrl = repoUrl.trim().toLowerCase()
    
    // Check cache first
    if (cache[normalizedUrl]) {
      setResults(cache[normalizedUrl])
      setError(null)
      setUsedCache(true)
      return
    }

    setLoading(true)
    setError(null)
    setResults(null)
    setUsedCache(false)

    if (window.rybbit) {
      window.rybbit.event('analyze_repo', { repo: normalizedUrl });
    }

    try {
      const response = await fetch(`${API_URL}/analyze`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ repo_url: repoUrl }),
      })

      if (response.ok) {
        const data = await response.json()
        setResults(data)
        setCache(prevCache => ({ ...prevCache, [normalizedUrl]: data }))
      } else if (response.status === 429) {
        setError({ type: 'rate-limit', message: 'Rate limit exceeded. Please try again in a minute.' })
      } else if (response.status === 404) {
        const msg = await parseErrorBody(response)
        setError({ type: 'not-found', message: msg })
      } else if (response.status === 400 || response.status === 422) {
        const msg = await parseErrorBody(response)
        setError({ type: 'validation', message: msg })
      } else if (response.status === 403) {
        const msg = await parseErrorBody(response)
        setError({ type: 'validation', message: msg })
      } else {
        const msg = await parseErrorBody(response)
        setError({ type: 'error', message: msg })
      }
    } catch {
      setError({ type: 'error', message: 'Network error. Please check your connection and try again.' })
    }

    setLoading(false)
  }

  return (
    <div className="min-h-screen bg-white dark:bg-black transition-colors">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        {/* Theme Toggle */}
        <div className="flex justify-end mb-6 sm:mb-8">
          <ThemeToggle />
        </div>

        {/* Enhanced Hero Section */}
        <header className="mb-12 sm:mb-14 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 sm:px-4 sm:py-2 border border-gray-200 dark:border-gray-800 mb-6 sm:mb-8 text-xs uppercase tracking-wider text-gray-700 dark:text-gray-300">
            <Sparkles className="w-3 h-3" />
            AI Code Detection
          </div>
          
          <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-light text-black dark:text-white mb-4 sm:mb-6 tracking-tighter leading-none px-4">
            Is this repo
            <br />
            <span className="italic">vibe coded</span>?
          </h1>
          
          <p className="text-gray-700 dark:text-gray-300 text-sm sm:text-base lg:text-lg max-w-2xl mx-auto leading-relaxed px-4">
            Detect AI-generated code patterns through heuristic analysis of commit history, 
            code structure, and repository metadata
          </p>

          {/* Stats
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-8 lg:gap-12 mb-8 sm:mb-12 text-xs sm:text-sm px-4">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-black dark:bg-white"></div>
              <span className="text-gray-700 dark:text-gray-300">25% Commits</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-black dark:bg-white"></div>
              <span className="text-gray-700 dark:text-gray-300">30% Code</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-black dark:bg-white"></div>
              <span className="text-gray-700 dark:text-gray-300">45% Metadata</span>
            </div>
          </div>
          */}
        </header>

        {/* Input Form */}
        <div className="mb-12 max-w-3xl mx-auto">
          <Card className="overflow-hidden">
            <form onSubmit={analyzeRepo} role="search" aria-label="Repository analysis form">
              <div className="flex flex-col sm:flex-row">
                <div className="flex-1 relative group">
                  <Github className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-gray-600 group-focus-within:text-black group-focus-within:dark:text-white transition-colors" />
                  <Input
                    type="search"
                    name="repository"
                    id="repository-input"
                    value={repoUrl}
                    onChange={(e) => setRepoUrl(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        analyzeRepo(e)
                      }
                    }}
                    placeholder="username/repo or https://github.com/username/repo"
                    className="sm:border-r-0 pl-11"
                    disabled={loading}
                    autoComplete="off"
                    aria-label="GitHub repository URL"
                    required
                  />
                </div>
                <Button
                  type="submit"
                  disabled={loading}
                  className="flex-shrink-0 rounded-none w-full sm:w-auto"
                  aria-label={loading ? 'Analyzing repository' : 'Analyze repository'}
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Analyzing
                    </>
                  ) : (
                    <>
                      <Search className="w-4 h-4" />
                      Analyze
                    </>
                  )}
                </Button>
              </div>
            </form>
          </Card>
          
          {/* Quick hint */}
          <p className="text-center text-xs text-gray-600 dark:text-gray-400 mt-3 px-4">
            Enter any public GitHub repository URL or shorthand (e.g., facebook/react)
          </p>
        </div>

        {/* Error Message */}
        {error && <div className="max-w-3xl mx-auto mb-8"><ErrorMessage error={error} /></div>}

        {/* Loading State */}
        {loading && (
          <div className="max-w-3xl mx-auto">
            <Card>
              <div className="py-16 sm:py-20 text-center px-4">
                <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-gray-400 dark:text-gray-600" />
                <p className="text-gray-700 dark:text-gray-300 text-sm">Analyzing repository patterns</p>
                <p className="text-gray-700 dark:text-gray-300 text-xs mt-2">This may take a few moments</p>
              </div>
            </Card>
          </div>
        )}

        {/* Results */}
        {results && !loading && (
          <div className="max-w-3xl mx-auto">
            {/* Cache indicator */}
            {usedCache && (
              <div className="mb-4 px-4 py-3 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 text-center">
                <p className="text-xs text-gray-600 dark:text-gray-400">
                  <span className="font-medium">Cached result</span> - Analysis completed previously
                </p>
              </div>
            )}
            <AnalysisResults results={results} />
          </div>
        )}

        {/* Footer */}
        {!results && !loading && !error && (
          <>
            <CliSection />

            <footer className="mt-20 sm:mt-24 pt-10 sm:pt-14 border-t border-gray-200 dark:border-gray-800">
              <div className="text-center px-4 text-gray-600 dark:text-gray-400">
                <p className="text-xs mb-4">
                  Powered by heuristic pattern analysis — not machine learning
                </p>
                <div className="flex items-center justify-center gap-1 text-xs">
                  <span>Developed with</span>
                  <Heart className="w-3 h-3 fill-current" />
                  <span>by</span>
                  <a 
                    href="https://davru.dev" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="hover:text-black dark:hover:text-white transition-colors underline decoration-dotted underline-offset-2"
                  >
                    davru
                  </a>
                </div>
              </div>
            </footer>
          </>
        )}
      </div>
    </div>
  )
}

export default App
