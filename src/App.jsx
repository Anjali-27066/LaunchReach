import { useCallback, useEffect, useState } from 'react'
import {
  BrowserRouter,
  Routes,
  Route,
  NavLink,
  useNavigate,
  useLocation,
  useParams
} from 'react-router-dom'
import axios from 'axios'
import {
  LayoutDashboard,
  UserRound,
  Compass,
  Bookmark,
  Mail,
  ClipboardCheck,
  Settings,
  Menu,
  Search,
  Bell,
  ChevronRight,
  MapPin,
  ExternalLink,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Copy,
  Save,
  Send,
  Plus,
  Filter,
  Clock,
  FileText,
  Trash2,
  ArrowLeft,
  ChevronLeft
} from 'lucide-react'

import './App.css'

const api = axios.create({ baseURL: '/api' })
const nav = [
  ['Overview', '/', LayoutDashboard], ['My Profile', '/profile', UserRound],
  ['Discover Startups', '/discover', Compass], ['Saved Startups', '/saved', Bookmark],
  ['Email Studio', '/emails', Mail], ['Outreach Tracker', '/outreach', ClipboardCheck],
  ['Settings', '/settings', Settings],
]

function Shell() {
  const [collapsed,setCollapsed]=useState(false)
  const [profile,setProfile]=useState(null)
  const navigate=useNavigate()
  useEffect(()=>{
    const refresh=()=>api.get('/profile').then(r=>setProfile(r.data.data))
    refresh()
    window.addEventListener('profile-updated',refresh)
    return ()=>window.removeEventListener('profile-updated',refresh)
  },[])
  const initials=(profile?.name||'').split(/\s+/).filter(Boolean).map(part=>part[0]).join('').slice(0,2).toUpperCase()
  return <div className={`app-shell ${collapsed?'collapsed':''}`}>
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark">L</div><span>LaunchReach</span></div>
      <button className="collapse" onClick={()=>setCollapsed(!collapsed)} aria-label="Toggle sidebar"><Menu size={18}/></button>
      <nav>{nav.map(([label,to,Icon])=><NavLink key={to} to={to} end={to==='/'}>
        <Icon size={19}/><span>{label}</span></NavLink>)}</nav>
      <div className="profile-mini"><div className="avatar">{initials}</div><div><strong>{profile?.name||'Candidate profile'}</strong><small>{profile?.location||'Location not set'}</small></div></div>
    </aside>
    <main><header className="topbar"><h1 className="page-label">LaunchReach</h1><div className="top-actions"><button className="icon-btn" onClick={()=>navigate('/discover')} aria-label="Search startups"><Search size={18}/></button><button className="icon-btn" onClick={()=>navigate('/outreach')} aria-label="View outreach"><Bell size={18}/></button><div className="avatar small">{initials}</div></div></header>
      <div className="page-content"><Routes>
        <Route path="/" element={<Dashboard/>}/><Route path="/profile" element={<Profile/>}/>
        <Route path="/discover" element={<Discover/>}/><Route path="/saved" element={<Saved/>}/>
        <Route path="/startup/:id" element={<StartupDetail/>}/><Route path="/emails" element={<EmailStudio/>}/>
        <Route path="/outreach" element={<Outreach/>}/><Route path="/settings" element={<SettingsPage/>}/>
      </Routes></div>
    </main>
  </div>
}

function PageTitle({eyebrow,title,action}) {
  return <div className="page-title"><div>{eyebrow&&<p className="eyebrow">{eyebrow}</p>}<h2>{title}</h2></div>{action}</div>
}



