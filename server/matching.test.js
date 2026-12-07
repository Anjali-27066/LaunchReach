import { describe, it, expect } from 'vitest'
import { calculateMatch } from './matching.js'

describe('matching engine', () => {
  it('returns a deterministic explainable score', () => {
    const result = calculateMatch(
      { skills:'Python,React', programming_languages:'Python', interests:'AI/ML', preferred_roles:'AI/ML Engineer', preferred_locations:'Bengaluru', experience:'Built Python projects', projects:'ML classifier' },
      { industry:'AI', description:'Machine learning platform', technologies:'Python,TensorFlow', headquarters:'Bengaluru' }
    )
    expect(result.score).toBeGreaterThanOrEqual(0)
    expect(result.score).toBeLessThanOrEqual(100)
    expect(result.matching_skills).toContain('python')
    expect(result.explanation).toContain('Matching skills')
    expect(result.relevant_roles).toContain('AI/ML Engineer')
    expect(result.location_match).toBe(true)
  })

  it('does not award location points for a different city', () => {
    const result = calculateMatch(
      { location:'Hyderabad, Telangana', preferred_roles:'Software Engineer' },
      { industry:'SaaS', description:'Business software', technologies:'Java', headquarters:'Bengaluru' }
    )
    expect(result.location_match).toBe(false)
    expect(result.explanation).not.toContain('Location matches')
  })

  it('matches the candidate profile against listed startup technology and role signals', () => {
    const result = calculateMatch(
      {
        skills:'Python,Java,JavaScript,SQL,React,Node.js,Express.js,Flask,REST APIs,PostgreSQL,MySQL,Git,GitHub',
        ai_ml_skills:'Generative AI,LLMs,RAG,LangChain,LangGraph,FAISS,Hugging Face,embeddings,semantic search,scikit-learn,OCR,Streamlit',
        interests:'AI/ML,Applied AI,Software Engineering,Full-Stack Development',
        preferred_roles:'AI/ML Engineer,Applied AI Engineer,Software Engineer,Full-Stack Engineer',
        location:'Hyderabad, Telangana',
        projects:'AI Credit Underwriting System — Python, LangChain, FAISS'
      },
      { industry:'AI',description:'AI infrastructure platform',technologies:'Python,AI,Cloud',headquarters:'Bengaluru' }
    )
    expect(result.matching_skills).toContain('python')
    expect(result.relevant_roles).toContain('AI/ML Engineer')
    expect(result.relevant_roles).toContain('Applied AI Engineer')
    expect(result.location_match).toBe(false)
    expect(result.explanation).toContain('not a confirmed job opening')
  })
})
