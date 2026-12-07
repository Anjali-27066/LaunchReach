import { afterEach, describe, expect, it } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createDatabase } from './db.js'
import { seedDatabase } from './seed.js'

const temporaryDirectories = []

afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) {
    fs.rmSync(directory, { recursive:true, force:true })
  }
})

describe('candidate profile seed migration', () => {
  it('replaces the fictional profile and test data once, then preserves user edits across database reopen', () => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'launchreach-profile-'))
    temporaryDirectories.push(directory)
    const dbPath = path.join(directory, 'launchreach.db')
    let db = createDatabase(dbPath)

    db.prepare('INSERT INTO users (id,name,email) VALUES (1,?,?)').run('Aarav Sharma','aarav@example.com')
    db.prepare(`INSERT INTO candidate_profiles (user_id,name,email,education,experience,skills,interests,preferred_roles,preferred_locations)
      VALUES (1,'Aarav Sharma','aarav@example.com','Old fictional college','Old fictional work','Old fictional skills','Persistence Verification','Audit Intern','Bengaluru,Remote')`).run()
    const startup = db.prepare(`INSERT INTO startups (company_name,description,industry,website,headquarters,founded_year,company_stage,technologies)
      VALUES ('Demo','Demo startup','AI','https://example.test','Hyderabad',2024,'Early','Python')`).run()
    db.prepare("INSERT INTO founders (startup_id,founder_name,founder_role) VALUES (?,'Invented Founder','Founder')").run(startup.lastInsertRowid)
    db.prepare(`INSERT INTO outreach_records (user_id,startup_id,founder_name,email_subject,notes)
      VALUES (1,?,'Persistence Founder','Persistence Test','Persist across restart')`).run(startup.lastInsertRowid)
    db.close()

    db = createDatabase(dbPath)
    seedDatabase(db)
    let profile = db.prepare('SELECT * FROM candidate_profiles WHERE user_id=1').get()
    expect(profile.name).toBe('Anjali Buchanpally')
    expect(profile.email).toBe('')
    expect(profile.location).toBe('Hyderabad, Telangana')
    expect(profile.education).toBe('B.Tech Computer Science, Malla Reddy Engineering College for Women')
    expect(profile.graduation_year).toBe('2026')
    expect(profile.cgpa).toBe('8.9/10')
    expect(profile.interests).not.toContain('Persistence Verification')
    expect(db.prepare('SELECT name,email FROM users WHERE id=1').get()).toEqual({ name:'Anjali Buchanpally',email:'' })
    expect(db.prepare('SELECT COUNT(*) count FROM founders').get().count).toBe(0)
    expect(db.prepare("SELECT COUNT(*) count FROM outreach_records WHERE notes LIKE '%Persist across restart%'").get().count).toBe(0)

    db.prepare('UPDATE candidate_profiles SET location=? WHERE user_id=1').run('Secunderabad, Telangana')
    db.close()
    db = createDatabase(dbPath)
    seedDatabase(db)
    profile = db.prepare('SELECT * FROM candidate_profiles WHERE user_id=1').get()
    expect(profile.name).toBe('Anjali Buchanpally')
    expect(profile.location).toBe('Secunderabad, Telangana')
    db.close()
  })
})