function Dashboard() {
  const [stats, setStats] = useState(null)
  const [startups, setStartups] = useState([])
  const [activity, setActivity] = useState([])
  const [profile, setProfile] = useState(null)

  useEffect(() => {
    api.get('/dashboard/stats').then(r => setStats(r.data.data))
    api.get('/dashboard/activity').then(r => setActivity(r.data.data))
    api.get('/startups/recommended').then(r => setStartups(r.data.data.slice(0, 3)))
    api.get('/profile').then(r => setProfile(r.data.data))
  }, [])

  const firstName = profile?.name?.trim().split(/\s+/)[0] || 'there'
  const completion = stats?.profile_completion || 0

  const metrics = [
    { label: 'Saved startups', value: stats?.saved_startups || 0, Icon: Bookmark, tone: 'purple' },
    { label: 'Draft emails', value: stats?.draft_emails || 0, Icon: Mail, tone: 'blue' },
    { label: 'Emails sent', value: stats?.emails_sent || 0, Icon: Send, tone: 'green' },
    { label: 'Replies received', value: stats?.replies_received || 0, Icon: ArrowUpRight, tone: 'amber' }
  ]

  return (
    <div className="lr-dashboard">
      <section className="lr-hero">
        <div className="lr-hero-content">
          <span className="lr-kicker">YOUR CAREER OUTREACH WORKSPACE</span>
          <h1>Make your next<br />opportunity happen, {firstName}.</h1>
          <p>Discover ambitious startups. Connect with founders. Start meaningful conversations.</p>
          <NavLink to="/discover" className="lr-hero-button">
            Explore startups <ArrowUpRight size={17} />
          </NavLink>
        </div>
        <div className="lr-hero-art">
          <div className="lr-orbit orbit-one" />
          <div className="lr-orbit orbit-two" />
          <div className="lr-hero-symbol">L</div>
          <span className="lr-floating-tag tag-one">Discover</span>
          <span className="lr-floating-tag tag-two">Connect</span>
          <span className="lr-floating-tag tag-three">Grow</span>
        </div>
        <div className="lr-hero-footer">
          <span>LAUNCHREACH</span>
          <span>Find your people. Build your future.</span>
        </div>
      </section>

      <section className="lr-metrics">
        {metrics.map(({ label, value, Icon, tone }) => (
          <div className={`lr-metric ${tone}`} key={label}>
            <div className="lr-metric-top">
              <span>{label}</span>
              <div className="lr-metric-icon"><Icon size={19} /></div>
            </div>
            <strong>{value}</strong>
            <small>Your workspace overview</small>
          </div>
        ))}
      </section>

      <section className="lr-main-grid">
        <div className="lr-section lr-recommendations">
          <div className="lr-section-heading">
            <div>
              <span className="lr-section-kicker">CURATED FOR YOUR PROFILE</span>
              <h2>Startup opportunities</h2>
              <p>Explore companies that match your skills and interests.</p>
            </div>
            <NavLink to="/discover" className="lr-view-link">
              View all <ArrowUpRight size={15} />
            </NavLink>
          </div>

          <div className="lr-recommendation-list">
            {startups.length ? (
              startups.map(s => (
                <StartupRow key={s.id} startup={s} />
              ))
            ) : (
              <Empty text="Your startup recommendations will appear here." />
            )}
          </div>
        </div>

        <aside className="lr-side-column">
          <div className="lr-profile-widget">
            <div className="lr-widget-heading">
              <span className="lr-section-kicker">PROFILE STATUS</span>
              <UserRound size={19} />
            </div>
            <div className="lr-profile-score">
              <div className="lr-score-ring" style={{ '--score': `${completion}%` }}>
                <span>{completion}%</span>
              </div>
              <div>
                <strong>{completion >= 75 ? 'Looking strong!' : 'Keep building'}</strong>
                <p>{completion >= 75 ? 'Your profile is ready for matching.' : 'Complete your profile to improve recommendations.'}</p>
              </div>
            </div>
            <div className="lr-progress-track">
              <div style={{ width: `${completion}%` }} />
            </div>
            <NavLink to="/profile" className="lr-profile-link">
              Improve your profile <ChevronRight size={16} />
            </NavLink>
          </div>

          <div className="lr-directory-widget">
            <div className="lr-directory-icon"><Building2 size={22} /></div>
            <div>
              <span>STARTUP DIRECTORY</span>
              <strong>{stats?.startups_in_database || 0}</strong>
              <small>Indian companies to explore</small>
            </div>
          </div>
        </aside>
      </section>

      <section className="lr-activity-section">
        <div className="lr-section-heading">
          <div>
            <span className="lr-section-kicker">STAY IN THE LOOP</span>
            <h2>Recent activity</h2>
            <p>A snapshot of your latest LaunchReach actions.</p>
          </div>
          <Clock size={20} />
        </div>

        {activity.length ? (
          <div className="lr-activity-list">
            {activity.map(a => (
              <div className="lr-activity-item" key={a.id}>
                <div className="lr-activity-dot"><Clock size={15} /></div>
                <div>
                  <strong>{a.description}</strong>
                  <small>{new Date(a.created_at).toLocaleDateString()}</small>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <Empty text="Your recent activity will appear here." />
        )}
      </section>
    </div>
  )
}



function StartupRow({startup}){const navigate=useNavigate();return <button className="startup-row" onClick={()=>navigate(`/startup/${startup.id}`)}><div className="logo">{startup.company_name.slice(0,2).toUpperCase()}</div><div className="startup-row-main"><strong>{startup.company_name}</strong><small>{startup.industry} · {startup.headquarters}</small></div><div className="match-score"><strong>{startup.match?.score||0}%</strong><small>match</small></div></button>}

function Profile(){
  const [profile,setProfile]=useState(null),[saving,setSaving]=useState(false),[uploading,setUploading]=useState(false)
  useEffect(()=>{api.get('/profile').then(r=>setProfile(r.data.data))},[])
  const update=(field,value)=>setProfile(p=>({...p,[field]:value}))
  const save=async()=>{setSaving(true);try{const result=await api.post('/profile',profile);setProfile(result.data.data);window.dispatchEvent(new Event('profile-updated'))}catch(error){alert(error.response?.data?.error?.message||'Could not save profile')}finally{setSaving(false)}}
  const upload=async(e)=>{const file=e.target.files?.[0];if(!file)return;setUploading(true);const form=new FormData();form.append('resume',file);try{const r=await api.post('/profile/upload-resume',form);const extracted=Object.fromEntries(Object.entries(r.data.data).filter(([,value])=>value!==''&&value!==null));setProfile(p=>({...p,...extracted}))}catch(e){alert(e.response?.data?.error?.message||'Could not parse resume')}finally{setUploading(false)}}
  if(!profile)return <Loading/>
  const initials=(profile.name||'').split(/\s+/).filter(Boolean).map(part=>part[0]).join('').slice(0,2).toUpperCase()
  return <>
    <PageTitle eyebrow="Candidate" title="My profile" action={<button className="primary" onClick={save}><Save size={16}/>{saving?'Saving...':'Save changes'}</button>}/>
    <div className="profile-layout"><section className="card profile-main">
      <div className="profile-head"><div className="avatar large">{initials}</div><div><h3>{profile.name}</h3><p>{profile.email||'Email not provided'}</p></div></div>
      <label>Resume upload<div className="upload"><input type="file" accept=".pdf,.docx" onChange={upload}/><div><Plus size={20}/><strong>{uploading?'Extracting...':'Upload PDF or DOCX'}</strong><small>Maximum 5 MB</small></div></div></label>
      <div className="form-grid">
        <Field label="Full name" value={profile.name} onChange={v=>update('name',v)}/><Field label="Email" value={profile.email} onChange={v=>update('email',v)}/>
        <Field label="Education" value={profile.education} onChange={v=>update('education',v)}/><Field label="Degree" value={profile.degree} onChange={v=>update('degree',v)}/>
        <Field label="Location" value={profile.location} onChange={v=>update('location',v)}/><Field label="Graduation year" value={profile.graduation_year} onChange={v=>update('graduation_year',v)}/><Field label="CGPA" value={profile.cgpa} onChange={v=>update('cgpa',v)}/>
        <Field label="Skills" value={profile.skills} onChange={v=>update('skills',v)} span/><Field label="AI/ML skills" value={profile.ai_ml_skills} onChange={v=>update('ai_ml_skills',v)} span/>
        <Field label="Programming languages" value={profile.programming_languages} onChange={v=>update('programming_languages',v)}/><Field label="Frameworks" value={profile.frameworks} onChange={v=>update('frameworks',v)}/>
        <Field label="Projects" value={profile.projects} onChange={v=>update('projects',v)} span/><Field label="Internship history" value={profile.internship_history} onChange={v=>update('internship_history',v)} span/><Field label="Experience" value={profile.experience} onChange={v=>update('experience',v)} span/>
        <Field label="Certifications" value={profile.certifications} onChange={v=>update('certifications',v)}/><Field label="Interests" value={profile.interests} onChange={v=>update('interests',v)}/><Field label="Preferred roles" value={profile.preferred_roles} onChange={v=>update('preferred_roles',v)}/><Field label="Preferred locations" value={profile.preferred_locations} onChange={v=>update('preferred_locations',v)}/>
      </div>
    </section><aside className="card profile-side"><h3>Profile extraction</h3><p className="muted">Review information extracted from your resume. Empty fields remain empty rather than being guessed.</p><hr/><CheckItem label="Name"/><CheckItem label="Education"/><CheckItem label="Skills"/><CheckItem label="Projects"/><CheckItem label="Interests"/></aside></div>
  </>
}
function Field({label,value='',onChange,span=false}){return <label className={span?'span':''}>{label}<input value={value||''} onChange={e=>onChange(e.target.value)}/></label>}
function CheckItem({label}){return <div className="check-item"><CheckCircle2 size={17}/><span>{label}</span></div>}



function Discover() {
  const [items, setItems] = useState([])
  const [query, setQuery] = useState('')
  const [filters, setFilters] = useState({
    industry: '',
    location: '',
    stage: '',
    technology: '',
    sort: '',
    minScore: 0
  })
  const [selectedIds, setSelectedIds] = useState([])
  const [generating, setGenerating] = useState(false)
  const [message, setMessage] = useState('')
  const navigate = useNavigate()

  const load = () =>
    api.get('/startups', { params: { search: query, ...filters } })
      .then(r => setItems(r.data.data || []))
      .catch(() => setMessage('Could not load startups.'))

  useEffect(() => {
    api.get('/startups', {
      params: {
        search: '',
        industry: '',
        location: '',
        stage: '',
        technology: '',
        sort: '',
        minScore: 0
      }
    }).then(r => setItems(r.data.data || []))
      .catch(() => setMessage('Could not load startups.'))
  }, [])

  const founders = items.flatMap(startup =>
    (startup.founders || []).map(founder => ({
      ...founder,
      startup
    }))
  )

  const toggleFounder = id => {
    setSelectedIds(current =>
      current.includes(id)
        ? current.filter(value => value !== id)
        : [...current, id]
    )
  }
  const allSelected =
  founders.length > 0 &&
  founders.every(f => selectedIds.includes(`${f.startup.id}-${f.id}`))

const toggleSelectAll = () => {
  if (allSelected) {
    setSelectedIds([])
  } else {
    setSelectedIds(
      founders.map(f => `${f.startup.id}-${f.id}`)
    )
  }
}

  const toggleSave = async startup => {
    try {
      if (startup.saved) {
        await api.delete(`/startups/${startup.id}/save`)
      } else {
        await api.post(`/startups/${startup.id}/save`, { user_id: 1 })
      }

      setItems(current =>
        current.map(s =>
          s.id === startup.id
            ? { ...s, saved: !startup.saved }
            : s
        )
      )
    } catch (error) {
      setMessage(
        error.response?.data?.error?.message ||
        'Could not save startup.'
      )
    }
  }

  const generateSelectedEmails = async () => {
    const chosen = founders.filter(f =>
      selectedIds.includes(`${f.startup.id}-${f.id}`)
    )

    if (!chosen.length) {
      setMessage('Select at least one founder first.')
      return
    }

    setGenerating(true)
    setMessage('')

    let savedCount = 0

    try {
      for (const founder of chosen) {
        const generatedResponse = await api.post('/emails/generate', {
          startup_id: founder.startup.id,
          founder_id: founder.id,
          user_id: 1,
          template_type: 'Internship inquiry'
        })

        const email = generatedResponse.data.data
        

        await api.post('/emails', {
          user_id: 1,
          startup_id: founder.startup.id,
          founder_id: founder.id,
          recipient_email: email.recipient_email || null,
          template_type: email.template_type || 'Internship inquiry',
          subject: email.subject,
          body: email.body,
          personalisation_reasons: email.personalisation_reasons
        })

        savedCount += 1
      }

      setMessage(`${savedCount} individual email drafts saved successfully.`)
      setSelectedIds([])
      navigate('/emails')
    } catch (error) {
      setMessage(
        `${savedCount} drafts saved. ${
          error.response?.data?.error?.message ||
          'One or more emails could not be generated.'
        }`
      )
    } finally {
      setGenerating(false)
    }
  }

  return (
    <>
      <PageTitle
        eyebrow="Explore"
        title="Discover founders"
        action={
          <span className="count-pill">
            {founders.length} founders
          </span>
        }
      />

      {/* Search and filters */}
      <div className="toolbar">
        <div className="searchbox">
          <Search size={17} />
          <input
            placeholder="Search companies or descriptions"
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && load()}
          />
        </div>

        <select
          value={filters.industry}
          onChange={e => setFilters({ ...filters, industry: e.target.value })}
        >
          <option value="">All industries</option>
          {['AI', 'SaaS', 'FinTech', 'Developer Tools', 'HealthTech', 'EdTech', 'Enterprise Software'].map(v =>
            <option key={v}>{v}</option>
          )}
        </select>

        <select
          value={filters.location}
          onChange={e => setFilters({ ...filters, location: e.target.value })}
        >
          <option value="">All locations</option>
          {['Bengaluru', 'Mumbai', 'Pune', 'Hyderabad', 'Chennai', 'Noida', 'Gurugram', 'Surat'].map(v =>
            <option key={v}>{v}</option>
          )}
        </select>

        <select
          value={filters.stage}
          onChange={e => setFilters({ ...filters, stage: e.target.value })}
        >
          <option value="">All stages</option>
          {['Early', 'Growth', 'Public', 'Acquired'].map(v =>
            <option key={v}>{v}</option>
          )}
        </select>

        <select
          value={filters.technology}
          onChange={e => setFilters({ ...filters, technology: e.target.value })}
        >
          <option value="">All technologies</option>
          {['React', 'Python', 'Node.js', 'Java', 'TypeScript', 'Go', 'TensorFlow'].map(v =>
            <option key={v}>{v}</option>
          )}
        </select>

        <select
          value={filters.sort}
          onChange={e => setFilters({ ...filters, sort: e.target.value })}
        >
          <option value="">Best match</option>
          <option value="recent">Recently founded</option>
          <option value="alphabetical">Alphabetical</option>
        </select>

        <select
          value={filters.minScore}
          onChange={e => setFilters({ ...filters, minScore: e.target.value })}
        >
          <option value={0}>Any score</option>
          <option value={25}>25%+</option>
          <option value={50}>50%+</option>
          <option value={75}>75%+</option>
        </select>

        <button className="icon-btn filter" onClick={load}>
          <Filter size={17} />
        </button>
      </div>

      {/* Founder selection and generation */}
      <div className="card" style={{
        padding: 16,
        marginBottom: 20,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 12,
        flexWrap: 'wrap'
      }}>
        <div>
          <strong>{selectedIds.length} founders selected</strong>
          <p className="muted">
            Select individual founders to create separate personalised email drafts.
          </p>
        </div>

        <button
          className="primary"
          onClick={generateSelectedEmails}
          disabled={!selectedIds.length || generating}
        >
          <Mail size={16} />
          {generating ? 'Generating emails...' : 'Generate selected emails'}
        </button>
      </div>

      {message && (
        <div className="card safe-result" style={{ marginBottom: 16 }}>
          {message}
        </div>
      )}

      {/* All founders in one section */}
      <section className="card discover-founders-section">
        <div className="mapped-panel-heading discover-founders-heading">
  <div>
    <span className="eyebrow">PERSONALIZED OUTREACH</span>
    <h3>Founders &amp; Recipients</h3>
    <small>{selectedIds.length} of {founders.length} founders selected</small>
  </div>

  <div className="discover-founder-header-actions">
    <button
      className="secondary"
      onClick={toggleSelectAll}
      disabled={!founders.length}
    >
      {allSelected ? 'Deselect all' : 'Select all founders'}
    </button>
    <UserRound size={20} />
  </div>
</div>

        {founders.length ? (
          <div className="discover-founder-grid">
            {founders.map(founder => {
              const key = `${founder.startup.id}-${founder.id}`
              const checked = selectedIds.includes(key)

              return (
                <label
                  key={key}
                  className={`discover-founder-card ${checked ? 'selected' : ''}`}
                >
                  <div className="discover-founder-top">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleFounder(key)}
                    />

                    <div className="mapped-founder-avatar">
                      {(founder.founder_name || '?')
                        .split(' ')
                        .map(part => part[0])
                        .join('')
                        .slice(0, 2)
                        .toUpperCase()}
                    </div>

                    <div className="discover-founder-identity">
                      <strong>{founder.founder_name || 'Founder not available'}</strong>
                      <small>{founder.founder_role || 'Founder'}</small>
                    </div>
                  </div>

                  <div className="discover-founder-company">
                    <Building2 size={14} />
                    <span>{founder.startup.company_name}</span>
                  </div>

                  <div className="discover-founder-email">
                    {founder.founder_email || 'Email not publicly available'}
                  </div>

                  {founder.founder_linkedin && (
                    <a
                      href={founder.founder_linkedin}
                      target="_blank"
                      rel="noreferrer"
                      onClick={e => e.stopPropagation()}
                    >
                      View LinkedIn profile <ExternalLink size={12} />
                    </a>
                  )}

                  <div className="discover-founder-match">
                    {founder.startup.match.score}% company match
                  </div>
                </label>
              )
            })}
          </div>
        ) : (
          <p className="muted">No founders found for the current filters.</p>
        )}
      </section>

      {/* Startup companies underneath */}
      <section className="discover-companies-section">
        <div className="mapped-panel-heading discover-section-heading">
          <div>
            <span className="eyebrow">COMPANY DIRECTORY</span>
            <h3>Startup Companies</h3>
            <small>{items.length} matching companies</small>
          </div>
          <Building2 size={20} />
        </div>

        <div className="startup-grid">
          {items.map(startup => (
            <article className="startup-card card" key={startup.id}>
              <div className="card-top">
                <div className="logo">
                  {startup.company_name.slice(0, 2).toUpperCase()}
                </div>

                <button
                  className="bookmark"
                  onClick={() => toggleSave(startup)}
                  aria-label={startup.saved ? 'Unsave startup' : 'Save startup'}
                >
                  <Bookmark
                    size={18}
                    fill={startup.saved ? 'currentColor' : 'none'}
                  />
                </button>
              </div>

              <div className="startup-title">
                <h3>{startup.company_name}</h3>
                <span>{startup.match.score}% match</span>
              </div>

              <p>{startup.description}</p>

              <div className="tags">
                <span>{startup.industry}</span>
                <span>
                  <MapPin size={12} />
                  {startup.headquarters}
                </span>
              </div>

              <div className="match-reason">
                <strong>Why it matches</strong>
                <p>{startup.match.explanation}</p>
              </div>

              <div className="discover-company-founders">
                <strong>{(startup.founders || []).length} founders listed</strong>
              </div>

              <NavLink
  to={`/startup/${startup.id}`}
  state={{ startupIds: items.map(item => item.id) }}
  className="card-link"
>
  View startup details <ChevronRight size={16} />
</NavLink>
            </article>
          ))}
        </div>
      </section>
    </>
  )
}



function Saved() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const fetchSaved = async () => {
      try {
        const response = await api.get('/saved')
        setItems(response.data.data || [])
      } catch (err) {
        console.error('Failed to load saved startups:', err)
        setError('Could not load saved startups. Please try again.')
      } finally {
        setLoading(false)
      }
    }

    fetchSaved()
  }, [])

  return (
    <>
      <PageTitle eyebrow="Collection" title="Saved startups" />

      {loading ? (
        <Loading />
      ) : error ? (
        <div className="card safe-result">{error}</div>
      ) : items.length ? (
        <div className="startup-grid">
          {items.map(s => (
            <div className="card" key={s.id}>
              <StartupRow startup={s}/>
            </div>
          ))}
        </div>
      ) : (
        <Empty text="Save startups to compare and act on them later" />
      )}
    </>
  )
}

