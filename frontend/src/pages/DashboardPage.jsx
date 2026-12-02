import {
  ArrowUpRight,
  Clock3,
  Code2,
  FolderOpen,
  LayoutTemplate,
  LoaderCircle,
  MoreHorizontal,
  Plus,
  Sparkles,
  Trash2,
  WandSparkles,
  Zap,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api.js'
import SiteHeader from '../components/SiteHeader.jsx'
import { useAuth } from '../hooks/useAuth.js'

const ideas = [
  'A premium portfolio for a product designer with bold case studies',
  'A modern landing page for an Indian specialty coffee brand',
  'A playful waitlist site for an AI study companion',
  'An editorial website for a sustainable architecture studio',
]

const formatDate = (value) => new Intl.DateTimeFormat('en', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
}).format(new Date(value))

export default function DashboardPage() {
  const { user, setUser } = useAuth()
  const navigate = useNavigate()
  const [projects, setProjects] = useState([])
  const [prompt, setPrompt] = useState('')
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState('')
  const [menuProject, setMenuProject] = useState(null)
  const [features, setFeatures] = useState(null)

  useEffect(() => {
    let active = true
    Promise.allSettled([api('/api/projects'), api('/api/config')]).then(([projectResult, configResult]) => {
      if (!active) return
      if (projectResult.status === 'fulfilled') setProjects(projectResult.value.projects)
      else setError(projectResult.reason.message)
      if (configResult.status === 'fulfilled') setFeatures(configResult.value.features)
      setLoading(false)
    })
    return () => { active = false }
  }, [])

  const generate = async (event) => {
    event.preventDefault()
    if (prompt.trim().length < 10) {
      setError('Add a little more detail so the AI has something useful to build.')
      return
    }
    setError('')
    setGenerating(true)
    try {
      const data = await api('/api/generate', { method: 'POST', body: { prompt } })
      setUser(data.user)
      navigate(`/app/projects/${data.project.id}`)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setGenerating(false)
    }
  }

  const deleteProject = async (project) => {
    if (!window.confirm(`Delete “${project.title}”? This cannot be undone.`)) return
    setMenuProject(null)
    try {
      await api(`/api/projects/${project.id}`, { method: 'DELETE' })
      setProjects((current) => current.filter((item) => item.id !== project.id))
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  return (
    <div className="dashboard-page">
      <SiteHeader workspace />
      <main className="dashboard-shell">
        <section className="dashboard-welcome">
          <div>
            <span className="dashboard-kicker">Your build space</span>
            <h1>Good to see you, {user.name.split(' ')[0]}.</h1>
            <p>What should we bring to life today?</p>
          </div>
          <Link className="credit-card-mini" to="/pricing">
            <span><Zap size={15} /> Available balance</span>
            <strong>{user.credits} <small>credits</small></strong>
            <i>Get more <ArrowUpRight size={14} /></i>
          </Link>
        </section>

        {features && (!features.ai || !features.authentication) && (
          <div className="setup-banner">
            <div><strong>Setup is not finished yet.</strong><span>Configure the backend to enable {features.authentication ? 'AI generation' : 'authentication and project storage'}.</span></div>
            <Code2 size={20} />
          </div>
        )}

        <section className="create-panel">
          <div className="create-panel-heading">
            <div className="create-icon"><WandSparkles size={21} /></div>
            <div><h2>Start with a prompt</h2><p>Audience, mood, sections, interactions—the more context, the better.</p></div>
          </div>
          <form className="prompt-composer" onSubmit={generate}>
            <textarea
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              placeholder="Build a refined portfolio for a motion designer. Dark editorial style, oversized typography, case study grid, and a memorable contact section…"
              maxLength="4000"
              disabled={generating}
            />
            <div className="composer-footer">
              <span>{prompt.length.toLocaleString()} / 4,000</span>
              <button className="button button-primary" disabled={generating || prompt.trim().length < 10}>
                {generating ? <><LoaderCircle className="spin" size={17} /> Building your site…</> : <><Sparkles size={17} /> Generate website</>}
              </button>
            </div>
          </form>
          <div className="idea-row">
            <span>Try an idea</span>
            <div>{ideas.map((idea) => <button key={idea} onClick={() => setPrompt(idea)}>{idea}</button>)}</div>
          </div>
        </section>

        {error && <div className="dashboard-error" role="alert">{error}{user.credits === 0 && <Link to="/pricing">View packs</Link>}</div>}

        <section className="projects-section">
          <div className="projects-heading">
            <div><h2>Your projects</h2><p>{projects.length ? `${projects.length} saved ${projects.length === 1 ? 'project' : 'projects'}` : 'Your creations will appear here'}</p></div>
            <button className="button button-quiet button-small" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}><Plus size={16} /> New project</button>
          </div>

          {loading ? (
            <div className="projects-loading"><LoaderCircle className="spin" /><span>Loading projects</span></div>
          ) : projects.length ? (
            <div className="project-grid">
              {projects.map((project, index) => (
                <article className="project-card" key={project.id}>
                  <Link className={`project-thumb thumb-${index % 4}`} to={`/app/projects/${project.id}`}>
                    <div className="thumb-browser"><span /><span /><span /></div>
                    <div className="thumb-layout"><i /><section><b /><b /><b /></section></div>
                    <div className="project-open"><FolderOpen size={17} /> Open project</div>
                  </Link>
                  <div className="project-card-body">
                    <div>
                      <Link to={`/app/projects/${project.id}`}>{project.title}</Link>
                      <p>{project.summary || 'AI-generated website project'}</p>
                    </div>
                    <button className="icon-button" onClick={() => setMenuProject(menuProject === project.id ? null : project.id)} aria-label="Project options"><MoreHorizontal size={18} /></button>
                    {menuProject === project.id && (
                      <div className="project-menu">
                        <button onClick={() => deleteProject(project)}><Trash2 size={15} /> Delete</button>
                      </div>
                    )}
                    <footer><span><Clock3 size={13} /> {formatDate(project.updatedAt)}</span><span><LayoutTemplate size={13} /> {project.files?.length || 0} files</span></footer>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-projects">
              <div><LayoutTemplate size={26} /></div>
              <h3>Your first project is one prompt away.</h3>
              <p>Start with an idea above and we’ll create the complete first version.</p>
            </div>
          )}
        </section>
      </main>
    </div>
  )
}

