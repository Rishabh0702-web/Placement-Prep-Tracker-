import { createServerSupabaseClient } from '@/lib/supabase-server'
import { callGroq, parseGroqJSON } from '@/lib/groq'
import { NextResponse } from 'next/server'

export async function POST(request) {
  try {
    const body = await request.json()
    const { topic, score, weak_areas, user_id } = body

    if (!user_id || !topic || score === undefined) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    const supabase = await createServerSupabaseClient()

    // Fetch current pending roadmap items for this user
    const { data: currentRoadmap, error: fetchError } = await supabase
      .from('roadmap_items')
      .select('*')
      .eq('user_id', user_id)
      .eq('status', 'pending')
      .order('week_number', { ascending: true })

    if (fetchError) throw fetchError

    if (!currentRoadmap || currentRoadmap.length === 0) {
      return NextResponse.json({ message: 'No pending roadmap items to update' })
    }

    const systemPrompt = `You are a placement prep advisor. A student just completed a mock interview.
You must adjust their roadmap priorities based on the result.
Return ONLY a JSON array of updated roadmap items. No explanation, no markdown.

Rules:
- If score < 50: increase priority_score of related topics by 20-30 points (max 100)
- If score 50-75: increase priority_score by 10 points
- If score > 75: decrease priority of this topic by 10 points, increase next topic
- Weak areas should appear as new roadmap items if not already present (add with week_number = min existing week, priority_score = 80)
- Do NOT change week_number, topic, category, estimated_hours, or status
- Only change priority_score values
- Return ALL items from the input, not just changed ones
- Each item must have: id, user_id, topic, category, week_number, priority_score, estimated_hours, status`

    const userMessage = `Interview result:
- Topic: ${topic}
- Score: ${score}/100
- Weak areas: ${Array.isArray(weak_areas) ? weak_areas.join(', ') : weak_areas || 'none'}

Current pending roadmap (${currentRoadmap.length} items):
${JSON.stringify(currentRoadmap.slice(0, 30), null, 2)}`

    const rawResponse = await callGroq(systemPrompt, userMessage)
    let updatedItems

    try {
      updatedItems = parseGroqJSON(rawResponse)
    } catch {
      // Fallback: do manual priority adjustment without AI
      updatedItems = currentRoadmap.map(item => {
        const topicMatch = item.topic.toLowerCase().includes(topic.toLowerCase()) ||
          topic.toLowerCase().includes(item.topic.toLowerCase())

        let newScore = item.priority_score
        if (topicMatch) {
          if (score < 50) newScore = Math.min(100, newScore + 25)
          else if (score < 75) newScore = Math.min(100, newScore + 10)
          else newScore = Math.max(0, newScore - 10)
        }
        return { ...item, priority_score: newScore }
      })
    }

    // Update priority scores in Supabase
    const updates = updatedItems
      .filter(item => item.id)
      .map(async (item) => {
        return supabase
          .from('roadmap_items')
          .update({ priority_score: Math.min(100, Math.max(0, item.priority_score)) })
          .eq('id', item.id)
          .eq('user_id', user_id)
      })

    await Promise.all(updates)

    // Add new items for weak areas if they were added
    const newItems = updatedItems.filter(item => !item.id && item.topic)
    if (newItems.length > 0) {
      const minWeek = Math.min(...currentRoadmap.map(i => i.week_number))
      await supabase.from('roadmap_items').insert(
        newItems.slice(0, 5).map(item => ({
          user_id,
          topic: item.topic,
          category: item.category || 'DSA',
          week_number: item.week_number || minWeek,
          priority_score: Math.min(100, item.priority_score || 80),
          estimated_hours: item.estimated_hours || 2,
          status: 'pending',
        }))
      )
    }

    return NextResponse.json({
      success: true,
      updated: updatedItems.length,
      message: 'Roadmap reprioritized based on interview result',
    })
  } catch (error) {
    console.error('Reprioritize roadmap error:', error)
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
