import express from 'express'
import cors from 'cors'
import multer from 'multer'
import path from 'node:path'
import fs from 'node:fs'
import dns from 'node:dns/promises'
import nodemailer from 'nodemailer'
import { fileURLToPath } from 'node:url'
import 'dotenv/config'
import { Resend } from 'resend'

import { createRequire } from 'node:module'
import { createDatabase } from './db.js'
import { seedDatabase } from './seed.js'
import { calculateMatch } from './matching.js'
dns.setServers(['1.1.1.1', '8.8.8.8'])

const require = createRequire(import.meta.url)
let pdfParse = null
let mammoth = null
try { pdfParse = require('pdf-parse') } catch {}
try { mammoth = require('mammoth') } catch {}
async function checkFounderEmail(email) {
  if (!email || typeof email !== 'string') {
    return { status: 'unavailable', reason: 'No email provided' }
  }

  const normalized = email.trim().toLowerCase()
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

  if (!emailPattern.test(normalized)) {
    return { status: 'invalid_syntax', reason: 'Invalid email format' }
  }

  const domain = normalized.split('@')[1]

  if (!/^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/i.test(domain)) {
    return { status: 'invalid_syntax', reason: 'Invalid email domain' }
  }

  try {
    const records = await dns.resolveMx(domain)
    if (!records.length) return { status: 'no_mx', reason: 'No MX records found' }
    return {
      status: 'domain_valid',
      reason: 'Domain has MX records; mailbox existence is not confirmed',
      mx: records.sort((a, b) => a.priority - b.priority).slice(0, 3).map(r => r.exchange)
    }
    } catch (err) {
    console.error('MX lookup error:', err.code, err.message)
    if (err.code === 'ENODATA' || err.code === 'ENOTFOUND') {
      return { status: 'no_mx', reason: 'No MX records found' }
    }
    return { status: 'unavailable', reason: 'DNS lookup could not be completed' }
  }
}

const app = express()
const db = createDatabase()
seedDatabase(db)
app.use(cors({
  origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',').map(v => v.trim()) : true
}))
app.use(express.json({ limit: '2mb' }))

const uploadDir = path.join(process.cwd(), 'uploads')
fs.mkdirSync(uploadDir, { recursive: true })
const upload = multer({
  dest: uploadDir,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['.pdf', '.docx']
    cb(null, allowed.includes(path.extname(file.originalname).toLowerCase()))
  }
})

const success = (res, data, status = 200) => res.status(status).json({ success: true, data })
const profileFor = (userId = 1) => db.prepare('SELECT * FROM candidate_profiles WHERE user_id = ?').get(userId)

const allowedStatuses = ['Draft','Ready to Send','Test Sent','Sent','Replied','Follow-up Required','Archived']
function validateProfile(body) {
  if (body.email !== undefined && body.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email)) {
    return 'Enter a valid email address.'
  }
  for (const field of ['name','email','education','degree','experience','skills','programming_languages','frameworks','ai_ml_skills','projects','certifications','interests','preferred_roles','preferred_locations','internship_history','location','graduation_year','cgpa']) {
    if (body[field] !== undefined && typeof body[field] !== 'string') return `${field} must be text.`
  }
  return null
}
function syncUserProfile(userId, body) {
  if (body.name !== undefined) db.prepare('UPDATE users SET name=?, updated_at=CURRENT_TIMESTAMP WHERE id=?').run(body.name, userId)
  if (body.email !== undefined) db.prepare('UPDATE users SET email=?, updated_at=CURRENT_TIMESTAMP WHERE id=?').run(body.email, userId)
}

function logActivity(userId, type, description) {
  db.prepare('INSERT INTO activity_logs (user_id,activity_type,description) VALUES (?,?,?)').run(userId, type, description)
}

app.get('/api/health', (_req, res) => success(res, { status: 'ok' }))
app.post('/api/email/verify', async (req, res) => {
  const email = req.body?.email
  const result = await checkFounderEmail(email)

  res.json({
    email: typeof email === 'string' ? email.trim() : null,
    ...result
  })
})

app.get('/api/profile', (req, res) => {
  const profile = profileFor(Number(req.query.userId || 1))
  success(res, profile)
})

