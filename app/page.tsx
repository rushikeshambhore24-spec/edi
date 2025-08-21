"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { CloudUpload, AlertCircle, CheckCircle, AlertTriangle, Brain, FileText, User, Wifi, WifiOff, Server, Clock, Image as ImageIcon, Zap, Activity } from "lucide-react"
import { cn } from "@/lib/utils"

interface PatientData {
  name: string
  age: string
  symptoms: string
}

interface AnalysisResult {
  analysis: {
    risk_level: string
    risk_score: number
    urgency: string
    recommendations: string[]
    color_code: string
    confidence: number
    detected_conditions: Array<{
      condition: string
      probability: number
    }>
  }
  medical_predictions: {
    detected_conditions: Array<{
      condition: string
      probability: number
    }>
    all_conditions: Array<{
      condition: string
      probability: number
    }>
  }
  image_info: {
    original_dimensions: string
    processed_dimensions: string
    file_size_mb: number
  }
  processing_info: {
    total_time_ms: number
    prediction_time_ms: number
    model_load_time_s: number | null
    model_type: string
  }
  timestamp: number
}

interface BackendStatus {
  connected: boolean
  modelLoaded: boolean
  lastChecked: Date | null
}

export default function LungCancerAnalyzer() {
  const [patientData, setPatientData] = useState<PatientData>({
    name: "",
    age: "",
    symptoms: "",
  })
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [result, setResult] = useState<AnalysisResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isDragOver, setIsDragOver] = useState(false)
  const [backendStatus, setBackendStatus] = useState<BackendStatus>({
    connected: false,
    modelLoaded: false,
    lastChecked: null
  })

  // Check backend status on component mount and periodically
  useEffect(() => {
    checkBackendStatus()
    const interval = setInterval(checkBackendStatus, 30000) // Check every 30 seconds
    return () => clearInterval(interval)
  }, [])

  const checkBackendStatus = async () => {
    try {
      const response = await fetch('http://127.0.0.1:8000/', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      })
      
      if (response.ok) {
        const data = await response.json()
        setBackendStatus({
          connected: true,
          modelLoaded: data.model_loaded,
          lastChecked: new Date()
        })
      } else {
        setBackendStatus({
          connected: false,
          modelLoaded: false,
          lastChecked: new Date()
        })
      }
    } catch (error) {
      setBackendStatus({
        connected: false,
        modelLoaded: false,
        lastChecked: new Date()
      })
    }
  }

  const handleInputChange = (field: keyof PatientData, value: string) => {
    setPatientData((prev) => ({ ...prev, [field]: value }))
  }

  const handleFileSelect = (file: File) => {
    if ((file && file.type.startsWith("image/")) || file.name.endsWith(".dcm")) {
      setSelectedFile(file)
      setError(null)
    } else {
      setError("Please select a valid image or DICOM file")
    }
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(true)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)
    const files = e.dataTransfer.files
    if (files.length > 0) {
      handleFileSelect(files[0])
    }
  }

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files && files.length > 0) {
      handleFileSelect(files[0])
    }
  }

  const handleAnalyze = async () => {
    if (!selectedFile || !patientData.name || !patientData.age) {
      setError("Please fill in all required fields and upload an image")
      return
    }

    if (!backendStatus.connected) {
      setError("Backend server is not connected. Please check if the server is running.")
      return
    }

    setIsAnalyzing(true)
    setError(null)
    setResult(null)

    try {
      const formData = new FormData()
      formData.append('file', selectedFile)

      const response = await fetch('http://127.0.0.1:8000/predict/', {
        method: 'POST',
        body: formData,
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.detail || 'Analysis failed')
      }

      const apiResult = await response.json()
      setResult(apiResult)
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Analysis failed. Please try again or use a different image."
      setError(errorMessage)
    } finally {
      setIsAnalyzing(false)
    }
  }

  const getRiskBadge = (riskLevel: string, colorCode: string) => {
    const baseClasses = "px-4 py-2 rounded-full font-semibold text-sm flex items-center gap-2"
    
    switch (colorCode) {
      case "red":
        return (
          <Badge className={cn(baseClasses, "bg-red-600 hover:bg-red-700 text-white")}>
            <AlertCircle className="w-4 h-4" />
            {riskLevel}
          </Badge>
        )
      case "orange":
        return (
          <Badge className={cn(baseClasses, "bg-orange-600 hover:bg-orange-700 text-white")}>
            <AlertTriangle className="w-4 h-4" />
            {riskLevel}
          </Badge>
        )
      case "yellow":
        return (
          <Badge className={cn(baseClasses, "bg-yellow-600 hover:bg-yellow-700 text-white")}>
            <AlertTriangle className="w-4 h-4" />
            {riskLevel}
          </Badge>
        )
      case "green":
        return (
          <Badge className={cn(baseClasses, "bg-green-600 hover:bg-green-700 text-white")}>
            <CheckCircle className="w-4 h-4" />
            {riskLevel}
          </Badge>
        )
      default:
        return (
          <Badge className={cn(baseClasses, "bg-slate-600 hover:bg-slate-700 text-white")}>
            {riskLevel}
          </Badge>
        )
    }
  }

  const getUrgencyBadge = (urgency: string) => {
    const urgencyClasses = {
      "Immediate": "bg-red-600 text-white",
      "Follow-up": "bg-orange-600 text-white", 
      "Routine": "bg-green-600 text-white"
    }
    
    return (
      <Badge className={cn("px-3 py-1 rounded-full text-xs font-medium", urgencyClasses[urgency as keyof typeof urgencyClasses] || "bg-slate-600")}>
        {urgency}
      </Badge>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-black via-slate-900 to-blue-950 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-r from-blue-500/5 via-transparent to-purple-500/5"></div>
      <div className="absolute top-1/4 right-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl"></div>
      <div className="absolute bottom-1/4 left-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl"></div>

      <nav className="relative z-10 border-b border-slate-800/50 backdrop-blur-sm">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Brain className="w-8 h-8 text-white" />
              <span className="text-xl font-semibold text-white tracking-tight">LungAI</span>
            </div>
            
            {/* Backend Status Indicator */}
            <div className="flex items-center space-x-3">
              <div className="flex items-center space-x-2 px-3 py-2 rounded-lg bg-slate-800/50 border border-slate-700/50">
                <Server className="w-4 h-4 text-slate-300" />
                <span className="text-sm text-slate-300">Backend:</span>
                {backendStatus.connected ? (
                  <div className="flex items-center space-x-1">
                    <Wifi className="w-4 h-4 text-green-400" />
                    <span className="text-sm text-green-400">Connected</span>
                  </div>
                ) : (
                  <div className="flex items-center space-x-1">
                    <WifiOff className="w-4 h-4 text-red-400" />
                    <span className="text-sm text-red-400">Disconnected</span>
                  </div>
                )}
              </div>
              
              {backendStatus.connected && (
                <div className="flex items-center space-x-2 px-3 py-2 rounded-lg bg-slate-800/50 border border-slate-700/50">
                  <Brain className="w-4 h-4 text-slate-300" />
                  <span className="text-sm text-slate-300">Model:</span>
                  {backendStatus.modelLoaded ? (
                    <div className="flex items-center space-x-1">
                      <CheckCircle className="w-4 h-4 text-green-400" />
                      <span className="text-sm text-green-400">Loaded</span>
                    </div>
                  ) : (
                    <div className="flex items-center space-x-1">
                      <AlertTriangle className="w-4 h-4 text-yellow-400" />
                      <span className="text-sm text-yellow-400">Loading...</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            <Button
              variant="outline"
              className="border-slate-600 text-slate-300 hover:text-white hover:border-slate-500 bg-transparent"
            >
              Sign In
            </Button>
          </div>
        </div>
      </nav>

      <div className="relative z-10 container mx-auto px-6 py-12 max-w-6xl">
        <div className="text-center mb-16">
          <h1 className="text-6xl font-bold text-white mb-4 tracking-tight">
            Lung<span className="text-blue-400">AI</span>
          </h1>
          <p className="text-xl text-slate-300 max-w-2xl mx-auto leading-relaxed">
            Advanced AI-powered lung cancer detection from CT scans. Get instant, accurate analysis with detailed
            medical reports.
          </p>
          <div className="mt-4 p-4 bg-green-900/20 border border-green-700/50 rounded-lg max-w-2xl mx-auto">
            <p className="text-green-200 text-sm text-center">
              🏥 <strong>Medical AI System:</strong> This system uses CheXNet, a specialized medical AI model trained on chest X-rays and CT scans. 
              It can detect 14 different medical conditions including lung cancer indicators.
            </p>
          </div>
        </div>

        <div className="max-w-5xl mx-auto">
          <Card className="bg-slate-900/40 border-slate-700/50 backdrop-blur-sm shadow-2xl">
            <CardContent className="p-8">
              {/* Patient Information Section */}
              <div className="mb-8">
                <div className="flex items-center gap-3 mb-6">
                  <User className="w-5 h-5 text-blue-400" />
                  <h2 className="text-xl font-semibold text-white">Patient Information</h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                  <div className="space-y-2">
                    <Label htmlFor="patient-name" className="text-slate-200 text-sm font-medium">
                      Patient Name
                    </Label>
                    <Input
                      id="patient-name"
                      placeholder="Enter patient name"
                      value={patientData.name}
                      onChange={(e) => handleInputChange("name", e.target.value)}
                      disabled={isAnalyzing}
                      className="bg-slate-800/50 border-slate-600/50 text-white placeholder:text-slate-400 h-12 rounded-xl focus:border-blue-500 focus:ring-blue-500/20"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="patient-age" className="text-slate-200 text-sm font-medium">
                      Age
                    </Label>
                    <Input
                      id="patient-age"
                      type="number"
                      placeholder="Enter age"
                      value={patientData.age}
                      onChange={(e) => handleInputChange("age", e.target.value)}
                      disabled={isAnalyzing}
                      className="bg-slate-800/50 border-slate-600/50 text-white placeholder:text-slate-400 h-12 rounded-xl focus:border-blue-500 focus:ring-blue-500/20"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="symptoms" className="text-slate-200 text-sm font-medium">
                    Clinical Notes
                  </Label>
                  <Textarea
                    id="symptoms"
                    placeholder="Enter symptoms, medical history, or additional notes..."
                    value={patientData.symptoms}
                    onChange={(e) => handleInputChange("symptoms", e.target.value)}
                    disabled={isAnalyzing}
                    className="bg-slate-800/50 border-slate-600/50 text-white placeholder:text-slate-400 min-h-[120px] rounded-xl focus:border-blue-500 focus:ring-blue-500/20 resize-none"
                  />
                </div>
              </div>

              {/* Image Upload Section */}
              <div className="mb-8">
                <div className="flex items-center gap-3 mb-6">
                  <FileText className="w-5 h-5 text-blue-400" />
                  <h2 className="text-xl font-semibold text-white">CT Scan Upload</h2>
                </div>
                <div
                  className={cn(
                    "border-2 border-dashed rounded-2xl p-12 text-center transition-all duration-300 cursor-pointer group",
                    isDragOver
                      ? "border-blue-400 bg-blue-400/10 scale-[1.02]"
                      : "border-slate-600/50 hover:border-slate-500/70 hover:bg-slate-800/30",
                    isAnalyzing && "opacity-50 cursor-not-allowed",
                  )}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  onClick={() => !isAnalyzing && document.getElementById("file-input")?.click()}
                >
                  <CloudUpload className="w-16 h-16 text-slate-400 mx-auto mb-6 group-hover:text-slate-300 transition-colors" />
                  <p className="text-slate-200 mb-2 text-lg font-medium">Drop your CT scan here</p>
                  <p className="text-slate-400 mb-4">or click to browse files</p>
                  <p className="text-sm text-slate-500">Supports JPG, PNG formats • Max 50MB</p>
                  <input
                    id="file-input"
                    type="file"
                    accept="image/*"
                    onChange={handleFileInputChange}
                    disabled={isAnalyzing}
                    className="hidden"
                  />
                </div>
                {selectedFile && (
                  <div className="mt-6 p-4 bg-slate-800/50 rounded-xl border border-slate-700/50">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-green-500/20 rounded-lg flex items-center justify-center">
                        <CheckCircle className="w-5 h-5 text-green-400" />
                      </div>
                      <div className="flex-1">
                        <p className="text-slate-200 font-medium">{selectedFile.name}</p>
                        <p className="text-slate-400 text-sm">{(selectedFile.size / 1024 / 1024).toFixed(2)} MB</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Analyze Button */}
              <Button
                onClick={handleAnalyze}
                disabled={isAnalyzing || !selectedFile || !patientData.name || !patientData.age || !backendStatus.connected}
                className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white py-6 text-lg font-semibold rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 disabled:opacity-50"
              >
                {isAnalyzing ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-3"></div>
                    Analyzing CT Scan...
                  </>
                ) : (
                  <>
                    <Brain className="w-5 h-5 mr-3" />
                    Start AI Analysis
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          {/* Error Display */}
          {error && (
            <Alert variant="destructive" className="mt-6 bg-red-900/30 border-red-700/50 backdrop-blur-sm">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription className="text-red-200">{error}</AlertDescription>
            </Alert>
          )}

          {/* Professional Results Display */}
          {result && (
            <div className="mt-8 space-y-6">
              {/* Main Results Card */}
              <Card className="bg-slate-900/40 border-slate-700/50 backdrop-blur-sm shadow-2xl">
                <CardHeader className="pb-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-white text-3xl flex items-center gap-3 mb-2">
                        <Brain className="w-8 h-8 text-blue-400" />
                        AI Analysis Complete
                      </CardTitle>
                      <CardDescription className="text-slate-300 text-lg">
                        Comprehensive analysis for {patientData.name} • {new Date(result.timestamp * 1000).toLocaleString()}
                      </CardDescription>
                    </div>
                    <div className="text-right">
                      <div className="text-2xl font-bold text-white">{result.analysis.risk_score}%</div>
                      <div className="text-slate-400 text-sm">Risk Score</div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-8">
                  {/* Risk Assessment Section */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="space-y-4">
                      <h3 className="text-slate-300 font-semibold text-lg">Risk Assessment</h3>
                      <div className="space-y-3">
                        {getRiskBadge(result.analysis.risk_level, result.analysis.color_code)}
                        <div className="flex items-center gap-2">
                          <Clock className="w-4 h-4 text-slate-400" />
                          <span className="text-slate-300">Urgency: {getUrgencyBadge(result.analysis.urgency)}</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="space-y-4">
                      <h3 className="text-slate-300 font-semibold text-lg">AI Confidence</h3>
                      <div className="space-y-3">
                        <div className="flex items-center gap-3">
                          <div className="flex-1 bg-slate-700 rounded-full h-3">
                            <div
                              className="bg-gradient-to-r from-blue-500 to-blue-600 h-3 rounded-full transition-all duration-1000"
                              style={{ width: `${result.analysis.confidence}%` }}
                            ></div>
                          </div>
                          <span className="text-white font-bold text-xl">{result.analysis.confidence}%</span>
                        </div>
                        <p className="text-slate-400 text-sm">Model prediction confidence</p>
                      </div>
                    </div>
                    
                    <div className="space-y-4">
                      <h3 className="text-slate-300 font-semibold text-lg">Processing Info</h3>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-slate-400">Total Time:</span>
                          <span className="text-white">{result.processing_info.total_time_ms}ms</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">AI Processing:</span>
                          <span className="text-white">{result.processing_info.prediction_time_ms}ms</span>
                        </div>
                        {result.processing_info.model_load_time_s && (
                          <div className="flex justify-between">
                            <span className="text-slate-400">Model Load:</span>
                            <span className="text-white">{result.processing_info.model_load_time_s}s</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Medical AI Analysis */}
                  <div className="space-y-4">
                    <h3 className="text-slate-300 font-semibold text-lg flex items-center gap-2">
                      <Zap className="w-5 h-5 text-blue-400" />
                      Medical AI Analysis
                    </h3>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <div className="bg-slate-800/50 rounded-xl p-6 border border-slate-700/50">
                        <h4 className="text-blue-400 font-semibold mb-3">Detected Conditions</h4>
                        <div className="space-y-2">
                          {result.analysis.detected_conditions.length > 0 ? (
                            result.analysis.detected_conditions.map((condition, index) => (
                              <div key={index} className="flex justify-between items-center">
                                <span className="text-slate-300 text-sm">{condition.condition}</span>
                                <span className="text-white font-medium">{condition.probability}%</span>
                              </div>
                            ))
                          ) : (
                            <p className="text-slate-400 text-sm">No significant conditions detected</p>
                          )}
                          <p className="text-green-400 text-xs mt-2">CheXNet Medical AI Analysis</p>
                        </div>
                      </div>
                      
                      <div className="bg-slate-800/50 rounded-xl p-6 border border-slate-700/50">
                        <h4 className="text-blue-400 font-semibold mb-3">All Medical Conditions</h4>
                        <div className="space-y-2 max-h-40 overflow-y-auto">
                          {result.medical_predictions.all_conditions.map((condition, index) => (
                            <div key={index} className="flex justify-between items-center">
                              <span className="text-slate-300 text-sm">{condition.condition}</span>
                              <span className="text-white font-medium">{condition.probability}%</span>
                            </div>
                          ))}
                          <p className="text-green-400 text-xs mt-2">Comprehensive medical screening</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Clinical Recommendations */}
                  <div className="space-y-4">
                    <h3 className="text-slate-300 font-semibold text-lg flex items-center gap-2">
                      <Activity className="w-5 h-5 text-green-400" />
                      Clinical Recommendations
                    </h3>
                    <div className="bg-slate-800/50 rounded-xl p-6 border border-slate-700/50">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {result.analysis.recommendations.map((recommendation, index) => (
                          <div key={index} className="flex items-start gap-3">
                            <div className="w-2 h-2 bg-blue-400 rounded-full mt-2 flex-shrink-0"></div>
                            <p className="text-slate-200 leading-relaxed">{recommendation}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Image Information */}
                  <div className="space-y-4">
                    <h3 className="text-slate-300 font-semibold text-lg flex items-center gap-2">
                      <ImageIcon className="w-5 h-5 text-purple-400" />
                      Image Information
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700/50 text-center">
                        <div className="text-2xl font-bold text-white">{result.image_info.original_dimensions}</div>
                        <div className="text-slate-400 text-sm">Original Dimensions</div>
                      </div>
                      <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700/50 text-center">
                        <div className="text-2xl font-bold text-white">{result.image_info.processed_dimensions}</div>
                        <div className="text-slate-400 text-sm">Processed Dimensions</div>
                      </div>
                      <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700/50 text-center">
                        <div className="text-2xl font-bold text-white">{result.image_info.file_size_mb} MB</div>
                        <div className="text-slate-400 text-sm">File Size</div>
                      </div>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex gap-4 pt-6 border-t border-slate-700/50">
                    <Button
                      variant="outline"
                      className="flex-1 border-slate-600 text-slate-300 hover:text-white hover:border-slate-500 bg-transparent h-12"
                    >
                      Download Medical Report
                    </Button>
                    <Button className="flex-1 bg-blue-600 hover:bg-blue-700 h-12">
                      Share with Specialist
                    </Button>
                    <Button
                      variant="outline"
                      className="border-slate-600 text-slate-300 hover:text-white hover:border-slate-500 bg-transparent h-12"
                      onClick={() => setResult(null)}
                    >
                      New Analysis
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
