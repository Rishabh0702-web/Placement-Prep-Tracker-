'use client'

export const dynamic = 'force-dynamic'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input, Label, Select } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import { COMPANY_PRESETS } from '@/lib/utils'
import {
  Zap, ChevronRight, ChevronLeft, Building2, User, Brain,
  Search, X, Star, CheckCircle2
} from 'lucide-react'

const STEPS = [
  { id: 1, title: 'Basic Info', icon: User, desc: 'Tell us about yourself' },
  { id: 2, title: 'Target Companies', icon: Building2, desc: 'Where do you want to work?' },
  { id: 3, title: 'Self Assessment', icon: Brain, desc: 'Rate your current skills' },
]

const INTERVIEW_TYPES = ['DSA', 'HR', 'System Design']

export default function OnboardingPage() {
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [companySearch, setCompanySearch] = useState('')
  const router = useRouter()
  const supabase = createClient()

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    college: '',
    available_weeks: 8,
    // Companies
    selectedCompanies: [],
    // Self assessment
    dsa_level: 'beginner',
    aptitude_level: 'average',
    core_cs_scores: { DBMS: 3, OS: 3, OOP: 3, CN: 3 },
  })

  const updateForm = (key, value) => setFormData(prev => ({ ...prev, [key]: value }))

  const filteredCompanies = COMPANY_PRESETS.filter(c =>
    c.toLowerCase().includes(companySearch.toLowerCase()) &&
    !formData.selectedCompanies.find(sc => sc.company_name === c)
  )

  const addCompany = (companyName) => {
    if (formData.selectedCompanies.length >= 5) {
      toast.error('Maximum 5 companies allowed')
      return
    }
    updateForm('selectedCompanies', [
      ...formData.selectedCompanies,
      { company_name: companyName, priority: 2, interview_type: 'DSA' }
    ])
    setCompanySearch('')
  }

  const removeCompany = (companyName) => {
    updateForm('selectedCompanies', formData.selectedCompanies.filter(c => c.company_name !== companyName))
  }

  const updateCompanyField = (companyName, field, value) => {
    updateForm('selectedCompanies', formData.selectedCompanies.map(c =>
      c.company_name === companyName ? { ...c, [field]: value } : c
    ))
  }

  const updateCoreCS = (subject, value) => {
    updateForm('core_cs_scores', { ...formData.core_cs_scores, [subject]: parseInt(value) })
  }

  const canProceed = () => {
    if (step === 1) return formData.name.trim() && formData.college.trim()
    if (step === 2) return formData.selectedCompanies.length > 0
    return true
  }

  const handleSubmit = async () => {
    setLoading(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Not authenticated')

      // Save user profile
      const { error: profileError } = await supabase
        .from('users_profile')
        .upsert({
          id: user.id,
          name: formData.name,
          college: formData.college,
          available_weeks: formData.available_weeks,
          dsa_level: formData.dsa_level,
          aptitude_level: formData.aptitude_level,
          core_cs_scores: formData.core_cs_scores,
          onboarding_date: new Date().toISOString(),
        })

      if (profileError) throw profileError

      // Save target companies
      const { error: companiesError } = await supabase
        .from('target_companies')
        .insert(
          formData.selectedCompanies.map(c => ({
            user_id: user.id,
            company_name: c.company_name,
            priority: c.priority,
            interview_type: c.interview_type,
          }))
        )

      if (companiesError) throw companiesError

      // Generate roadmap via API
      toast.loading('Generating your personalized roadmap with AI...', { id: 'roadmap-gen' })

      const response = await fetch('/api/generate-roadmap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: user.id,
          profile: {
            name: formData.name,
            available_weeks: formData.available_weeks,
            dsa_level: formData.dsa_level,
            aptitude_level: formData.aptitude_level,
            core_cs_scores: formData.core_cs_scores,
          },
          companies: formData.selectedCompanies,
        }),
      })

      if (!response.ok) throw new Error('Failed to generate roadmap')

      toast.success('Roadmap generated! Welcome to PlacementPath ', { id: 'roadmap-gen' })
      router.push('/dashboard')
    } catch (err) {
      console.error(err)
      toast.error(err.message || 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen auth-bg flex items-center justify-center p-4">
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-rose-500/5 rounded-full blur-3xl" />
      </div>

      <div className="w-full max-w-2xl relative">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 mb-2">
            <div className="p-1.5 bg-rose-500 rounded-lg">
              <Zap className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold gradient-text">PlacementPath</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 mt-2">Set up your prep journey</h1>
          <p className="text-slate-400 text-sm mt-1">Takes about 2 minutes</p>
        </div>

        {/* Step indicator */}
        <div className="flex items-center justify-center gap-0 mb-8">
          {STEPS.map((s, i) => (
            <div key={s.id} className="flex items-center">
              <div className="flex flex-col items-center gap-1.5">
                <div className={`
                  w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all duration-300
                  ${step > s.id ? 'bg-rose-500 border-blue-600' : step === s.id ? 'bg-rose-500/20 border-rose-500' : 'bg-white border-slate-600'}
                `}>
                  {step > s.id ? (
                    <CheckCircle2 className="w-5 h-5 text-white" />
                  ) : (
                    <s.icon className={`w-4 h-4 ${step === s.id ? 'text-rose-500' : 'text-slate-400'}`} />
                  )}
                </div>
                <span className={`text-xs font-medium ${step === s.id ? 'text-rose-500' : step > s.id ? 'text-slate-400' : 'text-slate-400'}`}>
                  {s.title}
                </span>
              </div>
              {i < STEPS.length - 1 && (
                <div className={`w-20 h-0.5 mb-5 mx-1 transition-all duration-300 ${step > s.id ? 'bg-rose-500' : 'bg-slate-700'}`} />
              )}
            </div>
          ))}
        </div>

        <Card className="shadow-2xl border-slate-200 bg-white/60 backdrop-blur-xl">
          <CardContent className="p-8">
            {/* Step 1: Basic Info */}
            {step === 1 && (
              <div className="space-y-6 slide-up">
                <div>
                  <h2 className="text-xl font-semibold text-slate-900 mb-1">{STEPS[0].title}</h2>
                  <p className="text-slate-400 text-sm">{STEPS[0].desc}</p>
                </div>
                <div className="grid gap-5">
                  <div>
                    <Label htmlFor="name">Full Name</Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={e => updateForm('name', e.target.value)}
                      placeholder="Risha Agarwal"
                    />
                  </div>
                  <div>
                    <Label htmlFor="college">College / University</Label>
                    <Input
                      id="college"
                      value={formData.college}
                      onChange={e => updateForm('college', e.target.value)}
                      placeholder="IIT Bombay / VIT Vellore / ..."
                    />
                  </div>
                  <div>
                    <Label htmlFor="weeks">Available Weeks for Preparation</Label>
                    <div className="grid grid-cols-4 gap-3 mt-1.5">
                      {[4, 8, 12, 16].map(w => (
                        <button
                          key={w}
                          type="button"
                          onClick={() => updateForm('available_weeks', w)}
                          className={`
                            py-3 rounded-xl border-2 text-sm font-semibold transition-all duration-200
                            ${formData.available_weeks === w
                              ? 'bg-rose-500/20 border-rose-500 text-blue-300'
                              : 'bg-white border-slate-600 text-slate-400 hover:border-slate-500'
                            }
                          `}
                        >
                          {w} Weeks
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Step 2: Target Companies */}
            {step === 2 && (
              <div className="space-y-6 slide-up">
                <div>
                  <h2 className="text-xl font-semibold text-slate-900 mb-1">{STEPS[1].title}</h2>
                  <p className="text-slate-400 text-sm">Select up to 5 companies. Set priority (1=highest) and interview type.</p>
                </div>

                {/* Search */}
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <Input
                    value={companySearch}
                    onChange={e => setCompanySearch(e.target.value)}
                    placeholder="Search companies..."
                    className="pl-9"
                  />
                  {companySearch && filteredCompanies.length > 0 && (
                    <div className="absolute top-full mt-1 w-full bg-white border border-slate-200 rounded-xl z-10 shadow-xl overflow-hidden">
                      {filteredCompanies.slice(0, 6).map(company => (
                        <button
                          key={company}
                          onClick={() => addCompany(company)}
                          className="w-full text-left px-4 py-2.5 text-sm text-slate-400 hover:bg-slate-700 hover:text-white transition-colors flex items-center gap-2"
                        >
                          <Building2 className="w-3.5 h-3.5 text-slate-400" />
                          {company}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Quick-add chips */}
                <div>
                  <p className="text-xs text-slate-400 mb-2 uppercase tracking-wider">Popular</p>
                  <div className="flex flex-wrap gap-2">
                    {COMPANY_PRESETS.slice(0, 10)
                      .filter(c => !formData.selectedCompanies.find(sc => sc.company_name === c))
                      .map(company => (
                        <button
                          key={company}
                          onClick={() => addCompany(company)}
                          className="px-3 py-1.5 rounded-full text-xs border border-slate-600 text-slate-400 hover:border-rose-500 hover:text-rose-500 transition-all duration-200 bg-white/50"
                        >
                          + {company}
                        </button>
                      ))
                    }
                  </div>
                </div>

                {/* Selected companies */}
                {formData.selectedCompanies.length > 0 && (
                  <div className="space-y-3">
                    <p className="text-xs text-slate-400 uppercase tracking-wider">
                      Selected ({formData.selectedCompanies.length}/5)
                    </p>
                    {formData.selectedCompanies.map(company => (
                      <div
                        key={company.company_name}
                        className="bg-slate-700/40 rounded-xl p-4 border border-slate-600/50 flex items-center gap-3"
                      >
                        <div className="flex-1">
                          <p className="font-medium text-slate-900 text-sm">{company.company_name}</p>
                          <div className="flex gap-3 mt-2">
                            <div className="flex-1">
                              <p className="text-xs text-slate-400 mb-1">Priority</p>
                              <div className="flex gap-1">
                                {[1, 2, 3].map(p => (
                                  <button
                                    key={p}
                                    onClick={() => updateCompanyField(company.company_name, 'priority', p)}
                                    className={`flex items-center gap-0.5 px-2 py-1 rounded text-xs font-medium transition-all ${
                                      company.priority === p
                                        ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                                        : 'bg-slate-700 text-slate-400 border border-slate-600 hover:text-slate-400'
                                    }`}
                                  >
                                    <Star className={`w-2.5 h-2.5 ${company.priority >= p ? 'fill-current' : ''}`} />
                                    {p}
                                  </button>
                                ))}
                              </div>
                            </div>
                            <div className="flex-1">
                              <p className="text-xs text-slate-400 mb-1">Interview Type</p>
                              <Select
                                value={company.interview_type}
                                onChange={e => updateCompanyField(company.company_name, 'interview_type', e.target.value)}
                                className="py-1 text-xs"
                              >
                                {INTERVIEW_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                              </Select>
                            </div>
                          </div>
                        </div>
                        <button
                          onClick={() => removeCompany(company.company_name)}
                          className="p-1.5 text-slate-400 hover:text-red-400 transition-colors rounded-lg hover:bg-red-500/10"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Step 3: Self Assessment */}
            {step === 3 && (
              <div className="space-y-6 slide-up">
                <div>
                  <h2 className="text-xl font-semibold text-slate-900 mb-1">{STEPS[2].title}</h2>
                  <p className="text-slate-400 text-sm">Be honest — this helps us personalize your roadmap perfectly.</p>
                </div>

                {/* DSA Level */}
                <div>
                  <Label>DSA Proficiency</Label>
                  <div className="grid grid-cols-3 gap-3 mt-2">
                    {[
                      { value: 'beginner', label: 'Beginner', desc: 'Arrays, basic loops', color: 'text-red-400 border-red-500/40 bg-red-500/10' },
                      { value: 'intermediate', label: 'Intermediate', desc: 'Trees, BFS/DFS', color: 'text-amber-400 border-amber-500/40 bg-amber-500/10' },
                      { value: 'strong', label: 'Strong', desc: 'DP, Advanced Graphs', color: 'text-emerald-400 border-emerald-500/40 bg-emerald-500/10' },
                    ].map(level => (
                      <button
                        key={level.value}
                        type="button"
                        onClick={() => updateForm('dsa_level', level.value)}
                        className={`
                          p-3 rounded-xl border-2 text-left transition-all duration-200
                          ${formData.dsa_level === level.value
                            ? level.color
                            : 'border-slate-600 bg-white text-slate-400 hover:border-slate-500'
                          }
                        `}
                      >
                        <p className="font-semibold text-sm">{level.label}</p>
                        <p className="text-xs opacity-70 mt-0.5">{level.desc}</p>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Aptitude Level */}
                <div>
                  <Label>Aptitude Level</Label>
                  <div className="grid grid-cols-3 gap-3 mt-2">
                    {[
                      { value: 'weak', label: 'Weak', desc: 'Need fundamentals' },
                      { value: 'average', label: 'Average', desc: 'Basic concepts ok' },
                      { value: 'good', label: 'Good', desc: 'Confident' },
                    ].map(level => (
                      <button
                        key={level.value}
                        type="button"
                        onClick={() => updateForm('aptitude_level', level.value)}
                        className={`
                          p-3 rounded-xl border-2 text-left transition-all duration-200
                          ${formData.aptitude_level === level.value
                            ? 'border-rose-500 bg-rose-500/10 text-blue-300'
                            : 'border-slate-600 bg-white text-slate-400 hover:border-slate-500'
                          }
                        `}
                      >
                        <p className="font-semibold text-sm">{level.label}</p>
                        <p className="text-xs opacity-70 mt-0.5">{level.desc}</p>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Core CS Scores */}
                <div>
                  <Label>Core CS Subjects (rate 1–5)</Label>
                  <div className="grid grid-cols-2 gap-4 mt-2">
                    {Object.entries(formData.core_cs_scores).map(([subject, score]) => (
                      <div key={subject} className="bg-slate-700/40 rounded-xl p-4 border border-slate-600/50">
                        <div className="flex justify-between items-center mb-3">
                          <p className="text-sm font-medium text-slate-800">{subject}</p>
                          <span className={`text-sm font-bold ${
                            score <= 2 ? 'text-red-400' : score === 3 ? 'text-amber-400' : 'text-emerald-400'
                          }`}>{score}/5</span>
                        </div>
                        <div className="flex gap-1.5">
                          {[1, 2, 3, 4, 5].map(v => (
                            <button
                              key={v}
                              type="button"
                              onClick={() => updateCoreCS(subject, v)}
                              className={`flex-1 h-8 rounded-lg text-xs font-medium transition-all duration-200 border ${
                                score >= v
                                  ? 'bg-rose-500 border-rose-500 text-white'
                                  : 'bg-slate-700 border-slate-600 text-slate-400 hover:border-slate-500'
                              }`}
                            >
                              {v}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Navigation buttons */}
            <div className="flex items-center justify-between mt-8 pt-6 border-t border-slate-200">
              <Button
                variant="outline"
                onClick={() => setStep(s => s - 1)}
                disabled={step === 1}
                className="flex items-center gap-2"
              >
                <ChevronLeft className="w-4 h-4" />
                Back
              </Button>

              <span className="text-xs text-slate-400">Step {step} of {STEPS.length}</span>

              {step < STEPS.length ? (
                <Button
                  onClick={() => setStep(s => s + 1)}
                  disabled={!canProceed()}
                  className="flex items-center gap-2"
                >
                  Next
                  <ChevronRight className="w-4 h-4" />
                </Button>
              ) : (
                <Button
                  onClick={handleSubmit}
                  disabled={loading}
                  className="flex items-center gap-2 bg-gradient-to-r from-rose-500 to-rose-600 hover:from-blue-700 hover:to-purple-700 border-transparent"
                >
                  {loading ? (
                    <>
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Generating roadmap...
                    </>
                  ) : (
                    <>
                      <Zap className="w-4 h-4" />
                      Generate My Roadmap
                    </>
                  )}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