app.post('/api/profile', (req, res) => {
  const validationError = validateProfile(req.body)
  if (validationError) return res.status(400).json({ success:false, error:{ message:validationError } })
  const userId = Number(req.body?.user_id || 1)
  const existing = profileFor(userId)
  const fields = ['name','email','education','degree','experience','skills','programming_languages','frameworks','ai_ml_skills','projects','certifications','interests','preferred_roles','preferred_locations','internship_history','location','graduation_year','cgpa']
  if (!existing) {
    const cols = fields.join(',')
    const placeholders = fields.map(() => '?').join(',')
    db.prepare(`INSERT INTO candidate_profiles (user_id,${cols}) VALUES (?,${placeholders})`).run(userId, ...fields.map(f => req.body[f] || ''))
  } else {
    for (const field of fields) {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) {
        db.prepare(`UPDATE candidate_profiles SET ${field} = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?`).run(req.body[field], userId)
      }
    }
  }
  syncUserProfile(userId, req.body)
  logActivity(userId, 'profile_updated', 'Candidate profile updated')
  success(res, profileFor(userId), existing ? 200 : 201)
})
app.put('/api/profile', (req, res) => {
  const validationError = validateProfile(req.body)
  if (validationError) return res.status(400).json({ success:false, error:{ message:validationError } })
  const userId = Number(req.body.user_id || 1)
  const fields = ['name','email','education','degree','experience','skills','programming_languages','frameworks','ai_ml_skills','projects','certifications','interests','preferred_roles','preferred_locations','internship_history','location','graduation_year','cgpa']
  for (const field of fields) {
    if (Object.prototype.hasOwnProperty.call(req.body, field)) {
      db.prepare(`UPDATE candidate_profiles SET ${field}=?, updated_at=CURRENT_TIMESTAMP WHERE user_id=?`).run(req.body[field], userId)
    }
  }
  syncUserProfile(userId, req.body)
  logActivity(userId, 'profile_updated', 'Candidate profile updated')
  success(res, profileFor(userId))
})

app.post('/api/profile/upload-resume', upload.single('resume'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ success:false, error:{ message:'Upload a PDF or DOCX resume' } })
    let text = ''
    const ext = path.extname(req.file.originalname).toLowerCase()
    if (ext === '.pdf' && pdfParse?.PDFParse) {
      const parser = new pdfParse.PDFParse({ data: fs.readFileSync(req.file.path) })
      try {
        const parsed = await parser.getText()
        text = parsed.text
      } finally {
        await parser.destroy()
      }
    } else if (ext === '.pdf' && typeof pdfParse === 'function') {
      text = (await pdfParse(fs.readFileSync(req.file.path))).text
    }
    if (ext === '.docx' && mammoth) text = (await mammoth.extractRawText({ path:req.file.path })).value
    fs.unlink(req.file.path, () => {})
    if (!text.trim()) return res.status(422).json({ success:false, error:{ message:'Resume text could not be extracted. Use the manual profile form.' } })
    const lower = text.toLowerCase()
    const skillNames = ['JavaScript','TypeScript','Python','Java','React','Node.js','Express.js','SQL','TensorFlow','PyTorch','Machine Learning','HTML','CSS','AWS','Docker','Kubernetes','Git']
    const skills = skillNames.filter(s => lower.includes(s.toLowerCase()))
    const lines = text.split(/\r?\n/).map(v => v.trim()).filter(Boolean)
    const email = text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0] || ''
    const extracted = {
      name: lines.find(l => l.length > 2 && l.length < 60 && /^[A-Za-z .'-]+$/.test(l)) || '',
      email,
      education: lines.find(l => /b\.?tech|bachelor|master|university|college|degree/i.test(l)) || '',
      skills: skills.join(','),
      programming_languages: skills.filter(s => ['JavaScript','TypeScript','Python','Java','HTML','CSS','SQL'].includes(s)).join(','),
      frameworks: skills.filter(s => ['React','Node.js','Express.js','TensorFlow','PyTorch'].includes(s)).join(','),
      projects: lines.filter(l => /project|built|developed|created/i.test(l)).slice(0,5).join(';'),
      experience: lines.filter(l => /intern|experience|engineer|developer/i.test(l)).slice(0,5).join(';'),
      interests: '',
      preferred_roles: '',
      preferred_locations: '',
      certifications: '',
      degree: '',
      internship_history: '',
      location: '',
      graduation_year: '',
      cgpa: '',
      ai_ml_skills: '',
      resume_text: text.slice(0,10000)
    }
    success(res, extracted)
  } catch (error) { next(error) }
})


