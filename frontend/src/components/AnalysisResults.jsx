import { CheckCircle, AlertTriangle, Info } from 'lucide-react'

function AnalysisResults({ results }) {
  const { is_vibe_coded, confidence, breakdown, signals } = results

  return (
    <div className="border border-gray-200">
      {/* Main Result */}
      <div className="border-b border-gray-200 p-6">
        <div className="flex items-start justify-between mb-6">
          <div className="flex items-start gap-3">
            {is_vibe_coded ? (
              <AlertTriangle className="w-6 h-6 text-black flex-shrink-0 mt-1" />
            ) : (
              <CheckCircle className="w-6 h-6 text-black flex-shrink-0 mt-1" />
            )}
            <div>
              <h2 className="text-2xl font-light text-black mb-1">
                {is_vibe_coded ? 'Likely AI-generated' : 'Likely human-written'}
              </h2>
              <p className="text-sm text-gray-500">
                Confidence: {confidence}%
              </p>
            </div>
          </div>
        </div>

        {/* Progress bar */}
        <div className="w-full bg-gray-100 h-1">
          <div
            className="bg-black h-1 transition-all duration-500"
            style={{ width: `${confidence}%` }}
          />
        </div>
      </div>

      {/* Breakdown */}
      <div className="border-b border-gray-200 p-6">
        <h3 className="text-xs uppercase tracking-wider text-gray-500 mb-4">
          Score Breakdown
        </h3>
        <div className="grid grid-cols-3 gap-6">
          <div>
            <div className="text-2xl font-light text-black mb-1">
              {breakdown.commit_score}
            </div>
            <div className="text-xs text-gray-500">Commits</div>
          </div>
          <div>
            <div className="text-2xl font-light text-black mb-1">
              {breakdown.code_score}
            </div>
            <div className="text-xs text-gray-500">Code Quality</div>
          </div>
          <div>
            <div className="text-2xl font-light text-black mb-1">
              {breakdown.metadata_score}
            </div>
            <div className="text-xs text-gray-500">Metadata</div>
          </div>
        </div>
      </div>

      {/* Signals */}
      {signals.length > 0 && (
        <div className="p-6">
          <h3 className="text-xs uppercase tracking-wider text-gray-500 mb-4">
            Detected Signals ({signals.length})
          </h3>
          <div className="space-y-3">
            {signals.map((signal, index) => (
              <div key={index} className="flex items-start gap-3 text-sm">
                <span className="text-gray-400 flex-shrink-0">—</span>
                <span className="text-gray-700">{signal}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Footer Note */}
      <div className="border-t border-gray-200 p-6 bg-gray-50">
        <div className="flex items-start gap-3">
          <Info className="w-4 h-4 text-gray-400 flex-shrink-0 mt-0.5" />
          <p className="text-xs text-gray-600 leading-relaxed">
            This analysis uses heuristics to detect AI-generated code patterns. 
            Results should be interpreted with context and are not definitive.
          </p>
        </div>
      </div>
    </div>
  )
}

export default AnalysisResults
