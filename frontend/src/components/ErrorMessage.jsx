function ErrorMessage({ error }) {
  const getErrorContent = () => {
    switch (error.type) {
      case 'not-found':
        return {
          icon: '🔒',
          title: 'Repository Not Found or Private',
          message: 'We couldn\'t access this repository. This could be because:',
          reasons: [
            'The repository doesn\'t exist',
            'The repository is private (we can only analyze public repos)',
            'The URL or repository name is incorrect',
            'The repository was deleted or moved'
          ],
          suggestion: 'Try analyzing a public repository instead!',
          bgColor: 'bg-orange-50',
          borderColor: 'border-orange-200',
          textColor: 'text-orange-800',
          iconBg: 'bg-orange-100'
        }
      
      case 'rate-limit':
        return {
          icon: '⏱️',
          title: 'Rate Limit Reached',
          message: 'GitHub API rate limit exceeded. You can:',
          reasons: [
            'Wait a few minutes and try again',
            'Add a GitHub Personal Access Token to backend/.env',
            'Try analyzing a different repository'
          ],
          suggestion: 'With a token, you get 5,000 requests/hour instead of 60!',
          bgColor: 'bg-yellow-50',
          borderColor: 'border-yellow-200',
          textColor: 'text-yellow-800',
          iconBg: 'bg-yellow-100'
        }
      
      case 'validation':
        return {
          icon: '⚠️',
          title: 'Invalid Input',
          message: error.message,
          reasons: [
            'Format: username/repo (e.g., facebook/react)',
            'Or full URL: https://github.com/username/repo'
          ],
          suggestion: 'Double-check the repository format and try again!',
          bgColor: 'bg-blue-50',
          borderColor: 'border-blue-200',
          textColor: 'text-blue-800',
          iconBg: 'bg-blue-100'
        }
      
      default:
        return {
          icon: '❌',
          title: 'Oops! Something Went Wrong',
          message: error.message || 'An unexpected error occurred while analyzing the repository.',
          reasons: [
            'The GitHub API might be temporarily unavailable',
            'There might be a network connectivity issue',
            'The repository might have unusual characteristics'
          ],
          suggestion: 'Try refreshing the page or analyzing a different repository.',
          bgColor: 'bg-red-50',
          borderColor: 'border-red-200',
          textColor: 'text-red-800',
          iconBg: 'bg-red-100'
        }
    }
  }

  const content = getErrorContent()

  return (
    <div className={`${content.bgColor} border ${content.borderColor} rounded-lg mb-8 overflow-hidden`}>
      <div className="p-6">
        <div className="flex items-start gap-4">
          <div className={`${content.iconBg} rounded-full p-3 flex-shrink-0`}>
            <span className="text-3xl">{content.icon}</span>
          </div>
          
          <div className="flex-1">
            <h3 className={`text-xl font-bold ${content.textColor} mb-2`}>
              {content.title}
            </h3>
            
            {typeof content.message === 'string' && (
              <p className={`${content.textColor} mb-3`}>
                {content.message}
              </p>
            )}
            
            {content.reasons && content.reasons.length > 0 && (
              <ul className={`${content.textColor} space-y-2 mb-4`}>
                {content.reasons.map((reason, index) => (
                  <li key={index} className="flex items-start gap-2">
                    <span className="mt-1">•</span>
                    <span>{reason}</span>
                  </li>
                ))}
              </ul>
            )}
            
            {content.suggestion && (
              <div className={`${content.iconBg} rounded-lg p-3 mt-4`}>
                <p className={`${content.textColor} font-medium text-sm`}>
                  💡 {content.suggestion}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
      
      {/* Example repositories suggestion */}
      {error.type === 'not-found' && (
        <div className="bg-white border-t border-orange-200 px-6 py-4">
          <p className="text-sm text-gray-600 mb-2">
            <strong>Try these popular public repos:</strong>
          </p>
          <div className="flex flex-wrap gap-2">
            {['facebook/react', 'microsoft/vscode', 'vercel/next.js', 'nodejs/node'].map((repo) => (
              <code key={repo} className="px-3 py-1 bg-gray-100 text-gray-700 rounded text-sm">
                {repo}
              </code>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export default ErrorMessage
