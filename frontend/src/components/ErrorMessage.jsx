import { AlertCircle, Lock, Clock, Info } from 'lucide-react'

function ErrorMessage({ error }) {
  const getErrorContent = () => {
    switch (error.type) {
      case 'not-found':
        return {
          icon: Lock,
          title: 'Repository not accessible',
          message: 'This repository cannot be analyzed. Possible reasons:',
          reasons: [
            'Repository is private',
            'Repository does not exist',
            'Invalid repository URL',
            'Repository was deleted'
          ],
          suggestion: 'Only public repositories can be analyzed.'
        }
      
      case 'rate-limit':
        return {
          icon: Clock,
          title: 'Rate limit exceeded',
          message: error.message,
          reasons: [
            'You can analyze 3 repositories per minute',
            'Wait 60 seconds before analyzing another repository',
            'This helps prevent abuse and ensures fair usage'
          ],
          suggestion: 'Try again in a minute. Your previous analysis results are cached.'
        }
      
      case 'validation':
        return {
          icon: Info,
          title: 'Invalid input',
          message: error.message,
          reasons: [
            'Format: username/repo',
            'Or: https://github.com/username/repo'
          ]
        }
      
      default:
        return {
          icon: AlertCircle,
          title: 'Analysis failed',
          message: error.message || 'An error occurred during analysis.',
          reasons: [
            'GitHub API may be temporarily unavailable',
            'Network connectivity issue',
            'Try again in a few moments'
          ]
        }
    }
  }

  const content = getErrorContent()
  const Icon = content.icon

  return (
    <div className="border border-gray-300 dark:border-gray-700">
      <div className="p-6">
        <div className="flex items-start gap-4">
          <Icon className="w-5 h-5 text-black dark:text-white flex-shrink-0 mt-0.5" />
          
          <div className="flex-1">
            <h3 className="text-base font-medium text-black dark:text-white mb-2">
              {content.title}
            </h3>
            
            {content.message && (
              <p className="text-sm text-gray-700 dark:text-gray-300 mb-3">
                {content.message}
              </p>
            )}
            
            {content.reasons && content.reasons.length > 0 && (
              <ul className="text-sm text-gray-700 dark:text-gray-300 space-y-1.5 mb-4">
                {content.reasons.map((reason, index) => (
                  <li key={index} className="flex items-start gap-2">
                    <span className="text-gray-400 dark:text-gray-600">—</span>
                    <span>{reason}</span>
                  </li>
                ))}
              </ul>
            )}
            
            {content.suggestion && (
              <p className="text-xs text-gray-700 dark:text-gray-300 mt-4 pt-4 border-t border-gray-200 dark:border-gray-800">
                {content.suggestion}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default ErrorMessage
