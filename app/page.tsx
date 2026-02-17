'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { callAIAgent, AIAgentResponse } from '@/lib/aiAgent'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import {
  FiHome, FiPlus, FiFileText, FiDownload,
  FiActivity, FiShield, FiBarChart2, FiArrowLeft, FiMenu, FiX, FiSave,
  FiAlertCircle, FiCheck, FiInfo, FiTrash2, FiEye,
  FiClock, FiTruck, FiSettings,
  FiZap, FiPackage, FiLayers, FiTarget, FiAward, FiAlertTriangle,
  FiLoader
} from 'react-icons/fi'
import { HiOutlineBeaker } from 'react-icons/hi'
import { RiLeafLine, RiRecycleLine, RiPlantLine } from 'react-icons/ri'
import {
  BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid,
  Tooltip as RechartsTooltip, Legend, ResponsiveContainer
} from 'recharts'

// ==================== TYPES ====================

interface LifecycleStage {
  stage_name: string
  emissions_kg_co2e: number
  percentage: number
  key_sources: string
  data_quality: string
}

interface CarbonFootprint {
  total_emissions_kg_co2e: number
  lifecycle_stages: LifecycleStage[]
  highest_impact_stage: string
  methodology_notes: string
  assumptions: string
}

interface Regulation {
  regulation_name: string
  status: string
  gaps: string
  required_actions: string
  priority: string
}

interface Compliance {
  overall_compliance_score: number
  overall_status: string
  regulations: Regulation[]
  data_gaps: string
  summary: string
}

interface ComparisonValue {
  product: string
  value: number
  rating: string
}

interface ImpactCategory {
  category: string
  unit: string
  values: ComparisonValue[]
}

interface ComparativeAnalysis {
  products_compared: string[]
  impact_categories: ImpactCategory[]
  recommendation: string
  trade_offs: string
  improvement_suggestions: string
}

interface Recommendation {
  action: string
  impact_area: string
  estimated_reduction: string
  priority: string
}

interface AssessmentData {
  assessment_summary: string
  environmental_score: number
  carbon_footprint: CarbonFootprint
  compliance: Compliance
  comparative_analysis: ComparativeAnalysis
  recommendations: Recommendation[]
  overall_rating: string
}

interface SavedAssessment {
  id: string
  productName: string
  date: string
  totalEmissions: number
  complianceStatus: string
  complianceScore: number
  overallRating: string
  fullData: AssessmentData
  formData: FormDataType
}

interface FormDataType {
  productName: string
  description: string
  functionalUnit: string
  industry: string
  rawMaterialType: string
  rawMaterialWeight: string
  rawMaterialSource: string
  mfgEnergy: string
  mfgProcess: string
  mfgLocation: string
  transportMode: string
  transportDistance: string
  transportFuel: string
  useLifetime: string
  useEnergy: string
  useFrequency: string
  eolMethod: string
  eolRecovery: string
  comparisonEnabled: boolean
  comparisonName: string
  comparisonMaterial: string
  comparisonDetails: string
}

type ViewType = 'dashboard' | 'input' | 'results'

// ==================== CONSTANTS ====================

const LCA_ORCHESTRATOR_ID = '6993d87761c11fd7a47196e1'
const REPORT_GENERATOR_ID = '6993d887daf10133fd24fc94'

const CHART_COLORS = [
  'hsl(142, 76%, 26%)',
  'hsl(160, 60%, 30%)',
  'hsl(100, 50%, 40%)',
  'hsl(180, 55%, 35%)',
  'hsl(80, 60%, 45%)',
]

const LOADING_STAGES = [
  'Analyzing product lifecycle data...',
  'Calculating carbon emissions...',
  'Checking regulatory compliance...',
  'Performing comparative analysis...',
  'Generating recommendations...',
  'Aggregating assessment results...',
]

const INITIAL_FORM: FormDataType = {
  productName: '',
  description: '',
  functionalUnit: '',
  industry: '',
  rawMaterialType: '',
  rawMaterialWeight: '',
  rawMaterialSource: '',
  mfgEnergy: '',
  mfgProcess: '',
  mfgLocation: '',
  transportMode: '',
  transportDistance: '',
  transportFuel: '',
  useLifetime: '',
  useEnergy: '',
  useFrequency: '',
  eolMethod: '',
  eolRecovery: '',
  comparisonEnabled: false,
  comparisonName: '',
  comparisonMaterial: '',
  comparisonDetails: '',
}

const SAMPLE_FORM: FormDataType = {
  productName: 'Eco-Smart Laptop X1',
  description: 'A 14-inch business laptop with recycled aluminum chassis, targeting enterprise customers. Includes 16GB RAM, 512GB SSD, and energy-efficient display.',
  functionalUnit: '1 unit, 5-year lifespan',
  industry: 'Electronics',
  rawMaterialType: 'Recycled Aluminum, Lithium-ion battery, PCB components',
  rawMaterialWeight: '1.8',
  rawMaterialSource: 'Southeast Asia (Malaysia, Vietnam)',
  mfgEnergy: '45',
  mfgProcess: 'SMT Assembly, CNC Machining, Battery Integration',
  mfgLocation: 'Shenzhen, China',
  transportMode: 'Ship',
  transportDistance: '12000',
  transportFuel: 'Heavy Fuel Oil (HFO)',
  useLifetime: '5',
  useEnergy: '0.065',
  useFrequency: '365 days/year, 8 hours/day',
  eolMethod: 'Recycling',
  eolRecovery: '75',
  comparisonEnabled: true,
  comparisonName: 'Standard Laptop Y2',
  comparisonMaterial: 'Virgin Aluminum, same battery and PCB specs',
  comparisonDetails: 'Conventional manufacturing, virgin materials, standard disposal path with 40% recovery rate',
}

