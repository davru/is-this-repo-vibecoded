import { AlertCircle, AlertTriangle, Info, Activity, Code, Database } from 'lucide-react'
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from './ui/card'
import { Badge } from './ui/badge'
import { Tabs, TabsList, TabsTrigger, TabsContent } from './ui/tabs'
import { Separator } from './ui/separator'

function AnalysisResults({ results }) {
  const { risk_level, confidence_score, summary, findings, breakdown } = results

  const getRiskDisplay = () => {
    switch (risk_level) {
      case 'high':
        return {
          label: 'High Risk',
          description: 'Strong indicators of AI generation',
          icon: AlertTriangle,
          badge: 'critical'
        }
      case 'medium':
        return {
          label: 'Medium Risk',
          description: 'Some indicators of AI generation',
          icon: AlertCircle,
          badge: 'warning'
        }
      default:
        return {
          label: 'Low Risk',
          description: 'Minimal indicators of AI generation',
          icon: Info,
          badge: 'info'
        }
    }
  }

  const getSeverityIcon = (severity) => {
    switch (severity) {
      case 'critical':
        return '●'
      case 'warning':
        return '◐'
      default:
        return '○'
    }
  }

  const riskDisplay = getRiskDisplay()
  const RiskIcon = riskDisplay.icon

  // Group findings by category
  const commitFindings = findings.filter(f => f.category === 'commits')
  const codeFindings = findings.filter(f => f.category === 'code')
  const metadataFindings = findings.filter(f => f.category === 'metadata')

  // Group findings by severity
  const criticalFindings = findings.filter(f => f.severity === 'critical')
  const warningFindings = findings.filter(f => f.severity === 'warning')
  const infoFindings = findings.filter(f => f.severity === 'info')

  const renderFindingsList = (findingsList) => {
    if (findingsList.length === 0) {
      return (
        <p className="text-sm text-gray-400 dark:text-gray-600 italic">No findings in this category</p>
      )
    }

    return (
      <div className="space-y-3 sm:space-y-4">
        {findingsList.map((finding, index) => (
          <div key={index} className="pb-3 sm:pb-4 border-b border-gray-100 dark:border-gray-800 last:border-0">
            <div className="flex items-start gap-2 sm:gap-3 mb-2">
              <span className="text-gray-400 dark:text-gray-600 text-sm mt-0.5 hidden sm:inline">{getSeverityIcon(finding.severity)}</span>
              <div className="flex-1 min-w-0">
                <div className="flex flex-col sm:flex-row items-start justify-between gap-2 sm:gap-4 mb-1">
                  <h4 className="text-sm font-medium text-black dark:text-white leading-tight">{finding.message}</h4>
                  <Badge variant={finding.severity === 'critical' ? 'critical' : finding.severity === 'warning' ? 'warning' : 'info'} className="flex-shrink-0 self-start">
                    {finding.severity}
                  </Badge>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                  {finding.explanation}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Main Risk Assessment Card */}
      <Card>
        <CardHeader className="p-4 sm:p-6">
          <div className="flex flex-col sm:flex-row items-start gap-3 sm:gap-4">
            <RiskIcon className="w-6 h-6 sm:w-8 sm:h-8 text-black dark:text-white flex-shrink-0" />
            <div className="flex-1 w-full">
              <div className="flex flex-col sm:flex-row items-start justify-between gap-3 mb-4 sm:mb-3">
                <div className="flex-1">
                  <CardTitle className="text-xl sm:text-2xl mb-1 sm:mb-2">{riskDisplay.label}</CardTitle>
                  <CardDescription className="text-sm sm:text-base">{summary}</CardDescription>
                </div>
                <Badge variant={riskDisplay.badge} className="text-sm sm:text-base px-3 py-1 sm:px-4 sm:py-1 self-start">
                  {confidence_score}%
                </Badge>
              </div>
              
              {/* Progress Bar */}
              <div className="w-full bg-gray-100 dark:bg-gray-800 h-2 mt-4 sm:mt-6">
                <div
                  className="bg-black dark:bg-white h-2 transition-all duration-700 ease-out"
                  style={{ width: `${confidence_score}%` }}
                />
              </div>
            </div>
          </div>
        </CardHeader>

        <Separator />

        {/* Score Breakdown */}
        <CardContent className="p-4 sm:p-6">
          <h3 className="text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-4 sm:mb-6">
            Analysis Breakdown
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-8">
            <div className="space-y-2">
              <div className="flex items-center gap-2 mb-2 sm:mb-3">
                <Activity className="w-4 h-4 text-gray-400 dark:text-gray-600" />
                <span className="text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400">Commits</span>
              </div>
              <div className="text-3xl font-light text-black dark:text-white">
                {breakdown.commit_score}
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                Analyzes commit messages, sizes, timing, and patterns
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2 mb-2 sm:mb-3">
                <Code className="w-4 h-4 text-gray-400 dark:text-gray-600" />
                <span className="text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400">Code</span>
              </div>
              <div className="text-3xl font-light text-black dark:text-white">
                {breakdown.code_score}
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                Checks file structure, naming, and documentation patterns
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2 mb-2 sm:mb-3">
                <Database className="w-4 h-4 text-gray-400 dark:text-gray-600" />
                <span className="text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400">Metadata</span>
              </div>
              <div className="text-3xl font-light text-black dark:text-white">
                {breakdown.metadata_score}
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                Examines repo age, activity, and community engagement
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Findings with Tabs */}
      {findings.length > 0 && (
        <Card>
          <CardHeader className="p-4 sm:p-6">
            <CardTitle className="text-lg sm:text-xl">
              Detailed Findings
              <span className="text-gray-400 dark:text-gray-600 font-normal ml-2">({findings.length})</span>
            </CardTitle>
            <CardDescription className="text-xs sm:text-sm">
              Review findings organized by severity or analysis category
            </CardDescription>
          </CardHeader>

          <CardContent className="p-4 sm:p-6">
            <Tabs defaultValue="severity">
              {({ activeTab, setActiveTab }) => (
                <>
                  <div className="overflow-x-auto -mx-4 sm:mx-0 mb-4 sm:mb-6">
                    <div className="px-4 sm:px-0">
                      <TabsList activeTab={activeTab} setActiveTab={setActiveTab} className="inline-flex w-auto">
                        <TabsTrigger value="severity" activeTab={activeTab} setActiveTab={setActiveTab} className="text-xs sm:text-sm whitespace-nowrap px-3 sm:px-4">
                          By Severity
                        </TabsTrigger>
                        <TabsTrigger value="commits" activeTab={activeTab} setActiveTab={setActiveTab} className="text-xs sm:text-sm whitespace-nowrap px-3 sm:px-4">
                          Commits ({commitFindings.length})
                        </TabsTrigger>
                        <TabsTrigger value="code" activeTab={activeTab} setActiveTab={setActiveTab} className="text-xs sm:text-sm whitespace-nowrap px-3 sm:px-4">
                          Code ({codeFindings.length})
                        </TabsTrigger>
                        <TabsTrigger value="metadata" activeTab={activeTab} setActiveTab={setActiveTab} className="text-xs sm:text-sm whitespace-nowrap px-3 sm:px-4">
                          Metadata ({metadataFindings.length})
                        </TabsTrigger>
                      </TabsList>
                    </div>
                  </div>

                  {/* By Severity Tab */}
                  <TabsContent value="severity" activeTab={activeTab}>
                    <div className="space-y-6 sm:space-y-8">
                      {criticalFindings.length > 0 && (
                        <div>
                          <h4 className="text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-3 sm:mb-4 flex items-center gap-2">
                            <span className="text-base">●</span> Critical Issues ({criticalFindings.length})
                          </h4>
                          {renderFindingsList(criticalFindings)}
                        </div>
                      )}

                      {warningFindings.length > 0 && (
                        <div>
                          <h4 className="text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-3 sm:mb-4 flex items-center gap-2">
                            <span className="text-base">◐</span> Warnings ({warningFindings.length})
                          </h4>
                          {renderFindingsList(warningFindings)}
                        </div>
                      )}

                      {infoFindings.length > 0 && (
                        <div>
                          <h4 className="text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-3 sm:mb-4 flex items-center gap-2">
                            <span className="text-base">○</span> Informational ({infoFindings.length})
                          </h4>
                          {renderFindingsList(infoFindings)}
                        </div>
                      )}
                    </div>
                  </TabsContent>

                  {/* Commits Tab */}
                  <TabsContent value="commits" activeTab={activeTab}>
                    {renderFindingsList(commitFindings)}
                  </TabsContent>

                  {/* Code Tab */}
                  <TabsContent value="code" activeTab={activeTab}>
                    {renderFindingsList(codeFindings)}
                  </TabsContent>

                  {/* Metadata Tab */}
                  <TabsContent value="metadata" activeTab={activeTab}>
                    {renderFindingsList(metadataFindings)}
                  </TabsContent>
                </>
              )}
            </Tabs>
          </CardContent>
        </Card>
      )}

      {/* Info Footer */}
      <Card>
        <CardFooter className="p-4 sm:p-6 flex-col items-start gap-3 sm:gap-4">
          <div className="flex items-start gap-3">
            <Info className="w-4 h-4 text-gray-400 dark:text-gray-600 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed mb-3">
                Analysis based on heuristics and patterns commonly found in AI-generated code. 
                Results are not definitive but provide indicators for further investigation.
              </p>
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-6 text-xs text-gray-500 dark:text-gray-400">
                <span>High Risk: 70%+</span>
                <span className="hidden sm:inline">•</span>
                <span>Medium Risk: 45-69%</span>
                <span className="hidden sm:inline">•</span>
                <span>Low Risk: &lt;45%</span>
              </div>
            </div>
          </div>
        </CardFooter>
      </Card>
    </div>
  )
}

export default AnalysisResults
