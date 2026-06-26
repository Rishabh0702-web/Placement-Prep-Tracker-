import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs) {
  return twMerge(clsx(inputs))
}

export function getCurrentWeek(onboardingDate) {
  if (!onboardingDate) return 1
  const start = new Date(onboardingDate)
  const now = new Date()
  const diffMs = now - start
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))
  return Math.max(1, Math.floor(diffDays / 7) + 1)
}

export function getDaysUntilPlacementSeason(availableWeeks, onboardingDate) {
  if (!onboardingDate || !availableWeeks) return null
  const start = new Date(onboardingDate)
  const endDate = new Date(start)
  endDate.setDate(endDate.getDate() + availableWeeks * 7)
  const now = new Date()
  const diffMs = endDate - now
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24))
  return Math.max(0, diffDays)
}

export function calculateReadinessScores(roadmapItems, companies) {
  const scores = {}
  companies.forEach(company => {
    const companyTopics = roadmapItems.filter(
      item => item.category === 'CompanyResearch' &&
      item.topic.toLowerCase().includes(company.company_name.toLowerCase())
    )
    const allRelevantTopics = roadmapItems.filter(
      item => item.category === 'DSA' || item.category === 'CoreCS'
    )
    const completedDSA = allRelevantTopics.filter(i => i.status === 'completed').length
    const totalDSA = allRelevantTopics.length || 1
    const companyCompleted = companyTopics.filter(i => i.status === 'completed').length
    const companyTotal = companyTopics.length || 0

    const dsaScore = (completedDSA / totalDSA) * 70
    const companyScore = companyTotal > 0 ? (companyCompleted / companyTotal) * 30 : 0
    scores[company.company_name] = Math.round(dsaScore + companyScore)
  })
  return scores
}

export const COMPANY_PRESETS = [
  'Google', 'Microsoft', 'Amazon', 'Flipkart', 'TCS',
  'Infosys', 'Wipro', 'Zoho', 'Atlassian', 'Adobe',
  'Meta', 'Apple', 'Uber', 'LinkedIn', 'Paytm',
  'PhonePe', 'Swiggy', 'Zomato', 'CRED', 'Razorpay'
]

export const CATEGORY_COLORS = {
  DSA: { bg: 'bg-blue-500/20', text: 'text-blue-400', border: 'border-blue-500/30', hex: '#3B82F6' },
  Aptitude: { bg: 'bg-amber-500/20', text: 'text-amber-400', border: 'border-amber-500/30', hex: '#F59E0B' },
  CoreCS: { bg: 'bg-emerald-500/20', text: 'text-emerald-400', border: 'border-emerald-500/30', hex: '#10B981' },
  CompanyResearch: { bg: 'bg-purple-500/20', text: 'text-purple-400', border: 'border-purple-500/30', hex: '#8B5CF6' },
}
