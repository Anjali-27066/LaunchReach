import { describe, it, expect, beforeAll } from 'vitest'
import request from 'supertest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import JSZip from 'jszip'

let app
beforeAll(async () => {
  process.env.NODE_ENV = 'test'
  process.env.DB_PATH = path.join(os.tmpdir(), `launchreach-test-${Date.now()}.db`)
  fs.mkdirSync(path.dirname(process.env.DB_PATH), { recursive:true })
  const mod = await import('./index.js')
  app = mod.app
})

describe('LaunchReach API', () => {
  it('lists seeded startups', async () => {
    const response = await request(app).get('/api/startups')
    expect(response.status).toBe(200)
    expect(response.body.data.length).toBeGreaterThanOrEqual(30)
  })
  it('retrieves and updates a profile', async () => {
    const get = await request(app).get('/api/profile')
    expect(get.status).toBe(200)
    expect(get.body.data.name).toBe('Anjali Buchanpally')
    expect(get.body.data.location).toBe('Hyderabad, Telangana')
    expect(get.body.data.email).toBe('')
    const put = await request(app).put('/api/profile').send({ graduation_year:'2027' })
    expect(put.status).toBe(200)
    expect(put.body.data.graduation_year).toBe('2027')
    await request(app).put('/api/profile').send({ graduation_year:'2026' })
    const completeStats = await request(app).get('/api/dashboard/stats')
    await request(app).put('/api/profile').send({ cgpa:'' })
    const incompleteStats = await request(app).get('/api/dashboard/stats')
    expect(incompleteStats.body.data.profile_completion).toBeLessThan(completeStats.body.data.profile_completion)
    await request(app).put('/api/profile').send({ cgpa:'8.9/10' })
  })
  it('creates and updates outreach', async () => {
    const created = await request(app).post('/api/outreach').send({ startup_id:1, founder_name:'Test Founder', status:'Draft' })
    expect(created.status).toBe(201)
    const updated = await request(app).put(`/api/outreach/${created.body.data.id}`).send({ status:'Replied', notes:'Received a response' })
    expect(updated.status).toBe(200)
    expect(updated.body.data.status).toBe('Replied')
  })
it('generates location-aware email personalisation only for matching cities', async () => {
  const darwinbox = await request(app)
    .post('/api/emails/generate')
    .send({ startup_id: 10 })

  expect(darwinbox.status).toBe(200)
  expect(darwinbox.body.data.body).toContain(
    'Darwinbox is headquartered in Hyderabad'
  )

  const razorpay = await request(app)
    .post('/api/emails/generate')
    .send({ startup_id: 1 })

  expect(razorpay.status).toBe(200)
  expect(razorpay.body.data.body).not.toContain(
    'As someone based here'
  )

  const saved = await request(app)
    .post('/api/emails')
    .send({
      startup_id: 10,
      subject: darwinbox.body.data.subject,
      body: darwinbox.body.data.body
    })

  expect(saved.status).toBe(201)
})
  it('restricts test sending to the candidate email', async () => {
    const blocked = await request(app).post('/api/emails/test-send').send({ to:'other@example.com' })
    expect(blocked.status).toBe(400)
  })
  it('supports the critical discovery-to-outreach journey', async () => {
    const search = await request(app).get('/api/startups/search').query({ search:'Postman' })
    expect(search.status).toBe(200)
    expect(search.body.data.some(startup => startup.company_name === 'Postman')).toBe(true)

    const recommendations = await request(app).get('/api/matching/recommendations')
    expect(recommendations.status).toBe(200)
    expect(recommendations.body.data.length).toBeGreaterThan(0)
    expect(recommendations.body.data[0].company_name).toBe('InVideo')
    expect(recommendations.body.data.slice(0,3).some(startup => startup.company_name === 'Yellow.ai')).toBe(true)
    expect(recommendations.body.data[0].match.location_match).toBe(false)
    expect(recommendations.body.data[0].match.explanation).toContain('AI/ML Engineer')

    const saved = await request(app).post('/api/startups/5/save').send({ user_id:1 })
    expect(saved.status).toBe(200)
    expect(saved.body.data.saved).toBe(true)

    const detail = await request(app).get('/api/startups/5')
    expect(detail.status).toBe(200)
    expect(detail.body.data.match.score).toBeGreaterThanOrEqual(0)

    const draft = await request(app).post('/api/emails').send({
      user_id:1,
      startup_id:5,
      template_type:'Developer tools opportunity',
      subject:'Developer tools opportunity: Postman',
      body:'Hello, I would like to learn about entry-level opportunities.'
    })
    expect(draft.status).toBe(201)
    const edited = await request(app).put(`/api/emails/${draft.body.data.id}`).send({
      subject:'Edited subject',
      body:'Edited body'
    })
    expect(edited.status).toBe(200)
    expect(edited.body.data.subject).toBe('Edited subject')

    const outreach = await request(app).post('/api/outreach').send({
      user_id:1,
      startup_id:5,
      email_draft_id:draft.body.data.id,
      founder_name:'Abhinav Asthana',
      email_subject:'Edited subject',
      status:'Ready to Send'
    })
    expect(outreach.status).toBe(201)
    const statusUpdate = await request(app).put(`/api/outreach/${outreach.body.data.id}`).send({
      status:'Follow-up Required',
      follow_up_date:'2026-12-20',
      notes:'Schedule follow-up'
    })
    expect(statusUpdate.status).toBe(200)
    expect(statusUpdate.body.data.status).toBe('Follow-up Required')
  })
  it('rejects invalid saves and outreach statuses', async () => {
    const missingSave = await request(app).post('/api/startups/999/save').send({})
    expect(missingSave.status).toBe(404)
    const created = await request(app).post('/api/outreach').send({ user_id:1, status:'Draft' })
    const invalidStatus = await request(app).put(`/api/outreach/${created.body.data.id}`).send({ status:'Unknown' })
    expect(invalidStatus.status).toBe(400)
  })
  it('extracts text from a DOCX resume upload', async () => {
    const zip = new JSZip()
    zip.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>')
    zip.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>')
    zip.file('word/document.xml', '<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Jane Doe</w:t></w:r></w:p><w:p><w:r><w:t>Built a React project and worked with Python</w:t></w:r></w:p><w:p><w:r><w:t>jane.doe@example.com</w:t></w:r></w:p></w:body></w:document>')
    const buffer = await zip.generateAsync({ type:'nodebuffer' })
    const uploaded = await request(app).post('/api/profile/upload-resume').attach('resume', buffer, { filename:'resume.docx', contentType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document' })
    expect(uploaded.status).toBe(200)
    expect(uploaded.body.data.skills).toContain('React')
    expect(uploaded.body.data.email).toBe('jane.doe@example.com')
  })
  it('extracts text from a PDF resume upload', async () => {
    const objects = []
    objects[1] = '<< /Type /Catalog /Pages 2 0 R >>'
    objects[2] = '<< /Type /Pages /Kids [3 0 R] /Count 1 >>'
    objects[3] = '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>'
    objects[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'
    const stream = 'BT /F1 12 Tf 72 720 Td (Jane PDF) Tj 0 -20 Td (Python React jane.pdf@example.com) Tj ET'
    objects[5] = `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`
    let pdf = '%PDF-1.4\n'
    const offsets = [0]
    for (let i = 1; i <= 5; i++) {
      offsets[i] = Buffer.byteLength(pdf)
      pdf += `${i} 0 obj\n${objects[i]}\nendobj\n`
    }
    const xref = Buffer.byteLength(pdf)
    pdf += `xref\n0 6\n0000000000 65535 f \n`
    for (let i = 1; i <= 5; i++) pdf += `${String(offsets[i]).padStart(10,'0')} 00000 n \n`
    pdf += `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`
    const uploaded = await request(app).post('/api/profile/upload-resume').attach('resume', Buffer.from(pdf), { filename:'resume.pdf', contentType:'application/pdf' })
    expect(uploaded.status).toBe(200)
    expect(uploaded.body.data.name).toContain('Jane')
    expect(uploaded.body.data.email).toBe('jane.pdf@example.com')
  })
})
