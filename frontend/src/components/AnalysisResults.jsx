function AnalysisResults({ results }) {
  const { is_vibe_coded, confidence, breakdown, signals } = results

  return (
    <div className="bg-white rounded-lg shadow-lg p-8">
      {/* Main Result */}
      <div className="text-center mb-8">
        <div className={`inline-block px-6 py-3 rounded-full text-2xl font-bold mb-4 ${
          is_vibe_coded 
            ? 'bg-yellow-100 text-yellow-800' 
            : 'bg-green-100 text-green-800'
        }`}>
          {is_vibe_coded ? '⚠️ Possibly Vibe Coded' : '✅ Probably Not Vibe Coded'}
        </div>
        
        <div className="mb-4">
          <p className="text-gray-600 mb-2">Confidence Score</p>
          <div className="relative pt-1">
            <div className="flex mb-2 items-center justify-between">
              <div>
                <span className={`text-4xl font-bold ${
                  confidence >= 70 ? 'text-red-600' :
                  confidence >= 50 ? 'text-yellow-600' :
                  confidence >= 30 ? 'text-blue-600' :
                  'text-green-600'
                }`}>
                  {confidence}%
                </span>
              </div>
            </div>
            <div className="overflow-hidden h-4 mb-4 text-xs flex rounded-full bg-gray-200">
              <div
                style={{ width: `${confidence}%` }}
                className={`shadow-none flex flex-col text-center whitespace-nowrap text-white justify-center transition-all duration-500 ${
                  confidence >= 70 ? 'bg-red-500' :
                  confidence >= 50 ? 'bg-yellow-500' :
                  confidence >= 30 ? 'bg-blue-500' :
                  'bg-green-500'
                }`}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Breakdown */}
      <div className="mb-8">
        <h3 className="text-xl font-semibold text-gray-800 mb-4">Score Breakdown</h3>
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-purple-50 p-4 rounded-lg">
            <p className="text-sm text-gray-600 mb-1">Commit Patterns</p>
            <p className="text-2xl font-bold text-purple-600">
              {breakdown.commit_score}
            </p>
          </div>
          <div className="bg-blue-50 p-4 rounded-lg">
            <p className="text-sm text-gray-600 mb-1">Code Quality</p>
            <p className="text-2xl font-bold text-blue-600">
              {breakdown.code_score}
            </p>
          </div>
          <div className="bg-pink-50 p-4 rounded-lg">
            <p className="text-sm text-gray-600 mb-1">Metadata</p>
            <p className="text-2xl font-bold text-pink-600">
              {breakdown.metadata_score}
            </p>
          </div>
        </div>
      </div>

      {/* Signals */}
      {signals.length > 0 && (
        <div>
          <h3 className="text-xl font-semibold text-gray-800 mb-4">
            Detected Signals ({signals.length})
          </h3>
          <ul className="space-y-2">
            {signals.map((signal, index) => (
              <li key={index} className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                <span className="text-purple-500 mt-0.5">•</span>
                <span className="text-gray-700">{signal}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Info Box */}
      <div className="mt-8 p-4 bg-blue-50 border border-blue-200 rounded-lg">
        <p className="text-sm text-blue-800">
          <strong>Note:</strong> This analysis uses heuristics and patterns to detect AI-generated code. 
          Results are not definitive and should be interpreted with context. High scores indicate 
          characteristics commonly found in AI-generated repositories.
        </p>
      </div>
    </div>
  )
}

export default AnalysisResults