app.get('/api/startups', (req, res) => {
  const profile = profileFor(1)
  const search = (req.query.search || '').toLowerCase()
  const industry = req.query.industry
  const location = req.query.location
  const stage = req.query.stage
  const technology = req.query.technology
  const minScore = Number(req.query.minScore || 0)

  // Fetch each startup only once
  let rows = db.prepare('SELECT * FROM startups').all()

  // Fetch founders separately and group them by startup_id
  const founderRows = db.prepare(`
    SELECT
      id,
      startup_id,
      founder_name,
      founder_role,
      founder_linkedin,
      founder_email,
      email_source,
      email_verification_status,
      publicly_sourced_background
    FROM founders
    ORDER BY id
  `).all()

  const foundersByStartup = new Map()

  for (const founder of founderRows) {
    if (!foundersByStartup.has(founder.startup_id)) {
      foundersByStartup.set(founder.startup_id, [])
    }

    foundersByStartup.get(founder.startup_id).push({
      id: founder.id,
      founder_name: founder.founder_name,
      founder_role: founder.founder_role,
      founder_linkedin: founder.founder_linkedin,
      founder_email: founder.founder_email,
      email_source: founder.email_source,
      email_verification_status: founder.email_verification_status,
      publicly_sourced_background: founder.publicly_sourced_background
    })
  }

  // Attach founder lists while preserving existing frontend fields
  rows = rows.map(startup => {
    const founders = foundersByStartup.get(startup.id) || []

    return {
      ...startup,
      founders,
      founder_count: founders.length,
      founder_name: founders[0]?.founder_name || null,
      founder_role: founders[0]?.founder_role || null,
      founder_linkedin: founders[0]?.founder_linkedin || null,
      founder_email: founders[0]?.founder_email || null,
      email_source: founders[0]?.email_source || null,
      email_verification_status:
        founders[0]?.email_verification_status || 'unavailable'
    }
  })

  const savedRows = db.prepare(
    'SELECT startup_id FROM saved_startups WHERE user_id=?'
  ).all(req.query.userId || 1)

  const savedIds = new Set(savedRows.map(row => row.startup_id))

  // Apply filters
  rows = rows.filter(s =>
    (!search || `${s.company_name} ${s.description}`.toLowerCase().includes(search)) &&
    (!industry || s.industry === industry) &&
    (!location || s.headquarters?.toLowerCase().includes(location.toLowerCase())) &&
    (!stage || s.company_stage === stage) &&
    (!technology || s.technologies?.toLowerCase().includes(technology.toLowerCase()))
  )

  // Calculate matching scores
  rows = rows.map(s => ({
    ...s,
    match: calculateMatch(profile || {}, s),
    saved: savedIds.has(s.id)
  }))

  rows = rows.filter(s => s.match.score >= minScore)

  // Sorting
  const sort = req.query.sort

  if (sort === 'recent') {
    rows.sort((a, b) => b.founded_year - a.founded_year)
  } else if (sort === 'alphabetical') {
    rows.sort((a, b) => a.company_name.localeCompare(b.company_name))
  } else {
    rows.sort((a, b) => b.match.score - a.match.score)
  }

  // Pagination limit
  if (req.query.limit) {
    rows = rows.slice(0, Number(req.query.limit))
  }

  success(res, rows)
})



app.get('/api/startups/recommended', (_req, res) => {
  const profile = profileFor(1)

  const rows = db.prepare(`
    SELECT s.*,
      (SELECT founder_name FROM founders
       WHERE startup_id = s.id ORDER BY id LIMIT 1) AS founder_name,
      (SELECT founder_role FROM founders
       WHERE startup_id = s.id ORDER BY id LIMIT 1) AS founder_role
    FROM startups s
  `).all()

  success(
    res,
    rows.map(s => ({
      ...s,
      match: calculateMatch(profile || {}, s)
    }))
    .sort((a, b) => b.match.score - a.match.score)
    .slice(0, 6)
  )
})