function StartupDetail(){
  const {id}=useParams()
  const navigate = useNavigate()
const location = useLocation()

const startupIds = location.state?.startupIds || []

const currentIndex = startupIds.findIndex(
  startupId => String(startupId) === String(id)
)

const goToStartup = direction => {
  const nextId = startupIds[currentIndex + direction]

  if (nextId) {
    navigate(`/startup/${nextId}`, {
      state: location.state
    })
  }
}
const [startup,setStartup]=useState(null)
const [email,setEmail]=useState(null)
const [saved,setSaved]=useState(false)
const [testMessage,setTestMessage]=useState('')
const [generating,setGenerating]=useState(false)
const [emailError,setEmailError]=useState('')
const [emailChecks,setEmailChecks]=useState({})
const [checkingEmails,setCheckingEmails]=useState({})
  useEffect(()=>{api.get(`/startups/${id}`).then(r=>setStartup(r.data.data));api.get('/saved').then(r=>setSaved(r.data.data.some(s=>String(s.id)===String(id))))},[id])
  const save=async()=>{if(saved) await api.delete(`/startups/${id}/save`);else await api.post(`/startups/${id}/save`, { user_id: 1 });setSaved(!saved)}
  const verifyFounderEmail = async (founderId, emailAddress) => {
  setCheckingEmails(current => ({ ...current, [founderId]: true }))

  try {
    const response = await api.post('/email/verify', {
      email: emailAddress
    })

    setEmailChecks(current => ({
      ...current,
      [founderId]: response.data
    }))
  } catch (error) {
    setEmailChecks(current => ({
      ...current,
      [founderId]: {
        status: 'error',
        reason: error.response?.data?.error?.message || 'Could not check email'
      }
    }))
  } finally {
    setCheckingEmails(current => ({
      ...current,
      [founderId]: false
    }))
  }
}
  const generate=async()=>{
  setGenerating(true)
  setEmailError('')
  setEmail(null)

  try {
  const r = await api.post('/emails/generate', { startup_id: id })
  const draft = r.data?.data

  if (!draft?.subject?.trim() || !draft?.body?.trim()) {
    throw new Error('The server returned an incomplete email draft.')
  }

  setEmail(draft)
} catch (error) {
  setEmailError(
    error.response?.data?.error?.message ||
    error.message ||
    'Could not generate the email. Please try again.'
  )
} finally {
  setGenerating(false)
}
  }
  const saveDraft=async()=>{await api.post('/emails',{...email,startup_id:id});alert('Draft saved')}
  const testSend=async()=>{
    const profile=await api.get('/profile')
    if(!profile.data.data?.email){setTestMessage('Add your email in My Profile before test sending.');return}
    const result=await api.post('/emails/test-send',{
  to: profile.data.data.email,
  subject: email.subject,
  body: email.body
})
    setTestMessage(result.data.data.message)
  }
  const addOutreach=async()=>{await api.post('/outreach',{startup_id:id,founder_name:startup.founder_name||'Unverified founder',email_subject:email?.subject||'',status:'Draft'});alert('Added to outreach tracker')}
  if (!startup) return <Loading/>

return <>
  <div className="startup-navigation">
    <button
      className="secondary"
      onClick={() => navigate(-1)}
    >
      <ArrowLeft size={16} />
      Back to Discover
    </button>

    <div className="startup-navigation-right">
      <small>
        {currentIndex >= 0
          ? `Startup ${currentIndex + 1} of ${startupIds.length}`
          : 'Startup details'}
      </small>

      <button
        className="secondary"
        onClick={() => goToStartup(-1)}
        disabled={currentIndex <= 0}
      >
        <ChevronLeft size={17} />
        Previous
      </button>

      <button
        className="secondary"
        onClick={() => goToStartup(1)}
        disabled={
          currentIndex < 0 ||
          currentIndex >= startupIds.length - 1
        }
      >
        Next
        <ChevronRight size={17} />
      </button>
    </div>
  </div>
    <PageTitle eyebrow="Startup profile" title={startup.company_name} action={<div className="title-actions"><button className="secondary" onClick={save}><Bookmark size={16}/>{saved?'Saved':'Save'}</button><button className="secondary" onClick={addOutreach}><ClipboardCheck size={16}/>Track outreach</button><button className="primary" onClick={generate} disabled={generating}>
  <Mail size={16}/>
  {generating?'Generating...':'Generate email'}
</button></div>}/>
    <div className="detail-layout"><section className="card detail-main"><div className="detail-head"><div className="logo large-logo">{startup.company_name.slice(0,2).toUpperCase()}</div><div><span className="status">Demonstration record</span><h3>{startup.industry}</h3></div><div className="match-score big"><strong>{startup.match.score}%</strong><small>match</small></div></div><h3>About</h3><p>{startup.description}</p><div className="detail-facts"><div><small>Headquarters</small><strong>{startup.headquarters}</strong></div><div><small>Founded</small><strong>{startup.founded_year}</strong></div><div><small>Stage</small><strong>{startup.company_stage}</strong></div></div><h3>Technologies</h3><div className="tags">{toArray(startup.technologies).map(v=><span key={v}>{v}</span>)}</div><h3>Why this match</h3><div className="reason-box">{startup.match.explanation}</div></section>
      <aside className="card detail-side">
  <h3>Founders</h3>

  {startup.founders?.length ? startup.founders.map(f => {
    const check = emailChecks[f.id]

    return (
      <div className="founder" key={f.id}>
        <div className="avatar">
          {f.founder_name?.slice(0, 2).toUpperCase() || '?'}
        </div>

        <div>
          <strong>{f.founder_name || 'Unavailable'}</strong>
          <small>{f.founder_role || 'Role unavailable'}</small>

          {f.founder_email ? (
            <>
              <small>{f.founder_email}</small>

              <small className="verification">
                Contact record: {f.email_verification_status || 'unavailable'}
              </small>

              <button
                className="secondary"
                disabled={checkingEmails[f.id]}
                onClick={() => verifyFounderEmail(f.id, f.founder_email)}
              >
                {checkingEmails[f.id] ? 'Checking...' : 'Check email domain'}
              </button>

              {check && (
                <small className="verification">
                  Domain check: {check.status} — {check.reason}
                </small>
              )}
            </>
          ) : (
            <small className="verification">No public email listed</small>
          )}

          {f.email_source && (
            <small className="source-note">
              Email source: {f.email_source}
            </small>
          )}

          {f.founder_linkedin && (
            <a href={f.founder_linkedin} target="_blank" rel="noreferrer" className="text-link">
              LinkedIn <ExternalLink size={14}/>
            </a>
          )}
        </div>
      </div>
    )
  }) : (
    <p className="muted">No founder records available.</p>
  )}

  <h3>Contact status</h3>
  <p className="muted">
    Domain checks confirm mail-server records only. They do not verify
    mailbox existence or founder ownership.
  </p>

  <a href={startup.website} target="_blank" rel="noreferrer" className="text-link">
    Official website <ExternalLink size={14}/>
  </a>

  {startup.hiring_page && (
    <a href={startup.hiring_page} target="_blank" rel="noreferrer" className="text-link">
      Careers <ExternalLink size={14}/>
    </a>
  )}

  <small className="source-note">
    Source: {startup.source_url || startup.website || 'Unavailable'}
  </small>
</aside>
</div>
    {emailError&&<div className="card safe-result">{emailError}</div>}
    {email&&<div className="email-preview card"><div className="card-heading"><h3>Generated draft</h3><button className="secondary" onClick={()=>navigator.clipboard.writeText(`${email.subject}\n\n${email.body}`)}><Copy size={15}/>Copy</button></div><label>Subject<input value={email.subject} onChange={e=>setEmail({...email,subject:e.target.value})}/></label><textarea value={email.body} onChange={e=>setEmail({...email,body:e.target.value})}/><p className="personalisation"><strong>Personalisation used:</strong> {email.personalisation_reasons}</p><div className="email-actions"><button className="primary" onClick={saveDraft}><Save size={15}/>Save draft</button><button className="secondary" onClick={testSend}><Send size={15}/>Simulated test-send</button></div>{testMessage&&<p className="safe-result">{testMessage}</p>}</div>}
  </>
}


