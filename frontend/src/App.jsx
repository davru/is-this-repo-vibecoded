import { useState } from 'react'
import { Search, Loader2 } from 'lucide-react'
import AnalysisResults from './components/AnalysisResults'
import ErrorMessage from './components/ErrorMessage'

const API_URL = 'http://localhost:8000'

function App() {
  const [repoUrl, setRepoUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState(null)
  const [error, setError] = useState(null)

  const analyzeRepo = async (e) => {
    e.preventDefault()
    
    if (!repoUrl.trim()) {
      setError({ 
        type: 'validation',
        message: 'Please enter a repository URL' 
      })
      return
    }

    setLoading(true)
    setError(null)
    setResults(null)

    try {
      const response = await fetch(`${API_URL}/analyze`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ repo_url: repoUrl }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        const errorMessage = errorData.detail || 'Analysis failed'
        
        // Determine error type based on status code and message
        let errorType = 'error'
        
        if (response.status === 404 || errorMessage.includes('404') || errorMessage.includes('not found')) {
          errorType = 'not-found'
        } else if (errorMessage.includes('rate limit')) {
          errorType = 'rate-limit'
        } else if (response.status === 400) {
          errorType = 'validation'
        }
        
        throw { type: errorType, message: errorMessage }
      }

      const data = await response.json()
      setResults(data)
    } catch (err) {
      if (err.type) {
        setError(err)
      } else {
        setError({ 
          type: 'error', 
          message: err.message || 'An unexpected error occurred' 
        })
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-4xl mx-auto px-6 py-16">
        {/* Header */}
        <header className="mb-16">
          <h1 className="text-4xl font-light text-black mb-3 tracking-tight">
            Is this repo vibe coded?
          </h1>
          <p className="text-gray-500 text-sm">
            Analyze GitHub repositories to detect AI-generated code patterns
          </p>
        </header>

        {/* Input Form */}
        <form onSubmit={analyzeRepo} className="mb-12">
          <div className="border border-gray-200 rounded-none">
            <div className="flex">
              <input
                id="repo-url"
                type="text"
                value={repoUrl}
                onChange={(e) => setRepoUrl(e.target.value)}
                placeholder="username/repo or https://github.com/username/repo"
                className="flex-1 px-4 py-3 border-0 focus:outline-none focus:ring-1 focus:ring-black text-sm"
                disabled={loading}
              />
              <button
                type="submit"
                disabled={loading}
                className="px-6 py-3 bg-black text-white text-sm font-medium hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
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
              </button>
            </div>
          </div>
        </form>

        {/* Error Message */}
        {error && <ErrorMessage error={error} />}

        {/* Loading State */}
        {loading && (
          <div className="border border-gray-200 py-16 text-center">
            <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-gray-400" />
            <p className="text-gray-500 text-sm">Analyzing repository</p>
          </div>
        )}

        {/* Results */}
        {results && !loading && <AnalysisResults results={results} />}
      </div>
    </div>
  )
}

export default App