app.get('/api/startups/search', (req, res) => {
  const profile = profileFor(1)
  const search = (req.query.q || req.query.search || '').toLowerCase()

  let rows = db.prepare(`
    SELECT s.*,
      (SELECT founder_name FROM founders
       WHERE startup_id = s.id ORDER BY id LIMIT 1) AS founder_name,
      (SELECT founder_role FROM founders
       WHERE startup_id = s.id ORDER BY id LIMIT 1) AS founder_role
    FROM startups s
  `).all()

  if (search) {
    rows = rows.filter(s =>
      `${s.company_name} ${s.description || ''}`.toLowerCase().includes(search)
    )
  }

  success(res, rows.map(s => ({
    ...s,
    match: calculateMatch(profile || {}, s)
  })))
})


app.get('/api/startups/:id', (req, res) => {
  const startup = db.prepare(
    'SELECT * FROM startups WHERE id = ?'
  ).get(req.params.id)

  if (!startup) {
    return res.status(404).json({
      success: false,
      error: { message: 'Startup not found' }
    })
  }

  const founders = db.prepare(`
    SELECT id, founder_name, founder_role, founder_linkedin,
           founder_email, email_source, email_verification_status,
           publicly_sourced_background
    FROM founders
    WHERE startup_id = ?
    ORDER BY id
  `).all(req.params.id)

  success(res, {
    ...startup,
    founders,
    founder_count: founders.length,
    founder_name: founders[0]?.founder_name || null,
    founder_role: founders[0]?.founder_role || null,
    founder_linkedin: founders[0]?.founder_linkedin || null,
    founder_email: founders[0]?.founder_email || null,
    email_source: founders[0]?.email_source || null,
    email_verification_status:
      founders[0]?.email_verification_status || 'unavailable',
    match: calculateMatch(profileFor(1) || {}, startup)
  })
})

app.post('/api/startups/:id/save', (req, res) => {
  const userId = Number(req.body?.user_id || 1)

  const startup = db.prepare(
    'SELECT id FROM startups WHERE id=?'
  ).get(req.params.id)

  if (!startup) {
    return res.status(404).json({
      success: false,
      error: { message: 'Startup not found' }
    })
  }

  db.prepare(
    'INSERT OR IGNORE INTO saved_startups (user_id,startup_id) VALUES (?,?)'
  ).run(userId, req.params.id)

  logActivity(userId, 'startup_saved', 'Saved a startup')

  success(res, { saved: true })
})
app.delete('/api/startups/:id/save', (req,res) => {
  const startup = db.prepare('SELECT id FROM startups WHERE id=?').get(req.params.id)
  if (!startup) return res.status(404).json({ success:false, error:{ message:'Startup not found' } })
  db.prepare('DELETE FROM saved_startups WHERE user_id=? AND startup_id=?').run(req.query.userId || 1,req.params.id)
  success(res,{saved:false})
})
app.get('/api/saved', (req, res) => {
  const userId = Number(req.query.userId || 1)

  const rows = db.prepare(`
    SELECT s.*
    FROM startups s
    JOIN saved_startups ss ON ss.startup_id = s.id
    WHERE ss.user_id = ?
  `).all(userId)

  const profile = profileFor(userId)

  const results = rows.map(startup => ({
    ...startup,
    match: calculateMatch(profile || {}, startup)
  }))

  success(res, results)
})