const SAMPLE_RESULTS: AssessmentData = {
  assessment_summary: '## Executive Summary\n\nThe **Eco-Smart Laptop X1** demonstrates a moderately favorable environmental profile with a total carbon footprint of **285.4 kg CO2e** across its full lifecycle. The use phase dominates emissions at 42%, followed by raw materials extraction at 28%. The use of recycled aluminum reduces material-stage emissions by approximately 35% compared to virgin aluminum alternatives.\n\n### Key Findings\n- Total lifecycle emissions are **15% below** the industry average for comparable business laptops\n- The recycled aluminum chassis contributes to a significant reduction in embodied carbon\n- Energy-efficient display technology reduces use-phase emissions\n- End-of-life recycling potential is high at 75% recovery rate',
  environmental_score: 72,
  carbon_footprint: {
    total_emissions_kg_co2e: 285.4,
    lifecycle_stages: [
      { stage_name: 'Raw Materials', emissions_kg_co2e: 79.9, percentage: 28, key_sources: 'Aluminum smelting (recycled), lithium mining, rare earth elements for display', data_quality: 'Good - based on industry LCI databases' },
      { stage_name: 'Manufacturing', emissions_kg_co2e: 51.4, percentage: 18, key_sources: 'SMT soldering, CNC machining energy, cleanroom operations, testing', data_quality: 'Good - facility-specific data available' },
      { stage_name: 'Transportation', emissions_kg_co2e: 22.8, percentage: 8, key_sources: 'Ocean freight Shenzhen to destination ports, last-mile truck delivery', data_quality: 'Moderate - standard emission factors applied' },
      { stage_name: 'Use Phase', emissions_kg_co2e: 119.9, percentage: 42, key_sources: 'Grid electricity for daily operation, battery charging cycles, standby power', data_quality: 'Moderate - assumes average grid mix' },
      { stage_name: 'End-of-Life', emissions_kg_co2e: 11.4, percentage: 4, key_sources: 'Collection logistics, shredding, material separation, recycling processes', data_quality: 'Low - regional recycling infrastructure varies' },
    ],
    highest_impact_stage: 'Use Phase',
    methodology_notes: 'Assessment follows ISO 14040/14044 framework. Emission factors sourced from ecoinvent 3.9 and GaBi databases. System boundary is cradle-to-grave.',
    assumptions: 'Average global electricity grid mix (0.475 kg CO2e/kWh). 5-year product lifetime with 8h/day usage. Transportation by container ship at 85% capacity utilization. Recycled aluminum content at 80% post-consumer.',
  },
  compliance: {
    overall_compliance_score: 78,
    overall_status: 'Partially Compliant',
    regulations: [
      { regulation_name: 'ISO 14040/14044', status: 'Compliant', gaps: 'Minor: Critical review by independent third party not yet conducted', required_actions: 'Schedule external critical review before publication', priority: 'Medium' },
      { regulation_name: 'EU Battery Regulation 2023/1542', status: 'Partially Compliant', gaps: 'Carbon footprint declaration for battery not yet filed. Digital battery passport not implemented.', required_actions: 'Complete battery carbon footprint calculation per delegated acts. Implement QR-linked digital passport.', priority: 'High' },
      { regulation_name: 'WEEE Directive (2012/19/EU)', status: 'Compliant', gaps: 'None identified. Producer responsibility scheme registered.', required_actions: 'Maintain registration. Update annual reporting.', priority: 'Low' },
      { regulation_name: 'GHG Protocol - Product Standard', status: 'Partially Compliant', gaps: 'Scope 3 upstream emissions partially estimated. Some supplier data gaps in tier 2/3.', required_actions: 'Engage tier 2+ suppliers for primary data. Improve allocation methodology documentation.', priority: 'High' },
      { regulation_name: 'EU Ecodesign (ESPR)', status: 'Non-Compliant', gaps: 'Digital Product Passport not implemented. Repairability score not calculated. Minimum recycled content documentation incomplete.', required_actions: 'Develop Digital Product Passport. Calculate repairability index. Document recycled content traceability.', priority: 'High' },
    ],
    data_gaps: 'Tier 2/3 supplier emission data incomplete (~15% estimated). Regional end-of-life infrastructure data limited. Battery degradation curve impact on use-phase not modeled.',
    summary: 'The product meets foundational LCA standards but has significant gaps in newer EU regulations, particularly the Ecodesign for Sustainable Products Regulation (ESPR) and the Battery Regulation. Priority actions focus on digital product passports and enhanced supply chain data collection.',
  },
  comparative_analysis: {
    products_compared: ['Eco-Smart Laptop X1', 'Standard Laptop Y2'],
    impact_categories: [
      { category: 'Global Warming Potential', unit: 'kg CO2e', values: [{ product: 'Eco-Smart Laptop X1', value: 285.4, rating: 'Better' }, { product: 'Standard Laptop Y2', value: 338.2, rating: 'Worse' }] },
      { category: 'Acidification Potential', unit: 'kg SO2e', values: [{ product: 'Eco-Smart Laptop X1', value: 1.42, rating: 'Better' }, { product: 'Standard Laptop Y2', value: 1.78, rating: 'Worse' }] },
      { category: 'Eutrophication Potential', unit: 'kg PO4e', values: [{ product: 'Eco-Smart Laptop X1', value: 0.089, rating: 'Comparable' }, { product: 'Standard Laptop Y2', value: 0.092, rating: 'Comparable' }] },
      { category: 'Resource Depletion', unit: 'kg Sb-eq', values: [{ product: 'Eco-Smart Laptop X1', value: 0.0034, rating: 'Better' }, { product: 'Standard Laptop Y2', value: 0.0051, rating: 'Worse' }] },
      { category: 'Water Usage', unit: 'm3', values: [{ product: 'Eco-Smart Laptop X1', value: 18.5, rating: 'Worse' }, { product: 'Standard Laptop Y2', value: 15.2, rating: 'Better' }] },
    ],
    recommendation: 'The Eco-Smart Laptop X1 demonstrates a clear environmental advantage in 3 out of 5 impact categories, with the most significant improvement in Global Warming Potential (-15.6%) and Resource Depletion (-33.3%). The recycled aluminum strategy is the primary driver of these gains.',
    trade_offs: 'The Eco-Smart Laptop X1 shows higher water usage (+21.7%) due to the recycled aluminum processing which requires additional washing and decontamination steps. This is a known trade-off in circular material strategies.',
    improvement_suggestions: '1. Optimize recycled aluminum washing process to reduce water consumption\n2. Source renewable energy for manufacturing to further reduce GWP\n3. Investigate closed-loop water recycling at processing facilities\n4. Consider bio-based plastics for internal cable management components\n5. Explore modular design to improve repairability and extend product lifetime',
  },
  recommendations: [
    { action: 'Implement Digital Product Passport for EU ESPR compliance', impact_area: 'Regulatory Compliance', estimated_reduction: 'N/A - compliance requirement', priority: 'Critical' },
    { action: 'Switch manufacturing facility to 50% renewable energy', impact_area: 'Carbon Footprint - Manufacturing', estimated_reduction: '~25 kg CO2e per unit (9% total reduction)', priority: 'High' },
    { action: 'Engage tier 2/3 suppliers for primary emission data', impact_area: 'Data Quality & Compliance', estimated_reduction: 'Improves accuracy by ~15%', priority: 'High' },
    { action: 'Implement closed-loop water recycling in aluminum processing', impact_area: 'Water Usage', estimated_reduction: '~40% reduction in water consumption', priority: 'Medium' },
    { action: 'Design modular battery for easier replacement', impact_area: 'Use Phase & End-of-Life', estimated_reduction: 'Extends effective lifetime by 1-2 years', priority: 'Medium' },
    { action: 'Establish take-back program for end-of-life collection', impact_area: 'End-of-Life Recovery', estimated_reduction: 'Increase recovery rate from 75% to 90%', priority: 'Low' },
  ],
  overall_rating: 'B+ (Good)',
}

const AGENTS_INFO = [
  { id: LCA_ORCHESTRATOR_ID, name: 'LCA Orchestrator', role: 'Coordinates sub-agents and aggregates results', type: 'Manager' },
  { id: '6993d85c2d1740155006e4f7', name: 'Carbon Footprint Agent', role: 'Calculates lifecycle emissions', type: 'Sub-agent' },
  { id: '6993d85cf9e30d409c862632', name: 'Compliance Analyst', role: 'Evaluates regulatory compliance', type: 'Sub-agent' },
  { id: '6993d85cf9e30d409c862634', name: 'Comparative Analysis', role: 'Compares product alternatives', type: 'Sub-agent' },
  { id: REPORT_GENERATOR_ID, name: 'Report Generator', role: 'Creates PDF reports', type: 'Independent' },
]

// ==================== HELPERS ====================

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## '))
          return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# '))
          return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* '))
          return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line))
          return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part
  )
}

function getStatusColor(status: string): string {
  const s = (status ?? '').toLowerCase()
  if (s.includes('compliant') && !s.includes('non') && !s.includes('partial')) return 'bg-emerald-100 text-emerald-800 border-emerald-200'
  if (s.includes('partial')) return 'bg-amber-100 text-amber-800 border-amber-200'
  if (s.includes('non')) return 'bg-red-100 text-red-800 border-red-200'
  return 'bg-gray-100 text-gray-700 border-gray-200'
}

function getPriorityColor(priority: string): string {
  const p = (priority ?? '').toLowerCase()
  if (p === 'critical') return 'bg-red-100 text-red-800 border-red-200'
  if (p === 'high') return 'bg-orange-100 text-orange-800 border-orange-200'
  if (p === 'medium') return 'bg-amber-100 text-amber-800 border-amber-200'
  if (p === 'low') return 'bg-emerald-100 text-emerald-800 border-emerald-200'
  return 'bg-gray-100 text-gray-700 border-gray-200'
}

function getRatingColor(rating: string): string {
  const r = (rating ?? '').toLowerCase()
  if (r === 'better') return 'text-emerald-600'
  if (r === 'worse') return 'text-red-600'
  return 'text-amber-600'
}

function getScoreColor(score: number): string {
  if (score >= 80) return 'text-emerald-600'
  if (score >= 60) return 'text-amber-600'
  return 'text-red-600'
}

function generateId(): string {
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15)
}

// ==================== INLINE COMPONENTS ====================

function ScoreGauge({ score, label, size = 'lg' }: { score: number; label?: string; size?: 'sm' | 'lg' }) {
  const radius = size === 'lg' ? 60 : 36
  const stroke = size === 'lg' ? 10 : 6
  const circumference = 2 * Math.PI * radius
  const safeScore = Math.max(0, Math.min(100, score ?? 0))
  const offset = circumference - (safeScore / 100) * circumference
  const center = radius + stroke
  const svgSize = (radius + stroke) * 2

  let color = 'hsl(142, 76%, 26%)'
  if (safeScore < 60) color = 'hsl(0, 84%, 60%)'
  else if (safeScore < 80) color = 'hsl(45, 93%, 47%)'

  return (
    <div className="flex flex-col items-center gap-1">
      <svg width={svgSize} height={svgSize} className="transform -rotate-90">
        <circle cx={center} cy={center} r={radius} stroke="hsl(120, 12%, 90%)" strokeWidth={stroke} fill="none" />
        <circle cx={center} cy={center} r={radius} stroke={color} strokeWidth={stroke} fill="none" strokeDasharray={circumference} strokeDashoffset={offset} strokeLinecap="round" className="transition-all duration-1000 ease-out" />
      </svg>
      <div className="absolute flex flex-col items-center justify-center" style={{ width: svgSize, height: svgSize }}>
        <span className={cn('font-bold', size === 'lg' ? 'text-2xl' : 'text-lg')} style={{ color }}>{safeScore}</span>
        {size === 'lg' && <span className="text-xs text-muted-foreground">/100</span>}
      </div>
      {label && <span className="text-xs text-muted-foreground font-medium mt-1">{label}</span>}
    </div>
  )
}

