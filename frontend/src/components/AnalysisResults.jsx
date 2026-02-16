import { Activity, AlertCircle, AlertTriangle, Code, Database, Info } from 'lucide-react'
import { Badge } from './ui/badge'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from './ui/card'
import { Separator } from './ui/separator'
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs'

function AnalysisResults({ results }) {
  const { risk_level, confidence_score, summary, findings, breakdown, confidence_drivers } = results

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
        <p className="text-sm text-gray-700 dark:text-gray-300 italic">No findings in this category</p>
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
                <p className="text-xs text-gray-700 dark:text-gray-300 leading-relaxed">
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
          <h3 className="text-xs uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1">
            Analysis Breakdown
          </h3>
          <p className="text-xs text-gray-500 dark:text-gray-500 mb-4 sm:mb-6">
            Each category is scored 0–100. Higher means more AI-like patterns detected.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-8">
            {[
              { icon: Activity, label: 'Commits', score: breakdown.commit_score, desc: 'Commit messages, sizes, timing, and patterns' },
              { icon: Code, label: 'Code', score: breakdown.code_score, desc: 'File structure, naming, and documentation patterns' },
              { icon: Database, label: 'Metadata', score: breakdown.metadata_score, desc: 'Repo age, activity, and community engagement' },
            ].map(({ icon: Icon, label, score, desc }) => {
              const level = score >= 75 ? 'High' : score >= 50 ? 'Moderate' : score >= 25 ? 'Low' : 'Minimal'
              return (
                <div key={label} className="space-y-2">
                  <div className="flex items-center gap-2 mb-2 sm:mb-3">
                    <Icon className="w-4 h-4 text-gray-400 dark:text-gray-600" />
                    <span className="text-xs uppercase tracking-wider text-gray-700 dark:text-gray-300">{label}</span>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-light text-black dark:text-white">{score}</span>
                    <span className="text-xs text-gray-500 dark:text-gray-500">/ 100</span>
                  </div>
                  <div className="w-full bg-gray-100 dark:bg-gray-800 h-1.5">
                    <div
                      className="bg-black dark:bg-white h-1.5 transition-all duration-500 ease-out"
                      style={{ width: `${score}%` }}
                    />
                  </div>
                  <p className="text-xs font-medium text-gray-700 dark:text-gray-300">{level} AI indicators</p>
                  <p className="text-xs text-gray-500 dark:text-gray-500 leading-relaxed">{desc}</p>
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* Findings with Tabs */}
      {findings.length > 0 && (
        <Card>
          <CardHeader className="p-4 sm:p-6">
            <CardTitle className="text-lg sm:text-xl">
              Detailed Findings
              <span className="text-gray-700 dark:text-gray-300 font-normal ml-2">({findings.length})</span>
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
                          <h4 className="text-xs uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-3 sm:mb-4 flex items-center gap-2">
                            <span className="text-base">●</span> Critical Issues ({criticalFindings.length})
                          </h4>
                          {renderFindingsList(criticalFindings)}
                        </div>
                      )}

                      {warningFindings.length > 0 && (
                        <div>
                          <h4 className="text-xs uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-3 sm:mb-4 flex items-center gap-2">
                            <span className="text-base">◐</span> Warnings ({warningFindings.length})
                          </h4>
                          {renderFindingsList(warningFindings)}
                        </div>
                      )}

                      {infoFindings.length > 0 && (
                        <div>
                          <h4 className="text-xs uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-3 sm:mb-4 flex items-center gap-2">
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

      {/* Confidence Drivers */}
      {confidence_drivers && confidence_drivers.length > 0 && (
        <Card>
          <CardHeader className="p-4 sm:p-6">
            <CardTitle className="text-lg sm:text-xl">
              Confidence Drivers
              <span className="text-gray-700 dark:text-gray-300 font-normal ml-2">(Top {confidence_drivers.length})</span>
            </CardTitle>
            <CardDescription className="text-xs sm:text-sm">
              Signals with the strongest impact on the score
            </CardDescription>
          </CardHeader>

          <CardContent className="p-4 sm:p-6">
            <div className="space-y-3 sm:space-y-4">
              {confidence_drivers.map((driver, index) => (
                <div key={index} className="pb-3 sm:pb-4 border-b border-gray-100 dark:border-gray-800 last:border-0">
                  <div className="flex flex-col sm:flex-row items-start justify-between gap-2 sm:gap-4 mb-1">
                    <h4 className="text-sm font-medium text-black dark:text-white leading-tight">{driver.message}</h4>
                    <Badge variant="info" className="flex-shrink-0 self-start">
                      +{driver.score_impact}
                    </Badge>
                  </div>
                  <p className="text-xs text-gray-700 dark:text-gray-300 leading-relaxed">
                    Category: {driver.category}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Info Footer */}
      <Card>
        <CardFooter className="p-4 sm:p-6 flex-col items-start gap-3 sm:gap-4">
          <div className="flex items-start gap-3">
            <Info className="w-4 h-4 text-gray-400 dark:text-gray-600 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-xs text-gray-700 dark:text-gray-300 leading-relaxed mb-3">
                Analysis based on heuristics and patterns commonly found in AI-generated code. 
                Results are not definitive but provide indicators for further investigation.
              </p>
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-6 text-xs text-gray-700 dark:text-gray-300">
                <span>High Risk: 75%+</span>
                <span className="hidden sm:inline">•</span>
                <span>Medium Risk: 50-74%</span>
                <span className="hidden sm:inline">•</span>
                <span>Low Risk: &lt;50%</span>
              </div>
            </div>
          </div>
        </CardFooter>
      </Card>
    </div>
  )
}

export default AnalysisResults