app.get('/api/matching/recommendations', (req,res) => {
  const profile = profileFor(1)
  const rows = db.prepare(`SELECT s.*, f.founder_name,f.founder_role FROM startups s LEFT JOIN founders f ON f.startup_id=s.id`).all()
  success(res, rows.map(s => ({...s, match:calculateMatch(profile || {},s)})).sort((a,b)=>b.match.score-a.match.score).slice(0,6))
})
app.post('/api/matching/calculate', (req,res) => success(res,calculateMatch(req.body.profile || {},req.body.startup || {})))
function getSharedCityPersonalisation(candidateLocation, headquarters, companyName) {
  const getCity = value =>
    String(value || '').split(',')[0].trim().toLowerCase()

  const candidateCity = getCity(candidateLocation)
  const companyCity = getCity(headquarters)

  if (!candidateCity || !companyCity || candidateCity !== companyCity) {
    return ''
  }

  const displayCity = String(candidateLocation).split(',')[0].trim()

  return `I noticed ${companyName} is headquartered in ${displayCity}. As someone based here, I am particularly interested in the opportunity to contribute to a company in my city.`
}
function generateEmail(profile, startup, template = 'Internship inquiry') {
  const matches = calculateMatch(profile, startup)

  const candidateName = profile.name?.trim() || 'Candidate'
  const companyName = startup.company_name || 'your company'
  const industry = startup.industry || 'technology'

  // Only use a founder's name if it is actually available.
  const founderName =
    startup.founder_name &&
    !['unavailable', 'unknown', 'unverified'].includes(
      startup.founder_name.trim().toLowerCase()
    )
      ? startup.founder_name.trim()
      : ''

  const skills = (matches.matching_skills || []).slice(0, 3)

  // Use a project only when the candidate has supplied one.
  const project = profile.projects
    ? String(profile.projects)
        .split(/[,;|]/)
        .map(value => value.trim())
        .filter(Boolean)[0]
    : ''

  const subject = `${template}: Interest in opportunities at ${companyName}`

  const greeting = founderName
    ? `Hi ${founderName},`
    : 'Hello,'

  const introduction =
    candidateName === 'Candidate'
      ? `I am reaching out to express my interest in ${companyName}.`
      : `I am ${candidateName}, a Computer Science graduate interested in exploring opportunities at ${companyName}.`

  const skillsLine = skills.length
    ? `My experience with ${skills.join(', ')} has given me a foundation that I would be interested in applying and developing further.`
    : `I am interested in learning more about your team's work in ${industry}.`

  const projectLine = project
    ? `One project I have worked on is ${project}. It gave me practical experience that I would be keen to build upon.`
    : ''
    const locationLine = getSharedCityPersonalisation(
  profile.location,
  startup.headquarters,
  companyName
)

  const body = [
    greeting,
    '',
    introduction,
    '',
        skillsLine,
    projectLine,
    locationLine,
    '',
    `I would appreciate the opportunity to learn whether there are any internship or entry-level opportunities at ${companyName}. I would be happy to share my resume and discuss how my skills could contribute to your team.`,
    '',
    'Thank you for your time.',
    '',
    'Best regards,',
    candidateName
  ].filter(line => line !== null && line !== undefined).join('\n')

  return {
    subject,
    body,
  personalisation_reasons: [
  skills.length
    ? `Based on your profile skills: ${skills.join(', ')}.`
    : `Based on your interest in ${industry}.`,
  locationLine
    ? `Location relevance: ${companyName} is headquartered in ${String(profile.location).split(',')[0].trim()}.`
    : '',
  'Company and role details should be verified before sending.'
].filter(Boolean).join(' '),

  }
  
}

