import { AlertCircle, AlertTriangle, Info } from 'lucide-react'

function AnalysisResults({ results }) {
  const { risk_level, confidence_score, summary, findings, breakdown } = results

  const getRiskDisplay = () => {
    switch (risk_level) {
      case 'high':
        return {
          label: 'High Risk',
          description: 'Strong indicators of AI generation',
          icon: AlertTriangle
        }
      case 'medium':
        return {
          label: 'Medium Risk',
          description: 'Some indicators of AI generation',
          icon: AlertCircle
        }
      default:
        return {
          label: 'Low Risk',
          description: 'Minimal indicators of AI generation',
          icon: Info
        }
    }
  }

  const getSeverityDisplay = (severity) => {
    switch (severity) {
      case 'critical':
        return { label: 'Critical', symbol: '●' }
      case 'warning':
        return { label: 'Warning', symbol: '◐' }
      default:
        return { label: 'Info', symbol: '○' }
    }
  }

  const riskDisplay = getRiskDisplay()
  const RiskIcon = riskDisplay.icon

  // Group findings by severity
  const criticalFindings = findings.filter(f => f.severity === 'critical')
  const warningFindings = findings.filter(f => f.severity === 'warning')
  const infoFindings = findings.filter(f => f.severity === 'info')

  return (
    <div className="border border-gray-200">
      {/* Main Result */}
      <div className="border-b border-gray-200 p-6">
        <div className="flex items-start justify-between mb-6">
          <div className="flex items-start gap-3">
            <RiskIcon className="w-6 h-6 text-black flex-shrink-0 mt-1" />
            <div>
              <h2 className="text-2xl font-light text-black mb-1">
                {riskDisplay.label}
              </h2>
              <p className="text-sm text-gray-500 mb-2">
                {summary}
              </p>
              <p className="text-xs text-gray-400">
                Confidence: {confidence_score}%
              </p>
            </div>
          </div>
        </div>

        {/* Progress bar */}
        <div className="w-full bg-gray-100 h-1">
          <div
            className="bg-black h-1 transition-all duration-500"
            style={{ width: `${confidence_score}%` }}
          />
        </div>
      </div>

      {/* Score Breakdown */}
      <div className="border-b border-gray-200 p-6">
        <h3 className="text-xs uppercase tracking-wider text-gray-500 mb-4">
          Score Breakdown
        </h3>
        <div className="grid grid-cols-3 gap-6">
          <div>
            <div className="text-2xl font-light text-black mb-1">
              {breakdown.commit_score}
            </div>
            <div className="text-xs text-gray-500">Commit Patterns</div>
            <div className="text-xs text-gray-400 mt-1">
              Analyzes commit messages, sizes, and timing
            </div>
          </div>
          <div>
            <div className="text-2xl font-light text-black mb-1">
              {breakdown.code_score}
            </div>
            <div className="text-xs text-gray-500">Code Quality</div>
            <div className="text-xs text-gray-400 mt-1">
              Checks file structure and patterns
            </div>
          </div>
          <div>
            <div className="text-2xl font-light text-black mb-1">
              {breakdown.metadata_score}
            </div>
            <div className="text-xs text-gray-500">Repository Metadata</div>
            <div className="text-xs text-gray-400 mt-1">
              Examines repo age, activity, and engagement
            </div>
          </div>
        </div>
      </div>

      {/* Findings grouped by severity */}
      {(criticalFindings.length > 0 || warningFindings.length > 0 || infoFindings.length > 0) && (
        <div className="p-6">
          <h3 className="text-xs uppercase tracking-wider text-gray-500 mb-4">
            Findings ({findings.length})
          </h3>

          {/* Critical Findings */}
          {criticalFindings.length > 0 && (
            <div className="mb-6">
              <div className="text-xs uppercase tracking-wider text-gray-400 mb-3">
                ● Critical
              </div>
              <div className="space-y-3 pl-4 border-l-2 border-black">
                {criticalFindings.map((finding, index) => (
                  <div key={index} className="pb-3 border-b border-gray-100 last:border-0">
                    <div className="text-sm text-black mb-1">
                      {finding.message}
                    </div>
                    <div className="text-xs text-gray-500">
                      {finding.explanation}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Warning Findings */}
          {warningFindings.length > 0 && (
            <div className="mb-6">
              <div className="text-xs uppercase tracking-wider text-gray-400 mb-3">
                ◐ Warning
              </div>
              <div className="space-y-3 pl-4 border-l border-gray-300">
                {warningFindings.map((finding, index) => (
                  <div key={index} className="pb-3 border-b border-gray-100 last:border-0">
                    <div className="text-sm text-black mb-1">
                      {finding.message}
                    </div>
                    <div className="text-xs text-gray-500">
                      {finding.explanation}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Info Findings */}
          {infoFindings.length > 0 && (
            <div>
              <div className="text-xs uppercase tracking-wider text-gray-400 mb-3">
                ○ Info
              </div>
              <div className="space-y-3 pl-4 border-l border-gray-200">
                {infoFindings.map((finding, index) => (
                  <div key={index} className="pb-3 border-b border-gray-100 last:border-0">
                    <div className="text-sm text-black mb-1">
                      {finding.message}
                    </div>
                    <div className="text-xs text-gray-500">
                      {finding.explanation}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Footer Note */}
      <div className="border-t border-gray-200 p-6 bg-gray-50">
        <div className="flex items-start gap-3">
          <Info className="w-4 h-4 text-gray-400 flex-shrink-0 mt-0.5" />
          <p className="text-xs text-gray-600 leading-relaxed">
            Analysis based on heuristics and patterns commonly found in AI-generated code. 
            Risk levels: High (70%+), Medium (40-69%), Low ({'<'}40%).
          </p>
        </div>
      </div>
    </div>
  )
}

export default AnalysisResults
