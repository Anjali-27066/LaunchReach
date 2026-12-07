import Database from 'better-sqlite3'
import fs from 'node:fs'
import path from 'node:path'

export function createDatabase(dbPath = process.env.DB_PATH || path.join(process.cwd(), 'launchreach.db')) {
  fs.mkdirSync(path.dirname(dbPath), { recursive: true })
  const db = new Database(dbPath)
  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS candidate_profiles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL UNIQUE,
      name TEXT, email TEXT, education TEXT, degree TEXT, experience TEXT,
      skills TEXT, programming_languages TEXT, frameworks TEXT, projects TEXT,
      certifications TEXT, interests TEXT, preferred_roles TEXT, preferred_locations TEXT,
      internship_history TEXT, resume_text TEXT, location TEXT, graduation_year TEXT,
      cgpa TEXT, ai_ml_skills TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS startups (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company_name TEXT NOT NULL,
      description TEXT,
      industry TEXT,
      website TEXT,
      headquarters TEXT,
      founded_year INTEGER,
      company_stage TEXT,
      technologies TEXT,
      hiring_page TEXT,
      demo_record INTEGER DEFAULT 1,
      source_url TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS founders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      startup_id INTEGER NOT NULL,
      founder_name TEXT,
      founder_role TEXT,
      founder_linkedin TEXT,
      founder_email TEXT,
      email_source TEXT,
      email_verification_status TEXT DEFAULT 'unavailable',
      publicly_sourced_background TEXT,
      FOREIGN KEY(startup_id) REFERENCES startups(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS saved_startups (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      startup_id INTEGER NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(user_id, startup_id),
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY(startup_id) REFERENCES startups(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS email_drafts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      startup_id INTEGER,
      template_type TEXT,
      subject TEXT,
      body TEXT,
      personalisation_reasons TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY(startup_id) REFERENCES startups(id) ON DELETE SET NULL
    );
    CREATE TABLE IF NOT EXISTS outreach_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      startup_id INTEGER,
      email_draft_id INTEGER,
      founder_name TEXT,
      email_subject TEXT,
      status TEXT DEFAULT 'Draft',
      date_sent TEXT,
      follow_up_date TEXT,
      notes TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY(startup_id) REFERENCES startups(id) ON DELETE SET NULL,
      FOREIGN KEY(email_draft_id) REFERENCES email_drafts(id) ON DELETE SET NULL
    );
    CREATE TABLE IF NOT EXISTS activity_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      activity_type TEXT,
      description TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS schema_migrations (
      migration_id TEXT PRIMARY KEY,
      applied_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_startups_industry ON startups(industry);
    CREATE INDEX IF NOT EXISTS idx_startups_stage ON startups(company_stage);
    CREATE INDEX IF NOT EXISTS idx_saved_user ON saved_startups(user_id);
    CREATE INDEX IF NOT EXISTS idx_outreach_status ON outreach_records(status);
  `)
    const draftColumns = new Set(
    db.prepare('PRAGMA table_info(email_drafts)').all().map(column => column.name)
  )

  for (const [name, type] of [
    ['founder_id', 'INTEGER'],
    ['recipient_email', 'TEXT']
  ]) {
    if (!draftColumns.has(name)) {
      db.exec(`ALTER TABLE email_drafts ADD COLUMN ${name} ${type}`)
    }
  }
    
  db.prepare(`UPDATE startups SET source_url = COALESCE(source_url, CASE WHEN website IS NULL THEN NULL ELSE website END) WHERE source_url IS NULL`).run()
  return db
}