app.post('/api/emails/generate', (req, res) => {
  const { startup_id, founder_id, user_id = 1, template_type } = req.body

  let startup

  if (founder_id) {
    startup = db.prepare(`
      SELECT s.*, f.id AS founder_id, f.founder_name,
             f.founder_role, f.founder_email, f.founder_linkedin,
             f.email_verification_status, f.publicly_sourced_background
      FROM founders f
      JOIN startups s ON s.id = f.startup_id
      WHERE f.id = ? AND f.startup_id = ?
    `).get(founder_id, startup_id)

    if (!startup) {
      return res.status(404).json({
        success: false,
        error: { message: 'Founder not found for this startup' }
      })
    }
  } else {
    startup = db.prepare(`
      SELECT s.*, f.id AS founder_id, f.founder_name,
             f.founder_role, f.founder_email, f.founder_linkedin,
             f.email_verification_status, f.publicly_sourced_background
      FROM startups s
      LEFT JOIN founders f ON f.startup_id = s.id
      WHERE s.id = ?
      ORDER BY f.id
      LIMIT 1
    `).get(startup_id)
  }

  if (!startup) {
    return res.status(404).json({
      success: false,
      error: { message: 'Startup not found' }
    })
  }

  const generated = generateEmail(
    profileFor(user_id) || {},
    startup,
    template_type
  )

  success(res, {
    ...generated,
    startup_id: startup.id,
    founder_id: startup.founder_id || null,
    founder_name: startup.founder_name || null,
    founder_role: startup.founder_role || null,
    recipient_email: startup.founder_email || null,
    founder_linkedin: startup.founder_linkedin || null,
    email_verification_status: startup.email_verification_status || 'unavailable',
    publicly_sourced_background: startup.publicly_sourced_background || null
  })
})
app.get('/api/emails', (req, res) => {
  const drafts = db.prepare(`
    SELECT
      d.*,
      f.founder_name,
      f.founder_role,
      f.founder_email,
      f.founder_linkedin,
      f.email_source,
      f.email_verification_status,
      f.publicly_sourced_background,
      s.company_name,
      s.industry,
      s.headquarters,
      s.website,
      s.company_stage,
      s.founded_year
    FROM email_drafts d
    LEFT JOIN founders f ON f.id = d.founder_id
    LEFT JOIN startups s ON s.id = d.startup_id
    WHERE d.user_id = ?
    ORDER BY d.updated_at DESC
  `).all(req.query.userId || 1)

  success(res, drafts)
})
app.get('/api/emails/:id', (req, res) => {
  const row = db.prepare(`
    SELECT
      d.*,
      f.founder_name,
      f.founder_role,
      f.founder_email,
      f.founder_linkedin,
      f.email_source,
      f.email_verification_status,
      f.publicly_sourced_background,
      s.company_name,
      s.industry,
      s.headquarters,
      s.website,
      s.company_stage,
      s.founded_year
    FROM email_drafts d
    LEFT JOIN founders f ON f.id = d.founder_id
    LEFT JOIN startups s ON s.id = d.startup_id
    WHERE d.id = ? AND d.user_id = ?
  `).get(req.params.id, req.query.userId || 1)

  if (!row) {
    return res.status(404).json({
      success: false,
      error: { message: 'Draft not found' }
    })
  }

  success(res, row)
})
app.post('/api/emails', (req, res) => {
  const userId = req.body.user_id || 1
  const {
    startup_id,
    founder_id,
    recipient_email,
    template_type,
    subject,
    body,
    personalisation_reasons
  } = req.body
  

  if (!subject?.trim() || !body?.trim()) {
    return res.status(400).json({
      success: false,
      error: { message: 'Subject and email body are required.' }
    })
  }

  if (startup_id) {
    const startup = db.prepare(
      'SELECT id FROM startups WHERE id = ?'
    ).get(startup_id)

    if (!startup) {
      return res.status(404).json({
        success: false,
        error: { message: 'Startup not found' }
      })
    }
  }

  if (founder_id) {
    const founder = db.prepare(
      'SELECT id FROM founders WHERE id = ? AND startup_id = ?'
    ).get(founder_id, startup_id)

    if (!founder) {
      return res.status(404).json({
        success: false,
        error: { message: 'Founder not found for this startup' }
      })
    }
  }

  const result = db.prepare(`
    INSERT INTO email_drafts
      (user_id, startup_id, founder_id, recipient_email,
       template_type, subject, body, personalisation_reasons)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    userId,
    startup_id || null,
    founder_id || null,
    recipient_email || null,
    template_type || 'General',
    subject.trim(),
    body.trim(),
    personalisation_reasons || ''
  )

  logActivity(userId, 'email_draft', 'Saved an email draft')

  success(
    res,
    db.prepare('SELECT * FROM email_drafts WHERE id = ?')
      .get(result.lastInsertRowid),
    201
  )
})

app.put('/api/emails/:id',(req,res)=>{
  const row=db.prepare('SELECT * FROM email_drafts WHERE id=?').get(req.params.id)
  if(!row)return res.status(404).json({success:false,error:{message:'Draft not found'}})
  db.prepare('UPDATE email_drafts SET subject=?,body=?,template_type=?,updated_at=CURRENT_TIMESTAMP WHERE id=?')
    .run(req.body.subject??row.subject,req.body.body??row.body,req.body.template_type??row.template_type,req.params.id)
  success(res,db.prepare('SELECT * FROM email_drafts WHERE id=?').get(req.params.id))
})
app.delete('/api/emails/:id',(req,res)=>{
  db.prepare('DELETE FROM email_drafts WHERE id=?').run(req.params.id)
  success(res,{deleted:true})
})


app.post('/api/emails/test-send', async (req, res, next) => {
  try {
    const profile = profileFor(req.body.user_id || 1)

    if (
      !profile?.email ||
      typeof req.body.to !== 'string' ||
      req.body.to.trim().toLowerCase() !==
        String(profile.email).trim().toLowerCase()
    ) {
      return res.status(400).json({
        success: false,
        error: {
          message: 'Test send is restricted to the email on your candidate profile.'
        }
      })
    }

    let { subject, body } = req.body

    if ((!subject || !body) && req.body.draft_id) {
      const draft = db.prepare(
        'SELECT subject, body FROM email_drafts WHERE id=?'
      ).get(req.body.draft_id)

      subject = subject || draft?.subject
      body = body || draft?.body
    }

    if (!subject?.trim() || !body?.trim()) {
      return res.status(400).json({
        success: false,
        error: { message: 'Subject and body are required.' }
      })
    }

    if (process.env.RESEND_API_KEY) {
      const resend = new Resend(process.env.RESEND_API_KEY)

      const { data, error } = await resend.emails.send({
        from: 'LaunchReach <onboarding@resend.dev>',
        to: [profile.email],
        subject: `[TEST] ${subject}`,
        text: body
      })

      if (error) {
        return res.status(502).json({
          success: false,
          error: { message: error.message || 'Resend email failed.' }
        })
      }

      return success(res, {
        simulated: false,
        message: `Test email accepted by Resend for ${profile.email}.`,
        email_id: data?.id,
        status: 'Test Sent'
      })
    }

    const {
      SMTP_HOST,
      SMTP_PORT = '587',
      SMTP_USER,
      SMTP_PASS,
      SMTP_FROM
    } = process.env

    if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
      return res.status(503).json({
        success: false,
        error: { message: 'No email provider is configured.' }
      })
    }

    const transporter = nodemailer.createTransport({
      host: SMTP_HOST,
      port: Number(SMTP_PORT),
      secure: Number(SMTP_PORT) === 465,
      auth: { user: SMTP_USER, pass: SMTP_PASS }
    })

    await transporter.sendMail({
      from: SMTP_FROM || SMTP_USER,
      to: profile.email,
      subject: `[TEST] ${subject}`,
      text: body
    })

    return success(res, {
      simulated: false,
      message: `Test email sent to ${profile.email}.`,
      status: 'Test Sent'
    })
  } catch (error) {
    next(error)
  }
})


app.get('/api/outreach',(req,res)=>{
  let rows=db.prepare(`SELECT o.*, s.company_name FROM outreach_records o LEFT JOIN startups s ON s.id=o.startup_id WHERE o.user_id=? ORDER BY o.updated_at DESC`).all(req.query.userId || 1)
  if(req.query.status) rows=rows.filter(r=>r.status===req.query.status)
  if(req.query.search){const q=req.query.search.toLowerCase();rows=rows.filter(r=>`${r.company_name} ${r.founder_name} ${r.email_subject}`.toLowerCase().includes(q))}
  success(res,rows)
})
app.post('/api/outreach',(req,res)=>{
  const userId=req.body.user_id||1
  const status=allowedStatuses.includes(req.body.status)?req.body.status:'Draft'
  if(req.body.startup_id){
    const startup=db.prepare('SELECT id FROM startups WHERE id=?').get(req.body.startup_id)
    if(!startup)return res.status(404).json({success:false,error:{message:'Startup not found'}})
  }
  const r=db.prepare(`INSERT INTO outreach_records (user_id,startup_id,email_draft_id,founder_name,email_subject,status,follow_up_date,notes)
    VALUES (?,?,?,?,?,?,?,?)`).run(userId,req.body.startup_id||null,req.body.email_draft_id||null,req.body.founder_name||'Unverified founder',req.body.email_subject||'',status,req.body.follow_up_date||null,req.body.notes||'')
  logActivity(userId,'outreach_created','Created an outreach record')
  success(res,db.prepare('SELECT * FROM outreach_records WHERE id=?').get(r.lastInsertRowid),201)
})
app.put('/api/outreach/:id',(req,res)=>{
  const row=db.prepare('SELECT * FROM outreach_records WHERE id=?').get(req.params.id)
  if(!row)return res.status(404).json({success:false,error:{message:'Outreach record not found'}})
  if(req.body.status!==undefined&&!allowedStatuses.includes(req.body.status))return res.status(400).json({success:false,error:{message:'Invalid outreach status'}})
  const fields = [
  'status',
  'founder_name',
  'follow_up_date',
  'notes',
  'date_sent',
  'email_subject'
]
  for (const field of fields) {
  if (Object.prototype.hasOwnProperty.call(req.body, field)) {

    db.prepare(`
      UPDATE outreach_records
      SET ${field} = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(req.body[field], req.params.id)
  }
}
  success(res,db.prepare('SELECT * FROM outreach_records WHERE id=?').get(req.params.id))
})
app.delete('/api/outreach/:id',(req,res)=>{
  db.prepare('DELETE FROM outreach_records WHERE id=?').run(req.params.id)
  success(res,{deleted:true})
})

