export function seedDatabase(db) {
  const migrationId = 'replace-fictional-candidate-profile-2026-12'
  const migrationApplied = db.prepare('SELECT 1 FROM schema_migrations WHERE migration_id=?').get(migrationId)
  const addUser = db.prepare('INSERT INTO users (name,email) VALUES (?,?)')
  if (!db.prepare('SELECT 1 FROM users WHERE id=1').get()) addUser.run('Anjali Buchanpally','')

  const candidate = {
    name: 'Anjali Buchanpally',
    email: '',
    education: 'B.Tech Computer Science, Malla Reddy Engineering College for Women',
    degree: 'B.Tech Computer Science',
    location: 'Hyderabad, Telangana',
    graduation_year: '2026',
    cgpa: '8.9/10',
    skills: 'Python,Java,JavaScript,SQL,React,Node.js,Express.js,Flask,REST APIs,PostgreSQL,MySQL,Git,GitHub',
    programming_languages: 'Python,Java,JavaScript,SQL',
    frameworks: 'React,Node.js,Express.js,Flask',
    ai_ml_skills: 'Generative AI,LLMs,RAG,LangChain,LangGraph,FAISS,Hugging Face,embeddings,semantic search,scikit-learn,OCR,Streamlit',
    projects: [
      'AI Credit Underwriting System — Python, Streamlit, LangChain, LangGraph, FAISS, scikit-learn and OCR',
      'AI Sales Call Assistant — Python, speech transcription, sentiment analysis, embeddings and FAISS',
      'LeadFlow CRM — Node.js, Express, Prisma, PostgreSQL and React/EJS',
      'Personal Finance Tracker — React, Flask and MySQL'
    ].join('; '),
    experience: '',
    internship_history: 'Technology Intern, Infosys Springboard, November 2024–January 2025. Worked on integration, testing and debugging for a real-time AI Sales Call Assistant.',
    certifications: '',
    interests: 'AI/ML,Applied AI,Software Engineering,Full-Stack Development',
    preferred_roles: 'AI/ML Engineer,Applied AI Engineer,Software Engineer,Full-Stack Engineer',
    preferred_locations: '',
    resume_text: ''
  }
  const profileFields = Object.keys(candidate)

  if (!migrationApplied) {
    const tx = db.transaction(() => {
      const existing = db.prepare('SELECT id FROM candidate_profiles WHERE user_id=1').get()
      if (existing) {
        db.prepare(`UPDATE candidate_profiles SET ${profileFields.map(field => `${field}=?`).join(',')}, updated_at=CURRENT_TIMESTAMP WHERE user_id=1`)
          .run(...profileFields.map(field => candidate[field]))
      } else {
        db.prepare(`INSERT INTO candidate_profiles (user_id,${profileFields.join(',')}) VALUES (1,${profileFields.map(() => '?').join(',')})`)
          .run(...profileFields.map(field => candidate[field]))
      }
      db.prepare("UPDATE users SET name=?,email='',updated_at=CURRENT_TIMESTAMP WHERE id=1").run(candidate.name)
      db.prepare('DELETE FROM founders WHERE startup_id IN (SELECT id FROM startups WHERE demo_record=1)').run()
      db.prepare("DELETE FROM outreach_records WHERE notes LIKE '%Persistence Test%' OR notes LIKE '%Persist across restart%' OR founder_name='Persistence Founder' OR email_subject='Persistence Test'").run()
      db.prepare('INSERT INTO schema_migrations (migration_id) VALUES (?)').run(migrationId)
    })
    tx()
  } else {
    const startupCount = db.prepare('SELECT COUNT(*) count FROM startups').get().count
    if (!db.prepare('SELECT 1 FROM candidate_profiles WHERE user_id=1').get()) {
      db.prepare(`INSERT INTO candidate_profiles (user_id,${profileFields.join(',')}) VALUES (1,${profileFields.map(() => '?').join(',')})`)
        .run(...profileFields.map(field => candidate[field]))
    }
    if (!startupCount) db.prepare("UPDATE users SET name=?,email='' WHERE id=1").run(candidate.name)
  }

  const startups = [
    ['Razorpay','Payments infrastructure for businesses','FinTech','https://razorpay.com','Bengaluru',2014,'Growth','React,Node.js,Java,Python','https://razorpay.com/jobs','https://razorpay.com/about'],
    ['CleverTap','Customer engagement and retention platform','SaaS','https://clevertap.com','Mumbai',2013,'Growth','Java,React,Python,Analytics','https://clevertap.com/careers','https://clevertap.com/about'],
    ['Groww','Digital investment platform','FinTech','https://groww.in','Bengaluru',2016,'Growth','React,Node.js,Java,Kotlin','https://groww.in/careers','https://groww.in/about'],
    ['InVideo','AI-assisted video creation platform','AI','https://invideo.io','Bengaluru',2017,'Growth','React,Node.js,Python,AI','https://invideo.io/careers','https://invideo.io/about'],
    ['Postman','API development and collaboration platform','Developer Tools','https://www.postman.com','Bengaluru',2014,'Growth','JavaScript,React,Node.js,Go','https://www.postman.com/company/careers','https://www.postman.com/company/about'],
    ['Leadsquared','Sales and marketing automation','SaaS','https://www.leadsquared.com','Bengaluru',2011,'Growth','JavaScript,Java,Python,React','https://www.leadsquared.com/careers','https://www.leadsquared.com/about'],
    ['Mosaic Wellness','Digital-first wellness platform','HealthTech','https://mosaicwellness.in','Mumbai',2019,'Growth','React,Node.js,Python,Data','https://mosaicwellness.in/careers','https://mosaicwellness.in'],
    ['Unacademy','Digital learning platform','EdTech','https://unacademy.com','Bengaluru',2015,'Growth','React,Java,Python,Kotlin','https://unacademy.com/careers','https://unacademy.com/about'],
    ['Peppertype','AI content generation','AI','https://www.peppertype.ai','Gurugram',2018,'Acquired','React,Python,NLP','https://www.peppertype.ai/careers','https://www.peppertype.ai'],
    ['Darwinbox','Cloud HRMS platform','Enterprise Software','https://darwinbox.com','Hyderabad',2015,'Growth','React,Java,Node.js,SQL','https://darwinbox.com/careers','https://darwinbox.com'],
    ['Khatabook','Digital bookkeeping for small businesses','FinTech','https://khatabook.com','Bengaluru',2018,'Growth','React,Python,Java,Android','https://khatabook.com/careers','https://khatabook.com'],
    ['Open','Business banking platform','FinTech','https://open.money','Bengaluru',2017,'Growth','React,Node.js,Java,Python','https://open.money/careers','https://open.money'],
    ['BrowserStack','Browser testing infrastructure','Developer Tools','https://www.browserstack.com','Mumbai',2011,'Growth','JavaScript,Python,Java,DevOps','https://www.browserstack.com/company/careers','https://www.browserstack.com/about'],
    ['Freshworks','Customer engagement software','SaaS','https://www.freshworks.com','Chennai',2010,'Public','React,JavaScript,Python,Java','https://www.freshworks.com/company/careers','https://www.freshworks.com/company/about'],
    ['Fractal','Enterprise AI and analytics','AI','https://fractal.ai','Mumbai',2000,'Growth','Python,TensorFlow,SQL,Cloud','https://fractal.ai/careers','https://fractal.ai'],
    ['Navi','Financial services platform','FinTech','https://navi.com','Bengaluru',2018,'Growth','React,Java,Kotlin,Python','https://navi.com/careers','https://navi.com'],
    ['Druva','Cloud data protection','Enterprise Software','https://www.druva.com','Pune',2008,'Growth','Python,Java,Go,AWS','https://www.druva.com/careers','https://www.druva.com/about'],
    ['Mindtickle','Sales readiness platform','SaaS','https://www.mindtickle.com','Pune',2011,'Growth','React,Java,Python,Node.js','https://www.mindtickle.com/careers','https://www.mindtickle.com/about'],
    ['Classplus','Software for coaching institutes','EdTech','https://classplusapp.com','Noida',2018,'Growth','React,Node.js,Java,Android','https://classplusapp.com/careers','https://classplusapp.com'],
    ['Teachmint','Integrated teaching platform','EdTech','https://teachmint.com','Bengaluru',2020,'Growth','React,Node.js,Python,Android','https://teachmint.com/careers','https://teachmint.com'],
    ['Neysa','AI infrastructure platform','AI','https://neysa.ai','Mumbai',2023,'Early','Python,AI,Cloud,Kubernetes','https://neysa.ai/careers','https://neysa.ai'],
    ['SigTuple','AI-powered diagnostics','HealthTech','https://sigtuple.com','Bengaluru',2015,'Growth','Python,AI,Computer Vision','https://sigtuple.com/careers','https://sigtuple.com'],
    ['Qure.ai','AI-assisted medical imaging','HealthTech','https://www.qure.ai','Mumbai',2016,'Growth','Python,TensorFlow,Computer Vision','https://www.qure.ai/careers','https://www.qure.ai/about'],
    ['Yellow.ai','Conversational AI platform','AI','https://yellow.ai','Bengaluru',2016,'Growth','Python,Node.js,React,NLP','https://yellow.ai/careers','https://yellow.ai'],
    ['Zepto','Quick-commerce platform','Enterprise Software','https://www.zeptonow.com','Mumbai',2021,'Growth','React,Node.js,Python,Go','https://www.zeptonow.com/careers','https://www.zeptonow.com'],
    ['Juspay','Payments infrastructure','FinTech','https://juspay.in','Bengaluru',2012,'Growth','Haskell,React,JavaScript,Python','https://juspay.in/careers','https://juspay.in'],
    ['Trellis','Developer-focused cloud platform','Developer Tools','https://trellis.com','Bengaluru',2021,'Early','TypeScript,Go,React,Cloud','https://trellis.com/careers','https://trellis.com'],
    ['Pixxel','Space imaging analytics','AI','https://www.pixxel.space','Bengaluru',2019,'Growth','Python,Computer Vision,Cloud','https://www.pixxel.space/careers','https://www.pixxel.space'],
    ['Sarvam AI','Indian language AI models','AI','https://www.sarvam.ai','Bengaluru',2023,'Early','Python,PyTorch,NLP,Cloud','https://www.sarvam.ai/careers','https://www.sarvam.ai'],
    ['DhiWise','Low-code app development','Developer Tools','https://www.dhiwise.com','Surat',2021,'Growth','React,Node.js,TypeScript,Flutter','https://www.dhiwise.com/careers','https://www.dhiwise.com']
  ]
    const founderMigrationId = 'seed-verified-founders-2026-12'

  const founderMigrationApplied = db.prepare(
    'SELECT 1 FROM schema_migrations WHERE migration_id=?'
  ).get(founderMigrationId)

  if (!founderMigrationApplied) {
    const founderRecords = [
      ['Sarvam AI', 'Dr. Vivek Raghavan', 'Co-founder', 'https://www.sarvam.ai/about-us'],
      ['Sarvam AI', 'Dr. Pratyush Kumar', 'Co-founder', 'https://www.sarvam.ai/about-us'],
      ['Darwinbox', 'Chaitanya Peddi', 'Co-founder', 'https://darwinbox.com/en-us/about-us/our-story'],
      ['Darwinbox', 'Jayant Paleti', 'Co-founder', 'https://darwinbox.com/en-us/about-us/our-story'],
      ['Darwinbox', 'Rohit Chennamaneni', 'Co-founder', 'https://darwinbox.com/en-us/about-us/our-story'],
      ['InVideo', 'Sanket Shah', 'Founder and CEO', 'https://councils.forbes.com/profile/Sanket-Shah-CEO-InVideo-Innovation-Pte-Ltd/883e2fca-888c-4635-8df9-8c074d74409d']
    ]

    const insertFounder = db.prepare(`
      INSERT INTO founders (
        startup_id,
        founder_name,
        founder_role,
        founder_email,
        email_source,
        email_verification_status,
        publicly_sourced_background
      )
      VALUES (?, ?, ?, NULL, NULL, 'unavailable', ?)
    `)

    const tx = db.transaction(() => {
      for (const [company, name, role, source] of founderRecords) {
        const startup = db.prepare(
          'SELECT id FROM startups WHERE company_name=?'
        ).get(company)

        if (!startup) continue

        const exists = db.prepare(
          'SELECT 1 FROM founders WHERE startup_id=? AND founder_name=?'
        ).get(startup.id, name)

        if (!exists) {
          insertFounder.run(startup.id, name, role, `Public source: ${source}`)
        }
      }

      db.prepare(
        'INSERT INTO schema_migrations (migration_id) VALUES (?)'
      ).run(founderMigrationId)
    })

    tx()
  }

  
if (!db.prepare('SELECT COUNT(*) count FROM startups').get().count) {
  const insertStartup = db.prepare(`
    INSERT INTO startups
      (company_name, description, industry, website, headquarters,
       founded_year, company_stage, technologies, hiring_page, source_url,
       demo_record)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)

  const tx = db.transaction(() => {
    for (const s of startups) {
      insertStartup.run(...s, 1)
    }
  })

  tx()
}

  const founderUpdateId = 'add-researched-founders-batch-1-2026-12'

  const founderUpdateApplied = db.prepare(
    'SELECT 1 FROM schema_migrations WHERE migration_id=?'
  ).get(founderUpdateId)

  if (!founderUpdateApplied) {
    const founderRecords = [
      ['Razorpay', 'Harshil Mathur', 'CEO and Co-founder',
        'https://razorpay.com/newsroom/leadership-team/'],
      ['Razorpay', 'Shashank Kumar', 'MD and Co-founder',
        'https://razorpay.com/newsroom/leadership-team/'],

      ['Groww', 'Lalit Keshre', 'Co-founder and CEO',
        'https://groww.in/investor-relations/our-story'],
      ['Groww', 'Harsh Jain', 'Co-founder and COO',
        'https://groww.in/investor-relations/our-story'],
      ['Groww', 'Neeraj Singh', 'Co-founder and CTO',
        'https://groww.in/investor-relations/our-story'],
      ['Groww', 'Ishan Bansal', 'Co-founder and CFO',
        'https://groww.in/investor-relations/our-story']
    ]

    const insertFounder = db.prepare(`
      INSERT INTO founders (
        startup_id, founder_name, founder_role, founder_email,
        email_source, email_verification_status, publicly_sourced_background
      ) VALUES (?, ?, ?, NULL, NULL, 'unavailable', ?)
    `)

    const tx = db.transaction(() => {
      // Remove the previously unconfirmed Darwinbox entry
      db.prepare(`
        DELETE FROM founders
        WHERE founder_name = 'Vineet Singh'
          AND startup_id = (
            SELECT id FROM startups WHERE company_name = 'Darwinbox'
          )
      `).run()

      for (const [company, name, role, source] of founderRecords) {
        const startup = db.prepare(
          'SELECT id FROM startups WHERE company_name=?'
        ).get(company)

        if (!startup) continue

        const exists = db.prepare(
          'SELECT 1 FROM founders WHERE startup_id=? AND founder_name=?'
        ).get(startup.id, name)

        if (!exists) {
          insertFounder.run(
            startup.id,
            name,
            role,
            `Public source: ${source}`
          )
        }
      }

      db.prepare(
        'INSERT INTO schema_migrations (migration_id) VALUES (?)'
      ).run(founderUpdateId)
    })

    tx()
  }


  const founderBatch2Id = 'add-researched-founders-batch-2-2026-12'

  if (!db.prepare(
    'SELECT 1 FROM schema_migrations WHERE migration_id=?'
  ).get(founderBatch2Id)) {
    const founderRecords = [
      ['CleverTap', 'Sunil Thomas', 'Co-founder and CEO', 'https://clevertap.com/about-us/'],
      ['CleverTap', 'Anand Jain', 'Co-founder and CMO', 'https://clevertap.com/about-us/'],
      ['CleverTap', 'Suresh Kondamudi', 'Co-founder and CTO', 'https://clevertap.com/about-us/'],
      ['Leadsquared', 'Nilesh Patel', 'Co-founder and CEO', 'https://www.leadsquared.com/our-story/'],
      ['Leadsquared', 'Prashant Singh', 'Co-founder and COO', 'https://www.leadsquared.com/our-story/'],
      ['BrowserStack', 'Ritesh Arora', 'Co-founder and CEO', 'https://www.browserstack.com/company'],
      ['BrowserStack', 'Nakul Aggarwal', 'Co-founder and CTO', 'https://www.browserstack.com/company'],
      ['Zepto', 'Aadit Palicha', 'Co-founder and CEO', 'https://investors.zepto.com/governance'],
      ['Zepto', 'Kaivalya Vohra', 'Co-founder', 'https://investors.zepto.com/governance']
    ]

    const insertFounder = db.prepare(`
      INSERT INTO founders (
        startup_id, founder_name, founder_role, founder_email,
        email_source, email_verification_status, publicly_sourced_background
      ) VALUES (?, ?, ?, NULL, NULL, 'unavailable', ?)
    `)

    const tx = db.transaction(() => {
      for (const [company, name, role, source] of founderRecords) {
        const startup = db.prepare(
          'SELECT id FROM startups WHERE company_name=?'
        ).get(company)

        if (!startup) continue

        const exists = db.prepare(
          'SELECT 1 FROM founders WHERE startup_id=? AND founder_name=?'
        ).get(startup.id, name)

        if (!exists) {
          insertFounder.run(
            startup.id, name, role, `Public source: ${source}`
          )
        }
      }

      db.prepare(
        'INSERT INTO schema_migrations (migration_id) VALUES (?)'
      ).run(founderBatch2Id)
    })

    tx()
  }

 const razorpayEmailResearchId = 'razorpay-founder-email-research-2026-12'

if (!db.prepare(
  'SELECT 1 FROM schema_migrations WHERE migration_id=?'
).get(razorpayEmailResearchId)) {

  const tx = db.transaction(() => {
    db.prepare(`
      UPDATE founders
      SET founder_email = ?,
          email_source = ?,
          email_verification_status = 'unverified'
      WHERE founder_name = 'Harshil Mathur'
        AND startup_id = (
          SELECT id FROM startups WHERE company_name = 'Razorpay'
        )
    `).run(
      'harshil@razorpay.com',
      'Public WHOIS admin/technical contact listing: https://who.is/whois/razorpay.com. Mailbox deliverability and founder ownership not verified.'
    )

    db.prepare(
      'INSERT INTO schema_migrations (migration_id) VALUES (?)'
    ).run(razorpayEmailResearchId)
  })

  tx()
}
  


  // Mark selected startup records as researched
  const researchedStartupMigrationId = 'mark-researched-startups-v2-2026-12'

  const researchedStartupMigrationApplied = db.prepare(
    'SELECT 1 FROM schema_migrations WHERE migration_id=?'
  ).get(researchedStartupMigrationId)

  if (!researchedStartupMigrationApplied) {
    const researchedCompanies = [
      'Razorpay',
      'CleverTap',
      'Groww',
      'InVideo',
      'Darwinbox',
      'BrowserStack',
      'Zepto',
      'Sarvam AI',
      'LeadSquared'
    ]

    const markResearched = db.prepare(`
      UPDATE startups
      SET demo_record = 0,
          updated_at = CURRENT_TIMESTAMP
      WHERE company_name = ?
    `)

    const tx = db.transaction(() => {
      for (const company of researchedCompanies) {
        markResearched.run(company)
      }

      db.prepare(
        'INSERT INTO schema_migrations (migration_id) VALUES (?)'
      ).run(researchedStartupMigrationId)
    })

    tx()
  }

  // Add additional founder records
  const founderBatch2MigrationId =
    'add-researched-founders-batch-2-v2-2026-12'

  const founderBatch2Applied = db.prepare(
    'SELECT 1 FROM schema_migrations WHERE migration_id=?'
  ).get(founderBatch2MigrationId)

  if (!founderBatch2Applied) {
    const founderRecordsBatch2 = [
      ['Postman', 'Abhinav Asthana', 'Co-founder'],
      ['Postman', 'Ankit Sobti', 'Co-founder'],
      ['Postman', 'Abhijit Kane', 'Co-founder'],

      ['Mosaic Wellness', 'Dhyanesh Shah', 'Co-founder'],
      ['Mosaic Wellness', 'Revant Bhate', 'Co-founder'],

      ['Unacademy', 'Gaurav Munjal', 'Co-founder'],
      ['Unacademy', 'Roman Saini', 'Co-founder'],
      ['Unacademy', 'Hemesh Singh', 'Co-founder'],

      ['Khatabook', 'Ravish Naresh', 'Co-founder'],
      ['Khatabook', 'Saurabh Jain', 'Co-founder'],

      ['Open', 'Anish Achuthan', 'Co-founder'],
      ['Open', 'Mabel Chacko', 'Co-founder'],
      ['Open', 'Ajeesh Achuthan', 'Co-founder'],
      ['Open', 'Deena Jacob', 'Co-founder'],

      ['Freshworks', 'Girish Mathrubootham', 'Founder'],
      ['Freshworks', 'Shan Krishnasamy', 'Co-founder'],

      ['Fractal', 'Srikanth Velamakanni', 'Co-founder'],
      ['Fractal', 'Pranay Agrawal', 'Co-founder'],

      ['Navi', 'Sachin Bansal', 'Co-founder'],
      ['Navi', 'Ankit Agarwal', 'Co-founder'],

      ['Druva', 'Jaspreet Singh', 'Founder and CEO'],
      ['Druva', 'Milind Borate', 'Co-founder'],
      ['Druva', 'Ramani Kothandaraman', 'Co-founder'],

      ['Mindtickle', 'Krishna Depura', 'Co-founder'],
      ['Mindtickle', 'Deepak Diwakar', 'Co-founder'],
      ['Mindtickle', 'Nishant Mungali', 'Co-founder'],

      ['Classplus', 'Mukul Rustagi', 'Co-founder'],
      ['Classplus', 'Bhaswat Agarwal', 'Co-founder'],

      ['Teachmint', 'Mihir Gupta', 'Co-founder'],
      ['Teachmint', 'Angad Singh', 'Co-founder'],

      ['Neysa', 'Sharad Sanghi', 'Founder and CEO'],

      ['SigTuple', 'Tathagato Rai Dastidar', 'Co-founder'],
      ['SigTuple', 'Rohit Kumar Pandey', 'Co-founder'],
      ['SigTuple', 'Apurv Anand', 'Co-founder'],

      ['Qure.ai', 'Prashant Warier', 'Co-founder'],

      ['Yellow.ai', 'Raghu Ravinutala', 'Co-founder'],
      ['Yellow.ai', 'Jaya Kishore Reddy', 'Co-founder'],
      ['Yellow.ai', 'Rashid Khan', 'Co-founder'],

      ['Juspay', 'Vimal Kumar', 'Co-founder'],
      ['Juspay', 'Sheetal Lalwani', 'Co-founder'],

      ['Pixxel', 'Awais Ahmed', 'Co-founder'],
      ['Pixxel', 'Kshitij Khandelwal', 'Co-founder'],

      ['DhiWise', 'Vishal Virani', 'Co-founder'],
      ['DhiWise', 'Rahul Shingala', 'Co-founder']
    ]

    const findStartup = db.prepare(
      'SELECT id FROM startups WHERE company_name = ?'
    )

    const insertFounder = db.prepare(`
      INSERT INTO founders (
        startup_id,
        founder_name,
        founder_role,
        email_verification_status
      )
      SELECT ?, ?, ?, 'unavailable'
      WHERE NOT EXISTS (
        SELECT 1 FROM founders
        WHERE startup_id = ? AND founder_name = ?
      )
    `)

    const tx = db.transaction(() => {
      for (const [company, name, role] of founderRecordsBatch2) {
        const startup = findStartup.get(company)

        if (!startup) continue

        insertFounder.run(
          startup.id,
          name,
          role,
          startup.id,
          name
        )
      }

      db.prepare(
        'INSERT INTO schema_migrations (migration_id) VALUES (?)'
      ).run(founderBatch2MigrationId)
    })

    tx()
  }

const founderResearchRefreshId = 'founder-research-refresh-2026-12'

if (!db.prepare(
  'SELECT 1 FROM schema_migrations WHERE migration_id = ?'
).get(founderResearchRefreshId)) {
  const tx = db.transaction(() => {
    
const getStartupId = (companyName) => {
  const startup = db.prepare(
    'SELECT id FROM startups WHERE company_name = ?'
  ).get(companyName)

  return startup?.id ?? null
}

const addFounderIfMissing = (
  companyName,
  founderName,
  founderRole,
  source
) => {
  const startupId = getStartupId(companyName)

  // Smaller test databases may not contain this startup.
  if (!startupId) return

  const existing = db.prepare(`
    SELECT id FROM founders
    WHERE startup_id = ? AND founder_name = ?
  `).get(startupId, founderName)

  if (!existing) {
    db.prepare(`
      INSERT INTO founders (
        startup_id,
        founder_name,
        founder_role,
        email_verification_status,
        publicly_sourced_background
      ) VALUES (?, ?, ?, 'unavailable', ?)
    `).run(startupId, founderName, founderRole, source)
  }
}

const addEmailLead = (
  companyName,
  founderName,
  email,
  source
) => {
  const startupId = getStartupId(companyName)

  // Skip if this startup is not present in this database.
  if (!startupId) return

  const founder = db.prepare(`
    SELECT id FROM founders
    WHERE startup_id = ? AND founder_name = ?
  `).get(startupId, founderName)

  // Skip if this founder is not present.
  if (!founder) return

  db.prepare(`
    UPDATE founders
    SET founder_email = ?,
        email_source = ?,
        email_verification_status = 'unverified'
    WHERE id = ?
  `).run(email, source, founder.id)
}


    // Additional founders confirmed through company sources.
    addFounderIfMissing(
      'Darwinbox',
      'Vineet Singh',
      'Co-Founder',
      'Official Darwinbox founders page: https://darwinbox.com/en-us/about-us/our-story'
    )

    addFounderIfMissing(
      'Neysa',
      'Anindya Das',
      'Co-Founder',
      'Official Neysa about page: https://neysa.ai/about-us/'
    )

    // Publicly published founder email leads.
    addEmailLead(
      'Darwinbox',
      'Jayant Paleti',
      'jayant@darwinbox.com',
      'Direct invitation from Jayant Paleti in his Darwinbox blog: https://darwinbox.com/blog/the-darwinbox-story-why-are-we'
    )

    addEmailLead(
      'Freshworks',
      'Girish Mathrubootham',
      'girish@freshworks.com',
      'Email address stated by Girish in a DealMakers interview: https://startupfundraising.com/library/articles/girish-mathrubootham'
    )

    addEmailLead(
      'Razorpay',
      'Shashank Kumar',
      'shashank@razorpay.com',
      'Published on Shashank Kumar personal website: https://shashankkr.com/'
    )

    addEmailLead(
      'Qure.ai',
      'Prashant Warier',
      'prashant.warier@qure.ai',
      'Government of India UGC Bharat Innovates delegate directory: https://www.ugc.gov.in/pdfnews/9774173_Bharat-Innovates-2026.pdf#page=143'
    )

    // Mosaic Wellness: publicly shared business contact addresses.
    addEmailLead(
      'Mosaic Wellness',
      'Revant Bhate',
      'revant@mosaicwellness.in',
      'Publicly shared in a former employee appreciation post: https://admocktails.beehiiv.com/p/start-mocktail'
    )

    addEmailLead(
      'Mosaic Wellness',
      'Dhyanesh Shah',
      'dhyanesh@mosaicwellness.in',
      'Publicly shared in a former employee appreciation post: https://admocktails.beehiiv.com/p/start-mocktail'
    )

    // Mindtickle: third-party directory leads, not independently verified.
    addEmailLead(
      'Mindtickle',
      'Krishna Depura',
      'krishna.gopal-depura@mindtickle.com',
      'Third-party One21 organization directory: https://snapshot.one21.ai/organization/mindtickle. Unverified lead.'
    )

    addEmailLead(
      'Mindtickle',
      'Deepak Diwakar',
      'deepak.diwakar@mindtickle.com',
      'Third-party One21 organization directory: https://snapshot.one21.ai/organization/mindtickle. Unverified lead.'
    )

    addEmailLead(
      'Mindtickle',
      'Nishant Mungali',
      'nishant.mungali@mindtickle.com',
      'Third-party One21 organization directory: https://snapshot.one21.ai/organization/mindtickle. Unverified lead.'
    )

    db.prepare(
      'INSERT INTO schema_migrations (migration_id) VALUES (?)'
    ).run(founderResearchRefreshId)
  })

  tx()
}

  const welcomeExists = db.prepare(
  "SELECT 1 FROM activity_logs WHERE user_id=1 AND activity_type='welcome' AND description='Welcome to LaunchReach' LIMIT 1"
).get()

if (!welcomeExists) {
  db.prepare(
    "INSERT INTO activity_logs (user_id,activity_type,description) VALUES (1,'welcome','Welcome to LaunchReach')"
  ).run()
}
}
