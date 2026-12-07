export function splitValues(value = '') {
  return String(value).split(/[,;|]/).map(value => value.trim().toLowerCase()).filter(Boolean)
}

function tokens(value = '') {
  return new Set(String(value).toLowerCase().replace(/[^a-z0-9+#.]/g, ' ').split(/\s+/).filter(Boolean))
}

function tfIdfCosine(leftText, rightText) {
  const leftTokens = String(leftText).toLowerCase().replace(/[^a-z0-9+#.]/g, ' ').split(/\s+/).filter(Boolean)
  const rightTokens = String(rightText).toLowerCase().replace(/[^a-z0-9+#.]/g, ' ').split(/\s+/).filter(Boolean)
  const terms = [...new Set([...leftTokens, ...rightTokens])]
  const docs = [leftTokens, rightTokens]
  const vector = values => terms.map(term => {
    const frequency = values.filter(value => value === term).length
    const documentFrequency = docs.filter(doc => doc.includes(term)).length
    return frequency * (Math.log((docs.length + 1) / (documentFrequency + 1)) + 1)
  })
  const left = vector(leftTokens)
  const right = vector(rightTokens)
  const dot = left.reduce((sum, value, index) => sum + value * right[index], 0)
  const normLeft = Math.sqrt(left.reduce((sum, value) => sum + value * value, 0))
  const normRight = Math.sqrt(right.reduce((sum, value) => sum + value * value, 0))
  return normLeft && normRight ? dot / (normLeft * normRight) : 0
}

function candidateCity(profile) {
  return String(profile.location || '').split(',')[0].trim().toLowerCase()
}

function startupRoleSignals(startup) {
  const description = String(startup.description || '').toLowerCase()
  const industry = String(startup.industry || '').toLowerCase()
  const technologies = tokens(startup.technologies)
  const content = `${industry} ${description} ${startup.technologies || ''}`.toLowerCase()
  const ai = /\b(ai|ml|llm|nlp|ocr|rag|machine learning|artificial intelligence|computer vision|tensor(flow|flow)|pytorch|generative ai|embeddings?)\b/.test(content)
  const frontend = ['react','javascript','typescript','ejs'].some(value => technologies.has(value))
  const backend = ['node.js','express.js','flask','python','java','django','spring','go','ruby'].some(value => technologies.has(value))
  return {
    'AI/ML Engineer': ai,
    'Applied AI Engineer': ai,
    'Software Engineer': technologies.size > 0,
    'Full-Stack Engineer': frontend && backend
  }
}

function relevanceCategories(profile, startup) {
  const signals = startupRoleSignals(startup)
  const profileRoles = splitValues(profile.preferred_roles)
  const matches = []
  for (const role of profileRoles) {
    const normalized = role.toLowerCase()
    if ((normalized.includes('ai/ml') || normalized.includes('machine learning')) && signals['AI/ML Engineer']) matches.push('AI/ML Engineer')
    else if (normalized.includes('applied ai') && signals['Applied AI Engineer']) matches.push('Applied AI Engineer')
    else if (normalized.includes('software engineer') && signals['Software Engineer']) matches.push('Software Engineer')
    else if ((normalized.includes('full-stack') || normalized.includes('full stack')) && signals['Full-Stack Engineer']) matches.push('Full-Stack Engineer')
  }
  return [...new Set(matches)]
}

export function calculateMatch(profile = {}, startup = {}) {
  const candidateSkills = [...new Set([
    ...splitValues(profile.skills),
    ...splitValues(profile.programming_languages),
    ...splitValues(profile.frameworks),
    ...splitValues(profile.ai_ml_skills)
  ])]
  const startupTech = splitValues(startup.technologies)
  const matchingSkills = [...new Set(candidateSkills.filter(skill => startupTech.includes(skill)))]
  const matchingInterests = splitValues(profile.interests).filter(interest => {
    const interestTokens = interest.split(/[^a-z0-9+#.]+/).filter(Boolean)
    const startupTokens = tokens(`${startup.industry || ''} ${startup.description || ''} ${startup.technologies || ''}`)
    return interestTokens.some(token => startupTokens.has(token))
  })
  const matchingRoles = relevanceCategories(profile, startup)
  const experienceTokens = tokens(`${profile.experience || ''} ${profile.internship_history || ''} ${profile.projects || ''}`)
  const relevantTechnologies = startupTech.filter(technology => {
    const technologyTokens = technology.split(/[^a-z0-9+#.]+/).filter(Boolean)
    return technologyTokens.some(token => experienceTokens.has(token))
  })

  const candidateLocation = candidateCity(profile)
  const preferredLocations = splitValues(profile.preferred_locations)
  const startupLocation = String(startup.headquarters || '').split(',')[0].trim().toLowerCase()
  const locationMatch = Boolean(
    (candidateLocation && startupLocation && candidateLocation === startupLocation) ||
    (preferredLocations.includes('remote') && String(startup.company_stage || '').toLowerCase().includes('remote')) ||
    preferredLocations.some(location => location === startupLocation)
  )

  const skillCosine = tfIdfCosine(candidateSkills.join(' '), startupTech.join(' '))
  const skillScore = startupTech.length
    ? Math.min(1, (matchingSkills.length / startupTech.length * 0.7) + (skillCosine * 0.3))
    : 0
  const interestScore = profile.interests && splitValues(profile.interests).length
    ? matchingInterests.length / splitValues(profile.interests).length
    : 0
  const roleScore = profileRolesCount(profile) ? matchingRoles.length / profileRolesCount(profile) : 0
  const locationScore = locationMatch ? 1 : 0
  const experienceScore = startupTech.length ? relevantTechnologies.length / startupTech.length : 0
  const score = Math.round((skillScore * 0.40 + interestScore * 0.25 + roleScore * 0.20 + locationScore * 0.10 + experienceScore * 0.05) * 100)

  const explanations = []
  if (matchingSkills.length) explanations.push(`Matching skills: ${matchingSkills.slice(0, 5).join(', ')}`)
  if (matchingInterests.length) explanations.push(`Interest overlap: ${matchingInterests.slice(0, 3).join(', ')}`)
  if (matchingRoles.length) explanations.push(`Role fit inferred from listed industry and technologies: ${matchingRoles.join(', ')} (not a confirmed job opening)`)
  if (relevantTechnologies.length) explanations.push(`Project or internship technology overlap: ${relevantTechnologies.slice(0, 4).join(', ')}`)
  if (locationMatch) explanations.push(`Location matches ${candidateLocation || preferredLocations.find(location => location === startupLocation)}`)
  if (!explanations.length) explanations.push('No direct profile overlap found in the available startup data')

  return {
    score: Math.max(0, Math.min(100, score)),
    matching_skills: matchingSkills,
    matching_interests: matchingInterests,
    relevant_technologies: [...new Set(relevantTechnologies)],
    relevant_roles: matchingRoles,
    location_match: locationMatch,
    explanation: explanations.join('. ') + '.'
  }
}

function profileRolesCount(profile) {
  return splitValues(profile.preferred_roles).length
}