app.get('/api/dashboard/stats',(req,res)=>{
  const userId=req.query.userId||1
  const profile=profileFor(userId)
  const profileFields=['name','email','location','education','graduation_year','cgpa','skills','ai_ml_skills','projects','internship_history','interests','preferred_roles']
  const completed=profileFields.filter(f=>profile?.[f]?.trim()).length
  const recommendedCount=db.prepare('SELECT * FROM startups').all().map(startup=>calculateMatch(profile||{},startup)).filter(match=>match.score>0).length
  const stats={
    profile_completion:Math.round(completed/profileFields.length*100),
    startups_in_database:db.prepare('SELECT COUNT(*) n FROM startups').get().n,
    recommended_startups:recommendedCount,
    saved_startups:db.prepare('SELECT COUNT(*) n FROM saved_startups WHERE user_id=?').get(userId).n,
    draft_emails:db.prepare('SELECT COUNT(*) n FROM email_drafts WHERE user_id=?').get(userId).n,
    emails_sent:db.prepare(`SELECT COUNT(*) n FROM outreach_records WHERE user_id=? AND status IN ('Sent','Test Sent')`).get(userId).n,
    replies_received:db.prepare(`SELECT COUNT(*) n FROM outreach_records WHERE user_id=? AND status='Replied'`).get(userId).n
  }
  success(res,stats)
})
app.get('/api/dashboard/activity',(req,res)=>{
  const rows=db.prepare('SELECT * FROM activity_logs WHERE user_id=? ORDER BY created_at DESC LIMIT 8').all(req.query.userId||1)
  success(res,rows)
})
const distDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist')