function StatCard({ icon, label, value, subtitle }: { icon: React.ReactNode; label: string; value: string | number; subtitle?: string }) {
  return (
    <Card className="backdrop-blur-md bg-white/75 border border-white/20 shadow-sm hover:shadow-md transition-all duration-300">
      <CardContent className="p-5">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-primary/10 text-primary">{icon}</div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{label}</p>
            <p className="text-xl font-bold text-foreground mt-0.5 truncate">{value}</p>
            {subtitle && <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function EmptyState({ title, description, action, onAction }: { title: string; description: string; action: string; onAction: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-6">
      <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mb-5">
        <RiLeafLine className="w-10 h-10 text-primary" />
      </div>
      <h3 className="text-lg font-semibold text-foreground mb-2">{title}</h3>
      <p className="text-sm text-muted-foreground text-center max-w-md mb-6">{description}</p>
      <Button onClick={onAction} className="gap-2">
        <FiPlus className="w-4 h-4" /> {action}
      </Button>
    </div>
  )
}

function LoadingOverlay({ stage }: { stage: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 px-6">
      <div className="relative mb-8">
        <div className="w-20 h-20 rounded-full border-4 border-primary/20 border-t-primary animate-spin" />
        <div className="absolute inset-0 flex items-center justify-center">
          <RiLeafLine className="w-8 h-8 text-primary" />
        </div>
      </div>
      <h3 className="text-lg font-semibold text-foreground mb-2">Running Assessment</h3>
      <p className="text-sm text-muted-foreground text-center animate-pulse">{stage}</p>
      <div className="mt-6 w-64">
        <Progress value={undefined} className="h-1.5" />
      </div>
    </div>
  )
}

function InlineMessage({ type, message }: { type: 'error' | 'success' | 'info'; message: string }) {
  const styles = {
    error: 'bg-red-50 border-red-200 text-red-800',
    success: 'bg-emerald-50 border-emerald-200 text-emerald-800',
    info: 'bg-blue-50 border-blue-200 text-blue-800',
  }
  const icons = {
    error: <FiAlertCircle className="w-4 h-4 flex-shrink-0" />,
    success: <FiCheck className="w-4 h-4 flex-shrink-0" />,
    info: <FiInfo className="w-4 h-4 flex-shrink-0" />,
  }
  return (
    <div className={cn('flex items-center gap-2 px-4 py-3 rounded-xl border text-sm', styles[type])}>
      {icons[type]}
      <span>{message}</span>
    </div>
  )
}

// ==================== RESPONSE EXTRACTION ====================

/**
 * Robustly extract AssessmentData from an agent response.
 * Manager agents can return data in many nested/stringified formats.
 * This function tries multiple access paths and parsing strategies.
 */
function extractAssessmentFromResponse(result: AIAgentResponse): AssessmentData | null {
  // Helper: try JSON.parse on a string, return null on failure
  const safeParse = (s: string): any => {
    try { return JSON.parse(s) } catch { return null }
  }

  // Helper: check if an object looks like valid AssessmentData
  const isAssessmentData = (obj: any): obj is AssessmentData => {
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return false
    // Must have at least one of the core fields
    return (
      'assessment_summary' in obj ||
      'carbon_footprint' in obj ||
      'environmental_score' in obj ||
      'compliance' in obj ||
      'recommendations' in obj ||
      'overall_rating' in obj
    )
  }

  // Helper: recursively search for assessment data in nested objects
  const findAssessmentData = (obj: any, depth: number = 0): AssessmentData | null => {
    if (depth > 6 || !obj) return null

    // Direct match
    if (isAssessmentData(obj)) return obj as AssessmentData

    // If it's a string, try to parse it
    if (typeof obj === 'string') {
      const parsed = safeParse(obj)
      if (parsed) return findAssessmentData(parsed, depth + 1)
      return null
    }

    if (typeof obj !== 'object' || Array.isArray(obj)) return null

    // Try common wrapper keys in priority order
    const keys = ['result', 'data', 'response', 'output', 'text', 'message', 'content', 'answer']
    for (const key of keys) {
      if (key in obj && obj[key] != null) {
        const found = findAssessmentData(obj[key], depth + 1)
        if (found) return found
      }
    }

    return null
  }

  if (!result) return null

  // Path 1: Direct access — result.response.result is already the AssessmentData
  const directResult = result.response?.result
  if (directResult) {
    const found = findAssessmentData(directResult, 0)
    if (found) return found
  }

  // Path 2: Check result.response.message (sometimes the data is here)
  if (result.response?.message) {
    const found = findAssessmentData(result.response.message, 0)
    if (found) return found
  }

  // Path 3: Try raw_response (the unparsed API response)
  if (result.raw_response) {
    const found = findAssessmentData(result.raw_response, 0)
    if (found) return found
  }

  // Path 4: Try the entire result object itself
  const found = findAssessmentData(result, 0)
  if (found) return found

  return null
}

// ==================== MAIN PAGE ====================

export default function Page() {
  // Navigation state
  const [currentView, setCurrentView] = useState<ViewType>('dashboard')
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [sampleDataOn, setSampleDataOn] = useState(false)

  // Form state
  const [formData, setFormData] = useState<FormDataType>(INITIAL_FORM)

  // Assessment state
  const [assessmentData, setAssessmentData] = useState<AssessmentData | null>(null)
  const [assessmentLoading, setAssessmentLoading] = useState(false)
  const [assessmentError, setAssessmentError] = useState<string | null>(null)
  const [loadingStageIdx, setLoadingStageIdx] = useState(0)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  // Report state
  const [reportLoading, setReportLoading] = useState(false)
  const [reportError, setReportError] = useState<string | null>(null)
  const [reportUrl, setReportUrl] = useState<string | null>(null)

  // History state
  const [savedAssessments, setSavedAssessments] = useState<SavedAssessment[]>([])
  const [saveSuccess, setSaveSuccess] = useState(false)

  // Status messages
  const [statusMessage, setStatusMessage] = useState<{ type: 'error' | 'success' | 'info'; message: string } | null>(null)

  // Load saved assessments from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem('teselca_assessments')
      if (saved) {
        const parsed = JSON.parse(saved)
        if (Array.isArray(parsed)) {
          setSavedAssessments(parsed)
        }
      }
    } catch {
      // ignore parse errors
    }
  }, [])

  // Rotate loading stages
  useEffect(() => {
    if (!assessmentLoading) return
    const interval = setInterval(() => {
      setLoadingStageIdx(prev => (prev + 1) % LOADING_STAGES.length)
    }, 3000)
    return () => clearInterval(interval)
  }, [assessmentLoading])

  // Sample data toggle
  useEffect(() => {
    if (sampleDataOn) {
      setFormData(SAMPLE_FORM)
      if (!assessmentData) {
        setAssessmentData(SAMPLE_RESULTS)
      }
    } else {
      if (formData === SAMPLE_FORM) {
        setFormData(INITIAL_FORM)
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sampleDataOn])

  const updateForm = useCallback((field: keyof FormDataType, value: string | boolean) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }, [])

  // Run Assessment
  const handleRunAssessment = async () => {
    if (!formData.productName.trim()) {
      setStatusMessage({ type: 'error', message: 'Please enter a product name.' })
      return
    }
    setAssessmentLoading(true)
    setAssessmentError(null)
    setAssessmentData(null)
    setReportUrl(null)
    setReportError(null)
    setSaveSuccess(false)
    setStatusMessage(null)
    setLoadingStageIdx(0)
    setActiveAgentId(LCA_ORCHESTRATOR_ID)

    const message = `
Product Assessment Request:
- Product Name: ${formData.productName}
- Description: ${formData.description}
- Functional Unit: ${formData.functionalUnit}
- Industry: ${formData.industry}

Lifecycle Stage Data:
1. Raw Materials: Material: ${formData.rawMaterialType}, Weight: ${formData.rawMaterialWeight} kg, Source: ${formData.rawMaterialSource}
2. Manufacturing: Energy: ${formData.mfgEnergy} kWh, Process: ${formData.mfgProcess}, Location: ${formData.mfgLocation}
3. Transportation: Mode: ${formData.transportMode}, Distance: ${formData.transportDistance} km, Fuel: ${formData.transportFuel}
4. Use Phase: Lifetime: ${formData.useLifetime} years, Energy/Use: ${formData.useEnergy} kWh, Frequency: ${formData.useFrequency}
5. End-of-Life: Method: ${formData.eolMethod}, Recovery Rate: ${formData.eolRecovery}%

${formData.comparisonEnabled ? `Comparison Product: ${formData.comparisonName}, Material: ${formData.comparisonMaterial}, Details: ${formData.comparisonDetails}` : 'No comparison product provided.'}

Please perform a complete Life Cycle Assessment including carbon footprint calculation, compliance analysis, and comparative analysis.
`

    try {
      const result: AIAgentResponse = await callAIAgent(message, LCA_ORCHESTRATOR_ID)
      if (result.success) {
        const data = extractAssessmentFromResponse(result)
        if (data) {
          // Ensure arrays are actual arrays (guard against malformed data)
          if (data.carbon_footprint && !Array.isArray(data.carbon_footprint.lifecycle_stages)) {
            data.carbon_footprint.lifecycle_stages = []
          }
          if (data.compliance && !Array.isArray(data.compliance.regulations)) {
            data.compliance.regulations = []
          }
          if (!Array.isArray(data.recommendations)) {
            data.recommendations = []
          }
          if (data.comparative_analysis) {
            if (!Array.isArray(data.comparative_analysis.impact_categories)) {
              data.comparative_analysis.impact_categories = []
            }
            if (!Array.isArray(data.comparative_analysis.products_compared)) {
              data.comparative_analysis.products_compared = []
            }
          }
          setAssessmentData(data)
          setCurrentView('results')
          setStatusMessage({ type: 'success', message: 'Assessment completed successfully.' })
        } else {
          // Agent returned success but we couldn't extract structured data
          const fallbackMsg = result.response?.message
            ?? (typeof result.response?.result === 'object' ? JSON.stringify(result.response.result).substring(0, 200) : String(result.response?.result ?? ''))
          setAssessmentError(`Assessment completed but the response could not be parsed into structured results. Agent response: ${fallbackMsg || 'Empty response'}`)
        }
      } else {
        setAssessmentError(result.error ?? result.response?.message ?? 'Assessment failed. Please try again.')
      }
    } catch (err) {
      setAssessmentError(err instanceof Error ? err.message : 'An unexpected error occurred.')
    } finally {
      setAssessmentLoading(false)
      setActiveAgentId(null)
    }
  }

  // Generate PDF Report
  const handleGenerateReport = async () => {
    if (!assessmentData) return
    setReportLoading(true)
    setReportError(null)
    setReportUrl(null)
    setActiveAgentId(REPORT_GENERATOR_ID)

    const reportMessage = `
Generate a comprehensive PDF report for the following LCA assessment:

Product: ${formData.productName}
Assessment Summary: ${assessmentData?.assessment_summary ?? ''}
Environmental Score: ${assessmentData?.environmental_score ?? 0}
Overall Rating: ${assessmentData?.overall_rating ?? ''}

Carbon Footprint Data:
Total Emissions: ${assessmentData?.carbon_footprint?.total_emissions_kg_co2e ?? 0} kg CO2e
${JSON.stringify(assessmentData?.carbon_footprint?.lifecycle_stages ?? [])}

Compliance Data:
Overall Status: ${assessmentData?.compliance?.overall_status ?? ''}
Score: ${assessmentData?.compliance?.overall_compliance_score ?? 0}
${JSON.stringify(assessmentData?.compliance?.regulations ?? [])}

Comparative Analysis:
${JSON.stringify(assessmentData?.comparative_analysis ?? {})}

Recommendations:
${JSON.stringify(assessmentData?.recommendations ?? [])}
`

    try {
      const result: AIAgentResponse = await callAIAgent(reportMessage, REPORT_GENERATOR_ID)
      if (result.success) {
        const pdfUrl = result.module_outputs?.artifact_files?.[0]?.file_url
        if (pdfUrl) {
          setReportUrl(pdfUrl)
          setStatusMessage({ type: 'success', message: 'PDF report generated successfully.' })
        } else {
          setReportError('Report generated but no PDF file was returned.')
        }
      } else {
        setReportError(result.error ?? 'Report generation failed.')
      }
    } catch (err) {
      setReportError(err instanceof Error ? err.message : 'An unexpected error occurred.')
    } finally {
      setReportLoading(false)
      setActiveAgentId(null)
    }
  }

  // Save Assessment
  const handleSaveAssessment = () => {
    if (!assessmentData) return
    const saved: SavedAssessment = {
      id: generateId(),
      productName: formData.productName || 'Untitled Assessment',
      date: new Date().toISOString(),
      totalEmissions: assessmentData?.carbon_footprint?.total_emissions_kg_co2e ?? 0,
      complianceStatus: assessmentData?.compliance?.overall_status ?? 'Unknown',
      complianceScore: assessmentData?.compliance?.overall_compliance_score ?? 0,
      overallRating: assessmentData?.overall_rating ?? 'N/A',
      fullData: assessmentData,
      formData: formData,
    }
    const updated = [saved, ...savedAssessments]
    setSavedAssessments(updated)
    try {
      localStorage.setItem('teselca_assessments', JSON.stringify(updated))
    } catch {
      // storage full
    }
    setSaveSuccess(true)
    setTimeout(() => setSaveSuccess(false), 3000)
  }

  // Load a saved assessment
  const handleViewAssessment = (assessment: SavedAssessment) => {
    setAssessmentData(assessment.fullData)
    setFormData(assessment.formData)
    setCurrentView('results')
  }

  // Delete a saved assessment
  const handleDeleteAssessment = (id: string) => {
    const updated = savedAssessments.filter(a => a.id !== id)
    setSavedAssessments(updated)
    try {
      localStorage.setItem('teselca_assessments', JSON.stringify(updated))
    } catch {
      // ignore
    }
  }

  // Compute dashboard stats
  const totalAssessments = savedAssessments.length
  const avgEmissions = totalAssessments > 0 ? Math.round(savedAssessments.reduce((sum, a) => sum + (a.totalEmissions ?? 0), 0) / totalAssessments) : 0
  const avgCompliance = totalAssessments > 0 ? Math.round(savedAssessments.reduce((sum, a) => sum + (a.complianceScore ?? 0), 0) / totalAssessments) : 0

  // Prepare chart data from assessment
  const stages = Array.isArray(assessmentData?.carbon_footprint?.lifecycle_stages) ? assessmentData.carbon_footprint.lifecycle_stages : []
  const regulations = Array.isArray(assessmentData?.compliance?.regulations) ? assessmentData.compliance.regulations : []
  const recommendations = Array.isArray(assessmentData?.recommendations) ? assessmentData.recommendations : []
  const impactCategories = Array.isArray(assessmentData?.comparative_analysis?.impact_categories) ? assessmentData.comparative_analysis.impact_categories : []
  const productsCompared = Array.isArray(assessmentData?.comparative_analysis?.products_compared) ? assessmentData.comparative_analysis.products_compared : []

  const pieData = stages.map((s, i) => ({
    name: s.stage_name ?? `Stage ${i + 1}`,
    value: s.emissions_kg_co2e ?? 0,
    percentage: s.percentage ?? 0,
  }))

  const comparisonBarData = impactCategories.map(cat => {
    const row: Record<string, string | number> = { category: cat.category ?? '' }
    const values = Array.isArray(cat.values) ? cat.values : []
    values.forEach(v => {
      row[v.product ?? 'Unknown'] = v.value ?? 0
    })
    return row
  })

  // ==================== RENDER ====================

  return (
    <TooltipProvider>
      <div className="flex h-screen overflow-hidden font-sans" style={{ background: 'linear-gradient(135deg, hsl(120, 25%, 96%) 0%, hsl(140, 30%, 94%) 35%, hsl(160, 25%, 95%) 70%, hsl(100, 20%, 96%) 100%)' }}>
        {/* Sidebar */}
        <aside className={cn('flex flex-col border-r border-border bg-card/80 backdrop-blur-md transition-all duration-300 flex-shrink-0', sidebarOpen ? 'w-64' : 'w-16')}>
          {/* Sidebar Header */}
          <div className="flex items-center gap-2 p-4 border-b border-border">
            {sidebarOpen && (
              <div className="flex items-center gap-2 flex-1 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center flex-shrink-0">
                  <RiLeafLine className="w-5 h-5 text-primary-foreground" />
                </div>
                <span className="font-bold text-foreground tracking-tight truncate">TeseLCA</span>
              </div>
            )}
            <Button variant="ghost" size="sm" onClick={() => setSidebarOpen(!sidebarOpen)} className="flex-shrink-0 p-1.5">
              {sidebarOpen ? <FiX className="w-4 h-4" /> : <FiMenu className="w-4 h-4" />}
            </Button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-2 space-y-1">
            <Button variant={currentView === 'dashboard' ? 'secondary' : 'ghost'} className={cn('w-full justify-start gap-2', !sidebarOpen && 'justify-center px-2')} onClick={() => { setCurrentView('dashboard'); setStatusMessage(null) }}>
              <FiHome className="w-4 h-4 flex-shrink-0" />
              {sidebarOpen && <span>Dashboard</span>}
            </Button>
            <Button variant={currentView === 'input' ? 'secondary' : 'ghost'} className={cn('w-full justify-start gap-2', !sidebarOpen && 'justify-center px-2')} onClick={() => { setCurrentView('input'); setStatusMessage(null) }}>
              <FiPlus className="w-4 h-4 flex-shrink-0" />
              {sidebarOpen && <span>New Assessment</span>}
            </Button>
            {assessmentData && (
              <Button variant={currentView === 'results' ? 'secondary' : 'ghost'} className={cn('w-full justify-start gap-2', !sidebarOpen && 'justify-center px-2')} onClick={() => { setCurrentView('results'); setStatusMessage(null) }}>
                <FiBarChart2 className="w-4 h-4 flex-shrink-0" />
                {sidebarOpen && <span>Results</span>}
              </Button>
            )}
          </nav>

          {/* Agent Info */}
          {sidebarOpen && (
            <div className="p-3 border-t border-border">
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium mb-2">Agents</p>
              <div className="space-y-1.5">
                {AGENTS_INFO.map(agent => (
                  <div key={agent.id} className="flex items-center gap-2">
                    <div className={cn('w-1.5 h-1.5 rounded-full flex-shrink-0', activeAgentId === agent.id ? 'bg-emerald-500 animate-pulse' : 'bg-muted-foreground/30')} />
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <span className="text-[11px] text-muted-foreground truncate cursor-default">{agent.name}</span>
                      </TooltipTrigger>
                      <TooltipContent side="right">
                        <p className="text-xs">{agent.role}</p>
                        <p className="text-[10px] text-muted-foreground">{agent.type}</p>
                      </TooltipContent>
                    </Tooltip>
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>

        {/* Main Content */}
        <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
          {/* Top Bar */}
          <header className="flex items-center justify-between px-6 py-3 border-b border-border bg-card/50 backdrop-blur-sm flex-shrink-0">
            <div className="flex items-center gap-2">
              {currentView === 'results' && (
                <Button variant="ghost" size="sm" onClick={() => setCurrentView('input')} className="gap-1 mr-2">
                  <FiArrowLeft className="w-4 h-4" /> Back
                </Button>
              )}
              <h1 className="text-lg font-semibold text-foreground tracking-tight">
                {currentView === 'dashboard' && 'Dashboard'}
                {currentView === 'input' && 'New Assessment'}
                {currentView === 'results' && 'Assessment Results'}
              </h1>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground">Sample Data</Label>
                <Switch id="sample-toggle" checked={sampleDataOn} onCheckedChange={setSampleDataOn} />
              </div>
              {currentView === 'dashboard' && (
                <Button onClick={() => { setCurrentView('input'); setFormData(sampleDataOn ? SAMPLE_FORM : INITIAL_FORM); setAssessmentData(null); setAssessmentError(null); setStatusMessage(null) }} className="gap-2">
                  <FiPlus className="w-4 h-4" /> New Assessment
                </Button>
              )}
            </div>
          </header>

          {/* Content Area */}
          <ScrollArea className="flex-1">
            <div className="p-6 max-w-7xl mx-auto w-full">

              {/* ============ DASHBOARD VIEW ============ */}
              {currentView === 'dashboard' && (
                <div className="space-y-6">
                  {/* Stats Row */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <StatCard icon={<FiFileText className="w-5 h-5" />} label="Total Assessments" value={sampleDataOn && totalAssessments === 0 ? 3 : totalAssessments} subtitle="Completed LCAs" />
                    <StatCard icon={<FiActivity className="w-5 h-5" />} label="Avg Carbon Footprint" value={sampleDataOn && totalAssessments === 0 ? '285 kg' : `${avgEmissions} kg`} subtitle="CO2 equivalent" />
                    <StatCard icon={<FiShield className="w-5 h-5" />} label="Avg Compliance" value={sampleDataOn && totalAssessments === 0 ? '78%' : `${avgCompliance}%`} subtitle="Regulatory score" />
                  </div>

                  {/* Assessment History */}
                  <Card className="backdrop-blur-md bg-white/75 border border-white/20 shadow-sm">
                    <CardHeader>
                      <CardTitle className="text-base font-semibold flex items-center gap-2">
                        <FiClock className="w-4 h-4 text-primary" /> Assessment History
                      </CardTitle>
                      <CardDescription>View and manage your past Life Cycle Assessments</CardDescription>
                    </CardHeader>
                    <CardContent>
                      {savedAssessments.length === 0 && !sampleDataOn ? (
                        <EmptyState title="No assessments yet" description="Run your first Life Cycle Assessment to see results here. The platform will calculate carbon footprints, check compliance, and compare product alternatives." action="Run your first assessment" onAction={() => { setCurrentView('input'); setFormData(INITIAL_FORM) }} />
                      ) : (
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Product</TableHead>
                              <TableHead>Date</TableHead>
                              <TableHead className="text-right">Emissions (kg CO2e)</TableHead>
                              <TableHead>Compliance</TableHead>
                              <TableHead>Rating</TableHead>
                              <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {(savedAssessments.length > 0 ? savedAssessments : (sampleDataOn ? [
                              { id: 's1', productName: 'Eco-Smart Laptop X1', date: '2026-02-15T10:30:00Z', totalEmissions: 285.4, complianceStatus: 'Partially Compliant', complianceScore: 78, overallRating: 'B+ (Good)', fullData: SAMPLE_RESULTS, formData: SAMPLE_FORM },
                              { id: 's2', productName: 'Green Packaging Box', date: '2026-02-10T14:20:00Z', totalEmissions: 12.8, complianceStatus: 'Compliant', complianceScore: 92, overallRating: 'A (Excellent)', fullData: SAMPLE_RESULTS, formData: SAMPLE_FORM },
                              { id: 's3', productName: 'EV Battery Module', date: '2026-02-05T09:15:00Z', totalEmissions: 1245.0, complianceStatus: 'Non-Compliant', complianceScore: 45, overallRating: 'C (Needs Improvement)', fullData: SAMPLE_RESULTS, formData: SAMPLE_FORM },
                            ] : [])).map((a) => (
                              <TableRow key={a.id}>
                                <TableCell className="font-medium">{a.productName}</TableCell>
                                <TableCell className="text-muted-foreground text-sm">{new Date(a.date).toLocaleDateString()}</TableCell>
                                <TableCell className="text-right font-mono text-sm">{(a.totalEmissions ?? 0).toFixed(1)}</TableCell>
                                <TableCell>
                                  <Badge variant="outline" className={cn('text-xs', getStatusColor(a.complianceStatus))}>{a.complianceStatus}</Badge>
                                </TableCell>
                                <TableCell>
                                  <Badge variant="outline" className="text-xs">{a.overallRating}</Badge>
                                </TableCell>
                                <TableCell className="text-right">
                                  <div className="flex items-center justify-end gap-1">
                                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => handleViewAssessment(a as SavedAssessment)}>
                                      <FiEye className="w-3.5 h-3.5" />
                                    </Button>
                                    {!sampleDataOn && (
                                      <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-destructive hover:text-destructive" onClick={() => handleDeleteAssessment(a.id)}>
                                        <FiTrash2 className="w-3.5 h-3.5" />
                                      </Button>
                                    )}
                                  </div>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      )}
                    </CardContent>
                  </Card>
                </div>
              )}

              {/* ============ INPUT VIEW ============ */}
              {currentView === 'input' && (
                <div className="space-y-6 max-w-4xl mx-auto">
                  {assessmentLoading ? (
                    <Card className="backdrop-blur-md bg-white/75 border border-white/20 shadow-sm">
                      <CardContent className="p-0">
                        <LoadingOverlay stage={LOADING_STAGES[loadingStageIdx] ?? 'Processing...'} />
                      </CardContent>
                    </Card>
                  ) : (
                    <>
                      {statusMessage && <InlineMessage type={statusMessage.type} message={statusMessage.message} />}
                      {assessmentError && (
                        <InlineMessage type="error" message={assessmentError} />
                      )}

                      {/* Product Details */}
                      <Card className="backdrop-blur-md bg-white/75 border border-white/20 shadow-sm">
                        <CardHeader>
                          <CardTitle className="text-base font-semibold flex items-center gap-2">
                            <FiPackage className="w-4 h-4 text-primary" /> Product Details
                          </CardTitle>
                          <CardDescription>Define the product for your Life Cycle Assessment</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <Label htmlFor="productName">Product Name *</Label>
                              <Input id="productName" placeholder="e.g., Eco-Smart Laptop X1" value={formData.productName} onChange={(e) => updateForm('productName', e.target.value)} />
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="industry">Industry Category</Label>
                              <Select value={formData.industry} onValueChange={(val) => updateForm('industry', val)}>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select industry" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="Electronics">Electronics</SelectItem>
                                  <SelectItem value="Automotive">Automotive</SelectItem>
                                  <SelectItem value="Construction">Construction</SelectItem>
                                  <SelectItem value="Packaging">Packaging</SelectItem>
                                  <SelectItem value="Textiles">Textiles</SelectItem>
                                  <SelectItem value="Food & Beverage">Food & Beverage</SelectItem>
                                  <SelectItem value="Chemicals">Chemicals</SelectItem>
                                  <SelectItem value="Other">Other</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="description">Product Description</Label>
                            <Textarea id="description" placeholder="Describe the product, its purpose, and key materials..." value={formData.description} onChange={(e) => updateForm('description', e.target.value)} rows={3} />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="functionalUnit">Functional Unit</Label>
                            <Input id="functionalUnit" placeholder="e.g., 1 unit, 5-year lifespan" value={formData.functionalUnit} onChange={(e) => updateForm('functionalUnit', e.target.value)} />
                          </div>
                        </CardContent>
                      </Card>

                      {/* Lifecycle Stage Data */}
                      <Card className="backdrop-blur-md bg-white/75 border border-white/20 shadow-sm">
                        <CardHeader>
                          <CardTitle className="text-base font-semibold flex items-center gap-2">
                            <FiLayers className="w-4 h-4 text-primary" /> Lifecycle Stage Data
                          </CardTitle>
                          <CardDescription>Enter data for each lifecycle stage. Expand sections to fill in details.</CardDescription>
                        </CardHeader>
                        <CardContent>
                          <Accordion type="multiple" defaultValue={['raw-materials']} className="w-full">
                            {/* Raw Materials */}
                            <AccordionItem value="raw-materials">
                              <AccordionTrigger className="text-sm font-medium">
                                <div className="flex items-center gap-2">
                                  <FiPackage className="w-4 h-4 text-primary" /> Raw Materials
                                </div>
                              </AccordionTrigger>
                              <AccordionContent>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                                  <div className="space-y-2">
                                    <Label>Material Type</Label>
                                    <Input placeholder="e.g., Recycled Aluminum" value={formData.rawMaterialType} onChange={(e) => updateForm('rawMaterialType', e.target.value)} />
                                  </div>
                                  <div className="space-y-2">
                                    <Label>Weight (kg)</Label>
                                    <Input type="number" placeholder="e.g., 1.8" value={formData.rawMaterialWeight} onChange={(e) => updateForm('rawMaterialWeight', e.target.value)} />
                                  </div>
                                  <div className="space-y-2">
                                    <Label>Source Region</Label>
                                    <Input placeholder="e.g., Southeast Asia" value={formData.rawMaterialSource} onChange={(e) => updateForm('rawMaterialSource', e.target.value)} />
                                  </div>
                                </div>
                              </AccordionContent>
                            </AccordionItem>

                            {/* Manufacturing */}
                            <AccordionItem value="manufacturing">
                              <AccordionTrigger className="text-sm font-medium">
                                <div className="flex items-center gap-2">
                                  <FiSettings className="w-4 h-4 text-primary" /> Manufacturing
                                </div>
                              </AccordionTrigger>
                              <AccordionContent>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                                  <div className="space-y-2">
                                    <Label>Energy Consumption (kWh)</Label>
                                    <Input type="number" placeholder="e.g., 45" value={formData.mfgEnergy} onChange={(e) => updateForm('mfgEnergy', e.target.value)} />
                                  </div>
                                  <div className="space-y-2">
                                    <Label>Process Type</Label>
                                    <Input placeholder="e.g., SMT Assembly" value={formData.mfgProcess} onChange={(e) => updateForm('mfgProcess', e.target.value)} />
                                  </div>
                                  <div className="space-y-2">
                                    <Label>Facility Location</Label>
                                    <Input placeholder="e.g., Shenzhen, China" value={formData.mfgLocation} onChange={(e) => updateForm('mfgLocation', e.target.value)} />
                                  </div>
                                </div>
                              </AccordionContent>
                            </AccordionItem>

                            {/* Transportation */}
                            <AccordionItem value="transportation">
                              <AccordionTrigger className="text-sm font-medium">
                                <div className="flex items-center gap-2">
                                  <FiTruck className="w-4 h-4 text-primary" /> Transportation
                                </div>
                              </AccordionTrigger>
                              <AccordionContent>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                                  <div className="space-y-2">
                                    <Label>Transport Mode</Label>
                                    <Select value={formData.transportMode} onValueChange={(val) => updateForm('transportMode', val)}>
                                      <SelectTrigger>
                                        <SelectValue placeholder="Select mode" />
                                      </SelectTrigger>
                                      <SelectContent>
                                        <SelectItem value="Truck">Truck</SelectItem>
                                        <SelectItem value="Rail">Rail</SelectItem>
                                        <SelectItem value="Ship">Ship</SelectItem>
                                        <SelectItem value="Air">Air</SelectItem>
                                      </SelectContent>
                                    </Select>
                                  </div>
                                  <div className="space-y-2">
                                    <Label>Distance (km)</Label>
                                    <Input type="number" placeholder="e.g., 12000" value={formData.transportDistance} onChange={(e) => updateForm('transportDistance', e.target.value)} />
                                  </div>
                                  <div className="space-y-2">
                                    <Label>Fuel Type</Label>
                                    <Input placeholder="e.g., Heavy Fuel Oil" value={formData.transportFuel} onChange={(e) => updateForm('transportFuel', e.target.value)} />
                                  </div>
                                </div>
                              </AccordionContent>
                            </AccordionItem>

                            {/* Use Phase */}
                            <AccordionItem value="use-phase">
                              <AccordionTrigger className="text-sm font-medium">
                                <div className="flex items-center gap-2">
                                  <FiZap className="w-4 h-4 text-primary" /> Use Phase
                                </div>
                              </AccordionTrigger>
                              <AccordionContent>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                                  <div className="space-y-2">
                                    <Label>Expected Lifetime (years)</Label>
                                    <Input type="number" placeholder="e.g., 5" value={formData.useLifetime} onChange={(e) => updateForm('useLifetime', e.target.value)} />
                                  </div>
                                  <div className="space-y-2">
                                    <Label>Energy per Use (kWh)</Label>
                                    <Input type="number" step="0.001" placeholder="e.g., 0.065" value={formData.useEnergy} onChange={(e) => updateForm('useEnergy', e.target.value)} />
                                  </div>
                                  <div className="space-y-2">
                                    <Label>Usage Frequency</Label>
                                    <Input placeholder="e.g., 365 days/year, 8h/day" value={formData.useFrequency} onChange={(e) => updateForm('useFrequency', e.target.value)} />
                                  </div>
                                </div>
                              </AccordionContent>
                            </AccordionItem>

                            {/* End-of-Life */}
                            <AccordionItem value="end-of-life">
                              <AccordionTrigger className="text-sm font-medium">
                                <div className="flex items-center gap-2">
                                  <RiRecycleLine className="w-4 h-4 text-primary" /> End-of-Life
                                </div>
                              </AccordionTrigger>
                              <AccordionContent>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                                  <div className="space-y-2">
                                    <Label>Disposal Method</Label>
                                    <Select value={formData.eolMethod} onValueChange={(val) => updateForm('eolMethod', val)}>
                                      <SelectTrigger>
                                        <SelectValue placeholder="Select method" />
                                      </SelectTrigger>
                                      <SelectContent>
                                        <SelectItem value="Recycling">Recycling</SelectItem>
                                        <SelectItem value="Landfill">Landfill</SelectItem>
                                        <SelectItem value="Incineration">Incineration</SelectItem>
                                        <SelectItem value="Composting">Composting</SelectItem>
                                      </SelectContent>
                                    </Select>
                                  </div>
                                  <div className="space-y-2">
                                    <Label>Recovery Rate (%)</Label>
                                    <Input type="number" min="0" max="100" placeholder="e.g., 75" value={formData.eolRecovery} onChange={(e) => updateForm('eolRecovery', e.target.value)} />
                                  </div>
                                </div>
                              </AccordionContent>
                            </AccordionItem>
                          </Accordion>
                        </CardContent>
                      </Card>

                      {/* Comparison Section */}
                      <Card className="backdrop-blur-md bg-white/75 border border-white/20 shadow-sm">
                        <CardHeader>
                          <div className="flex items-center justify-between">
                            <div>
                              <CardTitle className="text-base font-semibold flex items-center gap-2">
                                <FiBarChart2 className="w-4 h-4 text-primary" /> Comparative Analysis
                              </CardTitle>
                              <CardDescription>Optionally compare against an alternative product</CardDescription>
                            </div>
                            <Switch checked={formData.comparisonEnabled} onCheckedChange={(val) => updateForm('comparisonEnabled', val)} />
                          </div>
                        </CardHeader>
                        {formData.comparisonEnabled && (
                          <CardContent className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <div className="space-y-2">
                                <Label>Comparison Product Name</Label>
                                <Input placeholder="e.g., Standard Laptop Y2" value={formData.comparisonName} onChange={(e) => updateForm('comparisonName', e.target.value)} />
                              </div>
                              <div className="space-y-2">
                                <Label>Material Type</Label>
                                <Input placeholder="e.g., Virgin Aluminum" value={formData.comparisonMaterial} onChange={(e) => updateForm('comparisonMaterial', e.target.value)} />
                              </div>
                            </div>
                            <div className="space-y-2">
                              <Label>Additional Details</Label>
                              <Textarea placeholder="Key differences, manufacturing process, disposal method..." value={formData.comparisonDetails} onChange={(e) => updateForm('comparisonDetails', e.target.value)} rows={3} />
                            </div>
                          </CardContent>
                        )}
                      </Card>

                      {/* Run Assessment Button */}
                      <div className="flex justify-end">
                        <Button onClick={handleRunAssessment} size="lg" className="gap-2 px-8" disabled={assessmentLoading}>
                          <RiPlantLine className="w-5 h-5" /> Run Assessment
                        </Button>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* ============ RESULTS VIEW ============ */}
              {currentView === 'results' && assessmentData && (
                <div className="space-y-6">
                  {/* Top Actions and Status */}
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <Badge variant="outline" className="text-sm font-medium px-3 py-1">{assessmentData?.overall_rating ?? 'N/A'}</Badge>
                      <span className="text-sm text-muted-foreground">{formData.productName}</span>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      {saveSuccess && <InlineMessage type="success" message="Saved!" />}
                      <Button variant="outline" onClick={handleSaveAssessment} className="gap-2" disabled={saveSuccess}>
                        <FiSave className="w-4 h-4" /> Save Assessment
                      </Button>
                      <Button onClick={handleGenerateReport} disabled={reportLoading} className="gap-2">
                        {reportLoading ? <FiLoader className="w-4 h-4 animate-spin" /> : <FiFileText className="w-4 h-4" />}
                        {reportLoading ? 'Generating...' : 'Generate PDF Report'}
                      </Button>
                    </div>
                  </div>

                  {reportError && <InlineMessage type="error" message={reportError} />}
                  {reportUrl && (
                    <Card className="backdrop-blur-md bg-emerald-50/75 border border-emerald-200 shadow-sm">
                      <CardContent className="p-4 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <FiCheck className="w-5 h-5 text-emerald-600" />
                          <span className="text-sm font-medium text-emerald-800">PDF report is ready</span>
                        </div>
                        <a href={reportUrl} target="_blank" rel="noopener noreferrer">
                          <Button variant="outline" size="sm" className="gap-2 border-emerald-300 text-emerald-700 hover:bg-emerald-100">
                            <FiDownload className="w-4 h-4" /> Download PDF
                          </Button>
                        </a>
                      </CardContent>
                    </Card>
                  )}

                  {/* Two Column Layout */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* LEFT COLUMN */}
                    <div className="space-y-6">
                      {/* Environmental Score + Carbon Totals */}
                      <Card className="backdrop-blur-md bg-white/75 border border-white/20 shadow-sm">
                        <CardHeader className="pb-2">
                          <CardTitle className="text-base font-semibold flex items-center gap-2">
                            <FiTarget className="w-4 h-4 text-primary" /> Environmental Score
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="flex items-center gap-6">
                            <div className="relative flex items-center justify-center">
                              <ScoreGauge score={assessmentData?.environmental_score ?? 0} size="lg" />
                            </div>
                            <div className="flex-1 space-y-3">
                              <div>
                                <p className="text-xs text-muted-foreground uppercase tracking-wide">Total Emissions</p>
                                <p className="text-2xl font-bold text-foreground">{(assessmentData?.carbon_footprint?.total_emissions_kg_co2e ?? 0).toFixed(1)} <span className="text-sm font-normal text-muted-foreground">kg CO2e</span></p>
                              </div>
                              <div>
                                <p className="text-xs text-muted-foreground uppercase tracking-wide">Highest Impact</p>
                                <p className="text-sm font-medium text-foreground">{assessmentData?.carbon_footprint?.highest_impact_stage ?? 'N/A'}</p>
                              </div>
                              <div>
                                <p className="text-xs text-muted-foreground uppercase tracking-wide">Overall Rating</p>
                                <Badge className="mt-0.5">{assessmentData?.overall_rating ?? 'N/A'}</Badge>
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>

                      {/* Carbon Footprint Pie Chart */}
                      <Card className="backdrop-blur-md bg-white/75 border border-white/20 shadow-sm">
                        <CardHeader className="pb-2">
                          <CardTitle className="text-base font-semibold flex items-center gap-2">
                            <FiActivity className="w-4 h-4 text-primary" /> Carbon Footprint Breakdown
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          {pieData.length > 0 ? (
                            <div className="h-72">
                              <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={55} outerRadius={95} paddingAngle={3} dataKey="value" nameKey="name" label={({ name, percentage }) => `${name} (${percentage}%)`} labelLine={true}>
                                    {pieData.map((_, idx) => (
                                      <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                                    ))}
                                  </Pie>
                                  <RechartsTooltip formatter={(value: number) => [`${value.toFixed(1)} kg CO2e`, 'Emissions']} />
                                </PieChart>
                              </ResponsiveContainer>
                            </div>
                          ) : (
                            <p className="text-sm text-muted-foreground text-center py-8">No breakdown data available</p>
                          )}
                        </CardContent>
                      </Card>

                      {/* Lifecycle Stage Detail Cards */}
                      <Card className="backdrop-blur-md bg-white/75 border border-white/20 shadow-sm">
                        <CardHeader className="pb-2">
                          <CardTitle className="text-base font-semibold flex items-center gap-2">
                            <FiLayers className="w-4 h-4 text-primary" /> Lifecycle Stage Details
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <Accordion type="multiple" className="w-full">
                            {stages.map((stage, idx) => (
                              <AccordionItem key={idx} value={`stage-${idx}`}>
                                <AccordionTrigger className="text-sm">
                                  <div className="flex items-center justify-between w-full pr-4">
                                    <span className="font-medium">{stage.stage_name ?? `Stage ${idx + 1}`}</span>
                                    <div className="flex items-center gap-3">
                                      <span className="text-xs text-muted-foreground">{(stage.percentage ?? 0)}%</span>
                                      <Badge variant="outline" className="text-xs font-mono">{(stage.emissions_kg_co2e ?? 0).toFixed(1)} kg</Badge>
                                    </div>
                                  </div>
                                </AccordionTrigger>
                                <AccordionContent>
                                  <div className="space-y-3 pt-1">
                                    <div>
                                      <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Key Sources</p>
                                      <p className="text-sm">{stage.key_sources ?? 'Not specified'}</p>
                                    </div>
                                    <div>
                                      <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Data Quality</p>
                                      <Badge variant="outline" className="text-xs">{stage.data_quality ?? 'Unknown'}</Badge>
                                    </div>
                                    <div className="w-full bg-muted rounded-full h-2">
                                      <div className="h-2 rounded-full transition-all duration-500" style={{ width: `${stage.percentage ?? 0}%`, backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }} />
                                    </div>
                                  </div>
                                </AccordionContent>
                              </AccordionItem>
                            ))}
                          </Accordion>
                          {stages.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No lifecycle stage data available</p>}
                        </CardContent>
                      </Card>

                      {/* Methodology and Assumptions */}
                      <Card className="backdrop-blur-md bg-white/75 border border-white/20 shadow-sm">
                        <CardHeader className="pb-2">
                          <CardTitle className="text-base font-semibold flex items-center gap-2">
                            <HiOutlineBeaker className="w-4 h-4 text-primary" /> Methodology & Assumptions
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div>
                            <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Methodology Notes</p>
                            <p className="text-sm">{renderMarkdown(assessmentData?.carbon_footprint?.methodology_notes ?? '')}</p>
                          </div>
                          <Separator />
                          <div>
                            <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Assumptions</p>
                            <p className="text-sm">{renderMarkdown(assessmentData?.carbon_footprint?.assumptions ?? '')}</p>
                          </div>
                        </CardContent>
                      </Card>
                    </div>

                    {/* RIGHT COLUMN */}
                    <div className="space-y-6">
                      {/* Assessment Summary */}
                      <Card className="backdrop-blur-md bg-white/75 border border-white/20 shadow-sm">
                        <CardHeader className="pb-2">
                          <CardTitle className="text-base font-semibold flex items-center gap-2">
                            <FiInfo className="w-4 h-4 text-primary" /> Assessment Summary
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="prose prose-sm max-w-none">
                            {renderMarkdown(assessmentData?.assessment_summary ?? 'No summary available.')}
                          </div>
                        </CardContent>
                      </Card>

                      {/* Compliance Status Panel */}
                      <Card className="backdrop-blur-md bg-white/75 border border-white/20 shadow-sm">
                        <CardHeader className="pb-2">
                          <CardTitle className="text-base font-semibold flex items-center gap-2">
                            <FiShield className="w-4 h-4 text-primary" /> Compliance Status
                          </CardTitle>
                          <CardDescription className="flex items-center gap-2">
                            <span>Overall: </span>
                            <Badge variant="outline" className={cn('text-xs', getStatusColor(assessmentData?.compliance?.overall_status ?? ''))}>{assessmentData?.compliance?.overall_status ?? 'Unknown'}</Badge>
                            <span className="text-xs text-muted-foreground ml-2">Score: <strong className={getScoreColor(assessmentData?.compliance?.overall_compliance_score ?? 0)}>{assessmentData?.compliance?.overall_compliance_score ?? 0}%</strong></span>
                          </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          {regulations.map((reg, idx) => (
                            <div key={idx} className="p-3 rounded-xl border bg-card/50 space-y-2">
                              <div className="flex items-center justify-between">
                                <span className="text-sm font-medium">{reg.regulation_name ?? 'Unknown'}</span>
                                <div className="flex items-center gap-2">
                                  <Badge variant="outline" className={cn('text-xs', getPriorityColor(reg.priority ?? ''))}>{reg.priority ?? '-'}</Badge>
                                  <Badge variant="outline" className={cn('text-xs', getStatusColor(reg.status ?? ''))}>{reg.status ?? 'N/A'}</Badge>
                                </div>
                              </div>
                              {reg.gaps && (
                                <div>
                                  <p className="text-xs text-muted-foreground">Gaps</p>
                                  <p className="text-xs">{reg.gaps}</p>
                                </div>
                              )}
                              {reg.required_actions && (
                                <div>
                                  <p className="text-xs text-muted-foreground">Required Actions</p>
                                  <p className="text-xs">{reg.required_actions}</p>
                                </div>
                              )}
                            </div>
                          ))}
                          {regulations.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No regulatory data available</p>}

                          {assessmentData?.compliance?.data_gaps && (
                            <div className="p-3 rounded-xl border border-amber-200 bg-amber-50/50">
                              <p className="text-xs font-medium text-amber-800 flex items-center gap-1 mb-1"><FiAlertTriangle className="w-3 h-3" /> Data Gaps</p>
                              <p className="text-xs text-amber-700">{assessmentData.compliance.data_gaps}</p>
                            </div>
                          )}

                          {assessmentData?.compliance?.summary && (
                            <div className="pt-2">
                              <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Summary</p>
                              <div className="text-sm">{renderMarkdown(assessmentData.compliance.summary)}</div>
                            </div>
                          )}
                        </CardContent>
                      </Card>

                      {/* Comparative Analysis */}
                      {productsCompared.length > 0 && (
                        <Card className="backdrop-blur-md bg-white/75 border border-white/20 shadow-sm">
                          <CardHeader className="pb-2">
                            <CardTitle className="text-base font-semibold flex items-center gap-2">
                              <FiBarChart2 className="w-4 h-4 text-primary" /> Comparative Analysis
                            </CardTitle>
                            <CardDescription>
                              Comparing: {productsCompared.join(' vs ')}
                            </CardDescription>
                          </CardHeader>
                          <CardContent className="space-y-4">
                            {/* Comparison Bar Chart */}
                            {comparisonBarData.length > 0 && productsCompared.length > 0 && (
                              <div className="h-72">
                                <ResponsiveContainer width="100%" height="100%">
                                  <BarChart data={comparisonBarData} layout="vertical">
                                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(120, 15%, 88%)" />
                                    <XAxis type="number" tick={{ fontSize: 11 }} />
                                    <YAxis type="category" dataKey="category" width={140} tick={{ fontSize: 11 }} />
                                    <RechartsTooltip />
                                    <Legend />
                                    {productsCompared.map((prod, idx) => (
                                      <Bar key={prod} dataKey={prod} fill={CHART_COLORS[idx % CHART_COLORS.length]} radius={[0, 4, 4, 0]} barSize={16} />
                                    ))}
                                  </BarChart>
                                </ResponsiveContainer>
                              </div>
                            )}

                            {/* Impact Details Table */}
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead>Category</TableHead>
                                  <TableHead>Unit</TableHead>
                                  {productsCompared.map(p => (
                                    <TableHead key={p} className="text-right">{p}</TableHead>
                                  ))}
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {impactCategories.map((cat, idx) => {
                                  const values = Array.isArray(cat.values) ? cat.values : []
                                  return (
                                    <TableRow key={idx}>
                                      <TableCell className="font-medium text-sm">{cat.category ?? ''}</TableCell>
                                      <TableCell className="text-xs text-muted-foreground">{cat.unit ?? ''}</TableCell>
                                      {productsCompared.map(prod => {
                                        const val = values.find(v => v.product === prod)
                                        return (
                                          <TableCell key={prod} className="text-right">
                                            <span className="font-mono text-sm">{val?.value ?? '-'}</span>
                                            {val?.rating && <Badge variant="outline" className={cn('ml-2 text-[10px]', getRatingColor(val.rating))}>{val.rating}</Badge>}
                                          </TableCell>
                                        )
                                      })}
                                    </TableRow>
                                  )
                                })}
                              </TableBody>
                            </Table>

                            {assessmentData?.comparative_analysis?.recommendation && (
                              <div className="p-3 rounded-xl border bg-primary/5">
                                <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Recommendation</p>
                                <div className="text-sm">{renderMarkdown(assessmentData.comparative_analysis.recommendation)}</div>
                              </div>
                            )}
                            {assessmentData?.comparative_analysis?.trade_offs && (
                              <div>
                                <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Trade-offs</p>
                                <div className="text-sm">{renderMarkdown(assessmentData.comparative_analysis.trade_offs)}</div>
                              </div>
                            )}
                            {assessmentData?.comparative_analysis?.improvement_suggestions && (
                              <div>
                                <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Improvement Suggestions</p>
                                <div className="text-sm">{renderMarkdown(assessmentData.comparative_analysis.improvement_suggestions)}</div>
                              </div>
                            )}
                          </CardContent>
                        </Card>
                      )}

                      {/* Recommendations Panel */}
                      <Card className="backdrop-blur-md bg-white/75 border border-white/20 shadow-sm">
                        <CardHeader className="pb-2">
                          <CardTitle className="text-base font-semibold flex items-center gap-2">
                            <FiAward className="w-4 h-4 text-primary" /> Recommendations
                          </CardTitle>
                          <CardDescription>Prioritized actions to improve environmental performance</CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-3">
                            {recommendations.map((rec, idx) => (
                              <div key={idx} className="flex gap-3 p-3 rounded-xl border bg-card/50">
                                <div className="flex-shrink-0 w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold">{idx + 1}</div>
                                <div className="flex-1 space-y-1.5">
                                  <div className="flex items-start justify-between gap-2">
                                    <p className="text-sm font-medium">{rec.action ?? 'Action'}</p>
                                    <Badge variant="outline" className={cn('text-xs flex-shrink-0', getPriorityColor(rec.priority ?? ''))}>{rec.priority ?? '-'}</Badge>
                                  </div>
                                  <div className="flex flex-wrap gap-3">
                                    {rec.impact_area && (
                                      <span className="text-xs text-muted-foreground"><strong>Impact:</strong> {rec.impact_area}</span>
                                    )}
                                    {rec.estimated_reduction && (
                                      <span className="text-xs text-muted-foreground"><strong>Reduction:</strong> {rec.estimated_reduction}</span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            ))}
                            {recommendations.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No recommendations available</p>}
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  </div>
                </div>
              )}

              {/* Results view with no data */}
              {currentView === 'results' && !assessmentData && (
                <EmptyState title="No results to display" description="Run a Life Cycle Assessment first to see results here." action="Start New Assessment" onAction={() => setCurrentView('input')} />
              )}

            </div>
          </ScrollArea>
        </main>
      </div>
    </TooltipProvider>
  )
}
