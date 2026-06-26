import { createServerSupabaseClient } from '@/lib/supabase-server'
import { callGroq, parseGroqJSON } from '@/lib/groq'
import { NextResponse } from 'next/server'

export async function POST(request) {
  try {
    const body = await request.json()
    const { user_id, profile, companies } = body

    if (!user_id || !profile || !companies) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    const systemPrompt = `You are a placement preparation expert for Indian engineering students. Generate a week-by-week preparation roadmap as JSON. Return ONLY a JSON array, no explanation, no markdown.

Each item in array:
{
  topic: string,
  category: "DSA"|"Aptitude"|"CoreCS"|"CompanyResearch",
  week_number: number,
  priority_score: number between 0-100,
  estimated_hours: number,
  status: "pending"
}

Rules:
- DSA topics must follow this order for beginners: Arrays, Strings, LinkedList, Stack, Queue, Trees, BST, Graphs, DP, Greedy, Backtracking
- For intermediate skip basics, start from Trees
- For strong level focus on advanced DP, Graphs, System Design
- Add aptitude topics every alternate week: Number Series, Percentages, Time-Speed-Distance, Probability, Data Interpretation
- Add Core CS based on self assessment scores (low score = higher priority)
- Add company research topics for each target company in final 2 weeks
- Distribute evenly across available weeks (${profile.available_weeks} weeks total)
- Higher priority_score = more urgent
- Create at least 3-5 items per week
- Total items should be between 30-60`

    const userMessage = `Generate a roadmap for:
- DSA Level: ${profile.dsa_level}
- Aptitude Level: ${profile.aptitude_level}
- Core CS Scores: DBMS=${profile.core_cs_scores?.DBMS}/5, OS=${profile.core_cs_scores?.OS}/5, OOP=${profile.core_cs_scores?.OOP}/5, CN=${profile.core_cs_scores?.CN}/5
- Available Weeks: ${profile.available_weeks}
- Target Companies: ${companies.map(c => `${c.company_name} (priority: ${c.priority}, type: ${c.interview_type})`).join(', ')}`

    const rawResponse = await callGroq(systemPrompt, userMessage)
    let roadmapItems

    try {
      roadmapItems = parseGroqJSON(rawResponse)
    } catch (parseError) {
      console.error('Failed to parse Groq response:', rawResponse.slice(0, 500))
      return NextResponse.json({ error: 'Failed to parse AI response' }, { status: 500 })
    }

    // Validate and sanitize items
    const validItems = roadmapItems
      .filter(item => item.topic && item.category && item.week_number)
      .map(item => ({
        user_id,
        topic: String(item.topic),
        category: ['DSA', 'Aptitude', 'CoreCS', 'CompanyResearch'].includes(item.category)
          ? item.category
          : 'DSA',
        week_number: Math.max(1, Math.min(parseInt(item.week_number) || 1, profile.available_weeks)),
        priority_score: Math.min(100, Math.max(0, parseFloat(item.priority_score) || 50)),
        estimated_hours: Math.max(0.5, Math.min(8, parseFloat(item.estimated_hours) || 2)),
        status: 'pending',
      }))

    if (validItems.length === 0) {
      return NextResponse.json({ error: 'No valid roadmap items generated' }, { status: 500 })
    }

    const supabase = await createServerSupabaseClient()

    // Delete existing roadmap for this user (in case of re-generation)
    await supabase.from('roadmap_items').delete().eq('user_id', user_id)

    // Insert new roadmap items in batches of 50
    const batchSize = 50
    for (let i = 0; i < validItems.length; i += batchSize) {
      const batch = validItems.slice(i, i + batchSize)
      const { error } = await supabase.from('roadmap_items').insert(batch)
      if (error) throw error
    }

    return NextResponse.json({
      success: true,
      count: validItems.length,
      message: `Generated ${validItems.length} roadmap items`,
    })
  } catch (error) {
    console.error('Generate roadmap error:', error)
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
