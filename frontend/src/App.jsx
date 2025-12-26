import { useState } from 'react'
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
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-blue-50 to-pink-50">
      <div className="container mx-auto px-4 py-16">
        <div className="max-w-3xl mx-auto">
          {/* Header */}
          <div className="text-center mb-12">
            <h1 className="text-5xl font-bold text-gray-800 mb-4">
              Is this repo vibe coded?
            </h1>
            <p className="text-gray-600 text-lg">
              Analyze GitHub repositories to detect AI-generated code patterns
            </p>
          </div>

          {/* Input Form */}
          <form onSubmit={analyzeRepo} className="mb-8">
            <div className="bg-white rounded-lg shadow-lg p-6">
              <label htmlFor="repo-url" className="block text-sm font-medium text-gray-700 mb-2">
                GitHub Repository URL
              </label>
              <div className="flex gap-3">
                <input
                  id="repo-url"
                  type="text"
                  value={repoUrl}
                  onChange={(e) => setRepoUrl(e.target.value)}
                  placeholder="e.g., facebook/react or https://github.com/facebook/react"
                  className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition"
                  disabled={loading}
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="px-8 py-3 bg-purple-600 text-white font-semibold rounded-lg hover:bg-purple-700 focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition"
                >
                  {loading ? 'Analyzing...' : 'Analyze'}
                </button>
              </div>
            </div>
          </form>

          {/* Error Message */}
          {error && <ErrorMessage error={error} />}

          {/* Loading State */}
          {loading && (
            <div className="bg-white rounded-lg shadow-lg p-12 text-center">
              <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mb-4"></div>
              <p className="text-gray-600">Analyzing repository...</p>
            </div>
          )}

          {/* Results */}
          {results && !loading && <AnalysisResults results={results} />}
        </div>
      </div>
    </div>
  )
}

export default App
