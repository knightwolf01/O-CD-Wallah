import JSZip from 'jszip'
import {
  ArrowLeft,
  Check,
  Code2,
  Copy,
  Download,
  Eye,
  FileCode2,
  LoaderCircle,
  Maximize2,
  Monitor,
  Plus,
  Save,
  Send,
  Smartphone,
  Sparkles,
  Tablet,
  Trash2,
  X,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../api.js'
import LoadingScreen from '../components/LoadingScreen.jsx'
import Logo from '../components/Logo.jsx'
import { useAuth } from '../hooks/useAuth.js'

const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

function createPreview(files) {
  const htmlFile = files.find((file) => file.path.toLowerCase() === 'index.html')
    || files.find((file) => file.language === 'html')
  if (!htmlFile) return '<!doctype html><html><body style="font-family:system-ui;padding:3rem"><h1>No HTML file found</h1></body></html>'

  let html = htmlFile.content
  files.filter((file) => file.language === 'css' || file.path.endsWith('.css')).forEach((file) => {
    const fileName = escapeRegExp(file.path)
    const linkPattern = new RegExp(`<link[^>]+href=["'](?:\\./)?${fileName}["'][^>]*>`, 'gi')
    if (linkPattern.test(html)) html = html.replace(linkPattern, `<style data-source="${file.path}">${file.content}</style>`)
    else html = html.replace(/<\/head>/i, `<style data-source="${file.path}">${file.content}</style></head>`)
  })

  files.filter((file) => file.language === 'javascript' || file.path.endsWith('.js')).forEach((file) => {
    const fileName = escapeRegExp(file.path)
    const scriptPattern = new RegExp(`<script[^>]+src=["'](?:\\./)?${fileName}["'][^>]*><\\/script>`, 'gi')
    if (scriptPattern.test(html)) html = html.replace(scriptPattern, `<script data-source="${file.path}">${file.content}</script>`)
    else html = html.replace(/<\/body>/i, `<script data-source="${file.path}">${file.content}</script></body>`)
  })

  return html
}

const languageFromPath = (path) => {
  const extension = path.split('.').pop()?.toLowerCase()
  return ({ html: 'html', css: 'css', js: 'javascript', json: 'json', md: 'markdown' })[extension] || 'text'
}

export default function BuilderPage() {
  const { projectId } = useParams()
  const navigate = useNavigate()
  const { user, setUser } = useAuth()
  const [project, setProject] = useState(null)
  const [files, setFiles] = useState([])
  const [activePath, setActivePath] = useState('')
  const [prompt, setPrompt] = useState('')
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [saving, setSaving] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [message, setMessage] = useState('')
  const [device, setDevice] = useState('desktop')
  const [workspaceMode, setWorkspaceMode] = useState('split')
  const [fullscreen, setFullscreen] = useState(false)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    let active = true
    api(`/api/projects/${projectId}`)
      .then((data) => {
        if (!active) return
        setProject(data.project)
        setFiles(data.project.files || [])
        setActivePath(data.project.files?.[0]?.path || '')
      })
      .catch((error) => active && setMessage(error.message))
      .finally(() => active && setLoading(false))
    return () => { active = false }
  }, [projectId])

  const activeFile = files.find((file) => file.path === activePath) || files[0]
  const preview = useMemo(() => createPreview(files), [files])

  const updateActiveFile = (content) => {
    setFiles((current) => current.map((file) => file.path === activeFile.path ? { ...file, content } : file))
    setDirty(true)
  }

  const save = async () => {
    setSaving(true)
    setMessage('')
    try {
      const data = await api(`/api/projects/${projectId}`, {
        method: 'PATCH',
        body: { title: project.title, files },
      })
      setProject((current) => ({ ...current, ...data.project }))
      setDirty(false)
      setMessage('Saved')
      window.setTimeout(() => setMessage((current) => current === 'Saved' ? '' : current), 1800)
    } catch (error) {
      setMessage(error.message)
    } finally {
      setSaving(false)
    }
  }

  const refine = async (event) => {
    event?.preventDefault()
    if (prompt.trim().length < 10) {
      setMessage('Describe the change in at least 10 characters.')
      return
    }
    setGenerating(true)
    setMessage('')
    try {
      if (dirty) await save()
      const data = await api('/api/generate', {
        method: 'POST',
        body: { prompt, projectId },
      })
      setProject(data.project)
      setFiles(data.project.files)
      setActivePath(data.project.files.some((file) => file.path === activePath) ? activePath : data.project.files[0]?.path)
      setUser(data.user)
      setPrompt('')
      setDirty(false)
    } catch (error) {
      setMessage(error.message)
    } finally {
      setGenerating(false)
    }
  }

  const addFile = () => {
    const path = window.prompt('New file name (for example, about.html)')?.trim()
    if (!path) return
    if (!/^[\w./-]+$/.test(path) || path.includes('..') || files.some((file) => file.path === path)) {
      setMessage('Use a unique, safe file name.')
      return
    }
    const nextFile = { path, language: languageFromPath(path), content: '' }
    setFiles((current) => [...current, nextFile])
    setActivePath(path)
    setDirty(true)
  }

  const removeFile = () => {
    if (!activeFile || activeFile.path.toLowerCase() === 'index.html') {
      setMessage('index.html is required for the preview.')
      return
    }
    if (!window.confirm(`Delete ${activeFile.path}?`)) return
    const remaining = files.filter((file) => file.path !== activeFile.path)
    setFiles(remaining)
    setActivePath(remaining[0]?.path || '')
    setDirty(true)
  }

  const copyCode = async () => {
    if (!activeFile) return
    await navigator.clipboard.writeText(activeFile.content)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1500)
  }

  const download = async () => {
    const zip = new JSZip()
    files.forEach((file) => zip.file(file.path, file.content))
    const blob = await zip.generateAsync({ type: 'blob' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `${project.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'ocd-wallah-project'}.zip`
    anchor.click()
    URL.revokeObjectURL(url)
  }

  if (loading) return <LoadingScreen label="Loading project" />
  if (!project) {
    return <main className="builder-missing"><Logo /><h1>Project unavailable</h1><p>{message || 'This project may have been removed.'}</p><button className="button button-primary" onClick={() => navigate('/app')}>Back to dashboard</button></main>
  }

  return (
    <div className="builder-page">
      <header className="builder-header">
        <div className="builder-header-left">
          <Link className="icon-button" to="/app" aria-label="Back to dashboard"><ArrowLeft size={18} /></Link>
          <Logo compact />
          <span className="builder-header-divider" />
          <input
            className="project-title-input"
            value={project.title}
            onChange={(event) => { setProject((current) => ({ ...current, title: event.target.value })); setDirty(true) }}
            maxLength="100"
            aria-label="Project title"
          />
          <span className={`save-state ${dirty ? 'is-dirty' : ''}`}>{dirty ? 'Unsaved changes' : message === 'Saved' ? 'Saved' : 'All changes saved'}</span>
        </div>
        <div className="builder-header-actions">
          <Link className="credit-pill" to="/pricing"><span>{user.credits}</span> credits</Link>
          <button className="button button-quiet button-small" onClick={save} disabled={!dirty || saving}>
            {saving ? <LoaderCircle className="spin" size={16} /> : <Save size={16} />} Save
          </button>
          <button className="button button-primary button-small" onClick={download}><Download size={16} /> Export ZIP</button>
        </div>
      </header>

      <div className="workspace-mode-bar">
        <div className="mode-toggle" role="group" aria-label="Workspace view">
          <button aria-pressed={workspaceMode === 'code'} onClick={() => setWorkspaceMode('code')}><Code2 size={15} /> Code</button>
          <button aria-pressed={workspaceMode === 'split'} onClick={() => setWorkspaceMode('split')}>Split</button>
          <button aria-pressed={workspaceMode === 'preview'} onClick={() => setWorkspaceMode('preview')}><Eye size={15} /> Preview</button>
        </div>
      </div>

      <main className={`studio-layout mode-${workspaceMode}`}>
        <aside className="ai-panel">
          <div className="panel-heading">
            <div><span className="panel-icon"><Sparkles size={16} /></span><section><strong>AI Builder</strong></section></div>
          </div>
          <div className="conversation">
            {project.messages?.length ? project.messages.map((entry, index) => (
              <div className={`chat-entry chat-${entry.role}`} key={`${entry.createdAt || ''}-${index}`}>
                <span>{entry.role === 'user' ? 'You' : 'O-CD'}</span>
                <p>{entry.content}</p>
              </div>
            )) : <div className="conversation-empty"><Sparkles size={20} /><p>Ask for a focused change and the AI will update the complete project.</p></div>}
            {generating && <div className="chat-entry chat-assistant chat-thinking"><span>O-CD</span><p><LoaderCircle className="spin" size={15} /> Reworking the experience…</p></div>}
          </div>
          {project.suggestions?.length > 0 && !generating && (
            <div className="suggestion-list">
              <span>Suggested next steps</span>
              {project.suggestions.map((suggestion) => <button key={suggestion} onClick={() => setPrompt(suggestion)}>{suggestion}</button>)}
            </div>
          )}
          <form className="refine-form" onSubmit={refine}>
            <textarea value={prompt} onChange={(event) => setPrompt(event.target.value)} placeholder="Ask for a change…" maxLength="4000" disabled={generating} />
            <div><small>1 credit</small><button disabled={generating || prompt.trim().length < 10} aria-label="Send refinement"><Send size={17} /></button></div>
          </form>
          {message && message !== 'Saved' && <div className="builder-message">{message}</div>}
        </aside>

        <section className="editor-panel">
          <div className="workspace-toolbar">
            <span>Source files</span>
            <div className="editor-tools">
              <button onClick={copyCode} title="Copy active file">{copied ? <Check size={16} /> : <Copy size={16} />}</button>
            </div>
          </div>
          <div className="file-tabs">
            <div className="file-tab-scroll">
              {files.map((file) => (
                <button className={file.path === activeFile?.path ? 'active' : ''} onClick={() => setActivePath(file.path)} key={file.path}>
                  <FileCode2 size={14} /> {file.path}
                </button>
              ))}
            </div>
            <button className="file-action" onClick={addFile} title="Add file"><Plus size={16} /></button>
            <button className="file-action danger" onClick={removeFile} title="Delete active file"><Trash2 size={15} /></button>
          </div>
          <div className="code-editor-wrap">
            <div className="line-rail" aria-hidden="true">{Array.from({ length: Math.max(24, activeFile?.content.split('\n').length || 0) }, (_, index) => <span key={index}>{index + 1}</span>)}</div>
            <textarea
              className="code-editor"
              value={activeFile?.content || ''}
              onChange={(event) => updateActiveFile(event.target.value)}
              spellCheck="false"
              aria-label={`Editing ${activeFile?.path || 'file'}`}
            />
          </div>
        </section>

        <section className="preview-panel">
          <div className="preview-toolbar">
            <span><span className="status-dot" /> Live preview</span>
            <div className="device-toggle">
              <button className={device === 'desktop' ? 'active' : ''} onClick={() => setDevice('desktop')} title="Desktop"><Monitor size={15} /></button>
              <button className={device === 'tablet' ? 'active' : ''} onClick={() => setDevice('tablet')} title="Tablet"><Tablet size={15} /></button>
              <button className={device === 'mobile' ? 'active' : ''} onClick={() => setDevice('mobile')} title="Mobile"><Smartphone size={15} /></button>
              <button onClick={() => setFullscreen(true)} title="Full screen"><Maximize2 size={15} /></button>
            </div>
          </div>
          <div className={`preview-canvas device-${device}`}>
            <iframe title="Generated website preview" srcDoc={preview} sandbox="allow-scripts allow-forms allow-modals allow-popups" />
          </div>
        </section>
      </main>

      {fullscreen && (
        <div className="fullscreen-preview">
          <div><strong>{project.title}</strong><button className="button button-quiet button-small" onClick={() => setFullscreen(false)}><X size={16} /> Close preview</button></div>
          <iframe title="Full-screen generated website preview" srcDoc={preview} sandbox="allow-scripts allow-forms allow-modals allow-popups" />
        </div>
      )}
    </div>
  )
}