function EmailStudio() {
  const [drafts, setDrafts] = useState([])
  const [selected, setSelected] = useState(null)
  const [startup, setStartup] = useState(null)
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  const load = async () => {
    try {
      const response = await api.get('/emails')
      setDrafts(response.data.data || [])
    } catch {
      setMessage('Could not load saved drafts.')
    }
  }

  useEffect(() => {
  const fetchDrafts = async () => {
    try {
      const response = await api.get('/emails')
      setDrafts(response.data.data || [])
    } catch (error) {
      console.error('Failed to load drafts:', error)
      setMessage('Could not load saved drafts.')
    }
  }

  fetchDrafts()
}, [])

  const choose = async (draft) => {
    setLoading(true)
    setMessage('')

    try {
      const response = await api.get(`/emails/${draft.id}`)
      const emailDraft = response.data.data
setSelected(emailDraft)

      if (emailDraft.startup_id) {
        const startupResponse = await api.get(
          `/startups/${emailDraft.startup_id}`
        )
        setStartup(startupResponse.data.data)
      } else {
        setStartup(null)
      }
    } catch {
      setMessage('Could not load this draft or its founder profile.')
    } finally {
      setLoading(false)
    }
  }

  const save = async () => {
    if (!selected) return

    try {
      const response = await api.put(`/emails/${selected.id}`, {
        subject: selected.subject,
        body: selected.body,
        template_type: selected.template_type
      })
      setSelected({ ...selected, ...response.data.data })
      setMessage('Draft saved successfully.')
      await load()
    } catch {
      setMessage('Could not save this draft.')
    }
  }
const currentDraftIndex = drafts.findIndex(
  draft => draft.id === selected?.id
)

const navigateDraft = async (direction) => {
  const nextIndex = currentDraftIndex + direction

  if (nextIndex < 0 || nextIndex >= drafts.length) return

  const targetDraft = drafts[nextIndex]

  try {
    setLoading(true)
    setMessage('')

    // Save the current email before switching
    await api.put(`/emails/${selected.id}`, {
      subject: selected.subject,
      body: selected.body,
      template_type: selected.template_type
    })

    // Refresh the saved drafts
    await load()

    // Open the previous or next email
    await choose(targetDraft)
  } catch {
    setMessage('Could not save the current draft. Navigation cancelled.')
    setLoading(false)
  }
}
  const remove = async () => {
    if (!selected) return

    try {
      await api.delete(`/emails/${selected.id}`)
      setSelected(null)
      setStartup(null)
      setMessage('Draft deleted.')
      await load()
    } catch {
      setMessage('Could not delete this draft.')
    }
  }

  const testSend = async () => {
    try {
      const profile = await api.get('/profile')

      if (!profile.data.data?.email) {
        setMessage('Add your email in My Profile before test sending.')
        return
      }

      const response = await api.post('/emails/test-send', {
  to: profile.data.data.email,
  subject: selected.subject,
  body: selected.body
})

      setMessage(response.data.data.message)
    } catch (error) {
      setMessage(
        error.response?.data?.error?.message ||
        'Could not simulate test send.'
      )
    }
  }

  const copyEmail = async () => {
    if (!selected) return

    try {
      await navigator.clipboard.writeText(
        `${selected.subject}\n\n${selected.body}`
      )
      setMessage('Email copied to clipboard.')
    } catch {
      setMessage('Clipboard access is unavailable.')
    }
  }

  const recipient = selected?.founder_id
  ? {
      id: selected.founder_id,
      founder_name: selected.founder_name,
      founder_role: selected.founder_role,
      founder_email: selected.founder_email || selected.recipient_email,
      founder_linkedin: selected.founder_linkedin,
      email_source: selected.email_source,
      email_verification_status: selected.email_verification_status,
      publicly_sourced_background: selected.publicly_sourced_background
    }
  : null

const founders = recipient
  ? [recipient]
  : startup?.founders || []

  return (
    <>
      <PageTitle
        eyebrow="Personalised outreach"
        title="Email Studio"
        action={<span className="safe-label">Safe mode enabled</span>}
      />

      <div className="mapped-email-layout">
        <aside className="card mapped-drafts">
          <div className="mapped-panel-heading">
            <div>
              <h3>Saved drafts</h3>
              <small>{drafts.length} email drafts</small>
            </div>
            <Mail size={19} />
          </div>

          {drafts.map(draft => (
            <button
              key={draft.id}
              className={`mapped-draft-item ${
                selected?.id === draft.id ? 'active' : ''
              }`}
              onClick={() => choose(draft)}
            >
              <strong>{draft.subject || 'Untitled email'}</strong>
              <small>
                {new Date(draft.updated_at).toLocaleDateString()}
              </small>
            </button>
          ))}

          {!drafts.length && (
            <Empty text="Generated drafts will appear here" />
          )}

          <NavLink className="mapped-discover-link" to="/discover">
            <Compass size={15} />
            Discover startups
          </NavLink>
        </aside>

        <section className="card mapped-composer">
          {!selected ? (
            <div className="mapped-empty">
              <div className="mapped-empty-icon">
                <Mail size={25} />
              </div>
              <h3>Your outreach workspace</h3>
              <p>
                Select a saved draft to edit your personalised email
                and view its founder profile.
              </p>
              <NavLink className="primary" to="/discover">
                Find startups
              </NavLink>
            </div>
          ) : loading ? (
            <Loading />
          ) : (
            <>
              <div className="mapped-composer-heading">
  <div>
    <span className="eyebrow">EMAIL COMPOSER</span>
    <h3>Review your message</h3>
    <small>
      Email {currentDraftIndex + 1} of {drafts.length}
    </small>
  </div>

  <div className="mapped-navigation">
    <button
      className="secondary"
      onClick={() => navigateDraft(-1)}
      disabled={currentDraftIndex <= 0 || loading}
    >
      ← Previous
    </button>

    <button
      className="secondary"
      onClick={() => navigateDraft(1)}
      disabled={
        currentDraftIndex === -1 ||
        currentDraftIndex >= drafts.length - 1 ||
        loading
      }
    >
      Next →
    </button>
  </div>
</div>
              <label className="mapped-field">
                Subject
                <input
                  value={selected.subject || ''}
                  onChange={event =>
                    setSelected({
                      ...selected,
                      subject: event.target.value
                    })
                  }
                  placeholder="Enter email subject"
                />
              </label>

              <label className="mapped-field">
                Email message
                <textarea
                  value={selected.body || ''}
                  onChange={event =>
                    setSelected({
                      ...selected,
                      body: event.target.value
                    })
                  }
                  placeholder="Write your personalised email..."
                />
              </label>

              <div className="mapped-attachment">
                <FileText size={19} />
                <div>
                  <strong>Resume attachment</strong>
                  <small>
                    Attach your resume manually when sending outside LaunchReach.
                  </small>
                </div>
              </div>

              <div className="mapped-email-actions">
                <button className="primary" onClick={save}>
                  <Save size={15} /> Save changes
                </button>
                <button className="secondary" onClick={copyEmail}>
                  <Copy size={15} /> Copy email
                </button>
                <button className="secondary" onClick={testSend}>
                  <Send size={15} /> Test send
                </button>
                <button className="danger" onClick={remove}>
                  <Trash2 size={15} /> Delete
                </button>
              </div>

              {message && (
                <p className="safe-result">{message}</p>
              )}
            </>
          )}
        </section>

        <aside className="card mapped-founder-panel">
          <div className="mapped-panel-heading">
            <div>
              <span className="eyebrow">RECIPIENT PROFILE</span>
              <h3>Founder details</h3>
            </div>
            <UserRound size={19} />
          </div>

          {startup ? (
            <>
              <div className="mapped-company">
                <div className="mapped-company-logo">
                  {(startup.company_name || '?').slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <strong>{startup.company_name}</strong>
                  <small>{startup.industry || 'Company'}</small>
                </div>
              </div>

              {founders.length ? (
  founders.map(founder => (
    <div className="mapped-founder-vertical" key={founder.id}>
      {/* Founder name and title */}
      <div className="mapped-founder-identity">
        <div className="mapped-founder-avatar">
          {(founder.founder_name || '?')
            .split(' ')
            .map(part => part[0])
            .join('')
            .slice(0, 2)
            .toUpperCase()}
        </div>

        <div className="mapped-founder-info">
          <strong>{founder.founder_name || 'Founder not available'}</strong>
          <small>{founder.founder_role || 'Founder'}</small>

          {founder.founder_email && (
            <small>{founder.founder_email}</small>
          )}

          {founder.founder_linkedin && (
            <a
              href={founder.founder_linkedin}
              target="_blank"
              rel="noreferrer"
            >
              View LinkedIn profile
            </a>
          )}
        </div>
      </div>

      {/* Email status badge */}
      <div className="mapped-founder-status">
        <span className="mapped-verification">
          {founder.email_verification_status === 'domain_valid'
            ? 'Domain verified only'
            : founder.email_verification_status === 'verified'
              ? 'Verified'
              : founder.founder_email
                ? 'Unverified'
                : 'No Email'}
        </span>
      </div>

      {/* Full-width public background */}
      <div className="mapped-founder-background">
        <strong>Public background</strong>
        <p>
          {founder.publicly_sourced_background ||
            'No public career history captured yet.'}
        </p>

        {founder.email_source && (
          <small>Email source: {founder.email_source}</small>
        )}
      </div>
    </div>
  ))
) : (
  <p className="muted">
    No founder records available for this startup.
  </p>
)}
              <div className="mapped-company-facts">
                <div>
                  <small>Headquarters</small>
                  <strong>{startup.headquarters || 'Not available'}</strong>
                </div>
                <div>
                  <small>Company stage</small>
                  <strong>{startup.company_stage || 'Not available'}</strong>
                </div>
                <div>
                  <small>Founded</small>
                  <strong>{startup.founded_year || 'Not available'}</strong>
                </div>
              </div>

              {startup.website && (
                <a
                  className="mapped-website"
                  href={startup.website}
                  target="_blank"
                  rel="noreferrer"
                >
                  Visit company website <ExternalLink size={14} />
                </a>
              )}
            </>
          ) : (
            <div className="mapped-profile-empty">
              <UserRound size={28} />
              <p>Select a saved draft to see its associated founder and company information.</p>
            </div>
          )}
        </aside>
      </div>
    </>
  )
}

  

function Outreach(){
  const [items,setItems]=useState([]),[status,setStatus]=useState(''),[search,setSearch]=useState(''),[appliedSearch,setAppliedSearch]=useState(''),[selected,setSelected]=useState(null)
  const load=useCallback(()=>api.get('/outreach',{params:{status:status||undefined,search:appliedSearch||undefined}}).then(r=>setItems(r.data.data)),[status,appliedSearch])
  useEffect(()=>{load()},[load])
  const update = async (id, changes) => {
  try {
    const r = await api.put(`/outreach/${id}`, changes)
    setSelected(r.data.data)
    await load()
  } catch (error) {
    console.error('Failed to update outreach record:', error)
    alert('Could not save the founder name. Please try again.')
  }
}
  const remove=async()=>{await api.delete(`/outreach/${selected.id}`);setSelected(null);load()}
  return <><PageTitle eyebrow="Pipeline" title="Outreach Tracker" action={<button className="primary" onClick={async()=>{await api.post('/outreach',{status:'Draft',email_subject:'New outreach'});load()}}><Plus size={16}/>Add record</button>}/><div className="outreach-stats"><div className="card"><small>Active</small><strong>{items.filter(i=>i.status!=='Archived').length}</strong></div><div className="card"><small>Test sent</small><strong>{items.filter(i=>i.status==='Test Sent').length}</strong></div><div className="card"><small>Replies</small><strong>{items.filter(i=>i.status==='Replied').length}</strong></div></div><div className="toolbar"><div className="searchbox"><Search size={17}/><input placeholder="Search outreach" value={search} onChange={e=>setSearch(e.target.value)} onKeyDown={e=>e.key==='Enter'&&setAppliedSearch(search)}/></div><select value={status} onChange={e=>setStatus(e.target.value)}><option value="">All statuses</option>{['Draft','Ready to Send','Test Sent','Sent','Replied','Follow-up Required','Archived'].map(s=><option key={s}>{s}</option>)}</select></div>
    <div className="outreach-layout"><div className="card table-wrap"><table><thead><tr><th>Startup</th><th>Founder</th><th>Status</th><th>Created</th><th>Follow-up</th></tr></thead><tbody>{items.map(i=><tr key={i.id} onClick={() => setSelected({ ...i })}><td><strong>{i.company_name || 'New opportunity'}</strong></td><td>{i.founder_name}</td><td><select className="status-select" value={i.status} onChange={e=>{e.stopPropagation();update(i.id,{status:e.target.value})}}>{['Draft','Ready to Send','Test Sent','Sent','Replied','Follow-up Required','Archived'].map(s=><option key={s}>{s}</option>)}</select></td><td>{new Date(i.created_at).toLocaleDateString()}</td><td>{i.follow_up_date || '—'}</td></tr>)}</tbody></table>{!items.length&&<Empty text="No outreach records match this view"/>}</div>
{selected&&<aside className="card outreach-detail"><h3>Outreach detail</h3><strong>{selected.company_name || 'New opportunity'}</strong>
<label>
  Founder / Contact name
  <input
    type="text"
    defaultValue={selected.founder_name || ''}
    placeholder="Enter founder or contact name"
    onBlur={async (e) => {
      const founderName = e.target.value.trim()
      try {
        const r = await api.put(`/outreach/${selected.id}`, {
          founder_name: founderName
        })
        setSelected(r.data.data)
        await load()
      } catch (error) {
        console.error('Founder save failed:', error)
        alert('Could not save founder name')
      }
    }}
  />
</label>
<label>Status<select value={selected.status} onChange={e=>update(selected.id,{status:e.target.value})}>{['Draft','Ready to Send','Test Sent','Sent','Replied','Follow-up Required','Archived'].map(s=><option key={s}>{s}</option>)}</select></label><label>Follow-up date<input type="date" value={selected.follow_up_date||''} onChange={e=>setSelected({...selected,follow_up_date:e.target.value})} onBlur={()=>update(selected.id,{follow_up_date:selected.follow_up_date})}/></label><label>Notes<textarea defaultValue={selected.notes || ''} placeholder="Add follow-up notes..." rows={4} onBlur={async (e) => {const notes=e.target.value;try {const r=await api.put(`/outreach/${selected.id}`,{notes});setSelected(r.data.data);await load()}catch(error){console.error('Notes save failed:',error);alert('Could not save notes.')}}}/></label><button className="danger" onClick={remove}>Delete record</button></aside>}
</div></>
}

function SettingsPage(){return <><PageTitle eyebrow="Preferences" title="Settings"/><div className="card settings-card"><h3>Outreach safety</h3><p>LaunchReach does not send real outreach. Test sending is only allowed to the candidate email in your profile.</p><div className="safe-box"><CheckCircle2 size={18}/><div><strong>Safe test mode</strong><small>SMTP credentials remain server-side and simulated sends are clearly labelled.</small></div></div></div></>}
function Loading(){return <div className="loading">Loading…</div>}
function Empty({text}){return <div className="empty"><div className="empty-icon"><Building2 size={20}/></div><p>{text}</p></div>}
function toArray(v=''){return String(v).split(',').map(v=>v.trim()).filter(Boolean)}

export default function App(){return <BrowserRouter><Shell/></BrowserRouter>}