if (fs.existsSync(path.join(distDir, 'index.html'))) {
  app.use(express.static(distDir))
  app.use((req, res, next) =>
    req.method === 'GET' && !req.path.startsWith('/api')
      ? res.sendFile(path.join(distDir, 'index.html'))
      : next()
  )
}

app.use((err, req, res, _next) => {
  console.error('API ERROR:', err.stack || err)

  if (err?.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({
      success: false,
      error: { message: 'Resume must be smaller than 5 MB' }
    })
  }

  res.status(err.status || 500).json({
    success: false,
    error: { message: err.message || 'Unexpected server error' }
  })
})

const port=process.env.PORT||3001
if(process.env.NODE_ENV!=='test')app.listen(port,()=>console.log(`LaunchReach API running on http://localhost:${port}`))
export { app, db }

db.prepare(`
  DELETE FROM activity_logs
  WHERE user_id = 1
    AND activity_type = 'welcome'
    AND description = 'Welcome to LaunchReach'
    AND id NOT IN (
      SELECT MAX(id)
      FROM activity_logs
      WHERE user_id = 1
        AND activity_type = 'welcome'
        AND description = 'Welcome to LaunchReach'
    )
`).run()

const welcomeExists = db.prepare(
  "SELECT 1 FROM activity_logs WHERE user_id=1 AND activity_type='welcome' AND description='Welcome to LaunchReach' LIMIT 1"
).get()

if (!welcomeExists) {
  db.prepare(
    "INSERT INTO activity_logs (user_id,activity_type,description) VALUES (1,'welcome','Welcome to LaunchReach')"
  ).run()
}