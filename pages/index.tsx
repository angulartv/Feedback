import { useEffect, useState, useRef } from 'react'

type Project = { id: string; title: string }
type Feedback = { id: string; name?: string | null; text: string; tag?: string | null; x?: number | null; y?: number | null; imagePath?: string | null }

export default function Home() {
  const [projects, setProjects] = useState<Project[]>([])
  const [active, setActive] = useState<string | null>(null)
  const [isAdmin, setIsAdmin] = useState<boolean>(false)
  const [imageSrc, setImageSrc] = useState<string | null>(null)
  const [comments, setComments] = useState<Feedback[]>([])
  const nameRef = useRef<HTMLInputElement | null>(null)
  const textRef = useRef<HTMLTextAreaElement | null>(null)
  const tagRef = useRef<HTMLSelectElement | null>(null)
  const fileRef = useRef<HTMLInputElement | null>(null)
  const screenRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => { fetch('/api/projects').then(r => r.json()).then(data => { setProjects(data); if (data[0]) setActive(data[0].id); fetchFeedbackFor(data[0]?.id); }) }, [])

  useEffect(() => {
    // check admin via token in localStorage or cookie
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    const opts: any = { method: 'GET' };
    if (token) opts.headers = { Authorization: `Bearer ${token}` };
    else opts.credentials = 'include';
    fetch('/api/admin/me', opts).then(r => {
      if (r.ok) setIsAdmin(true)
      else setIsAdmin(false)
    }).catch(() => setIsAdmin(false))
  }, [])

  async function fetchFeedbackFor(pid?: string) { if (!pid) return; const all = await fetch('/api/projects').then(r => r.json()); const project = all.find((p: any) => p.id === pid); setComments(project?.feedback || []); if (project && project.feedback.some((f: any) => f.imagePath)) setImageSrc(project.feedback.find((f: any) => f.imagePath)?.imagePath || null); }

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) { const f = e.target.files?.[0]; if (!f) return; const reader = new FileReader(); reader.onload = () => setImageSrc(String(reader.result)); reader.readAsDataURL(f); }

  async function sendComment() {
    if (!active) return alert('Selecciona proyecto'); const text = textRef.current?.value || ''; if (!text.trim()) return alert('Escribe feedback'); const name = nameRef.current?.value || '';
    const payload: any = { projectId: active, name: name || null, text, tag: tagRef.current?.value }
    // if image shown is data url, include it
    if (imageSrc && imageSrc.startsWith('data:')) payload.imageBase64 = imageSrc;
    const res = await fetch('/api/feedback', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    if (res.ok) { textRef.current!.value = ''; nameRef.current!.value = ''; const fb = await res.json(); setComments(prev => [...prev, fb]); if (fb.imagePath) setImageSrc(fb.imagePath); }
  }

  // clicking on image to add pin
  function handleImageClick(e: React.MouseEvent) { if (!screenRef.current || !imageSrc) return; const rect = screenRef.current.getBoundingClientRect(); const x = (e.clientX - rect.left) / rect.width; const y = (e.clientY - rect.top) / rect.height; const note = prompt('Comentario (breve):'); if (!note) return; const payload: any = { projectId: active, text: note, x, y }; const name = prompt('Nombre (opcional):'); if (name) payload.name = name; fetch('/api/feedback', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }).then(r => r.json()).then(fb => setComments(prev => [...prev, fb])); }

  // admin: login and create project
  async function adminLogin() {
    const pass = prompt('Clave admin:')
    if (!pass) return
    const res = await fetch('/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify({ password: pass }) })
    if (res.ok) {
      const body = await res.json();
      if (body.token) localStorage.setItem('token', body.token);
      setIsAdmin(true);
      alert('Login ok')
    } else { setIsAdmin(false); alert('Login fallido') }
  }

  async function createProject() {
    if (!isAdmin) return alert('Necesitas ser admin');
    const title = prompt('Nombre del proyecto:'); if (!title) return;
    const token = localStorage.getItem('token');
    const headers: any = { 'Content-Type': 'application/json' };
    const opts: any = { method: 'POST', headers, body: JSON.stringify({ title }) };
    if (token) headers.Authorization = `Bearer ${token}`; else opts.credentials = 'include';
    const res = await fetch('/api/projects', opts);
    if (res.ok) { const p = await res.json(); setProjects(prev => [...prev, p]); setActive(p.id); alert('Proyecto creado') } else { alert('Error creando proyecto') }
  }

  async function deleteProject(id: string) {
    if (!isAdmin) return alert('Necesitas ser admin');
    if (!confirm('Confirmar eliminación del proyecto?')) return;
    const token = localStorage.getItem('token');
    const headers: any = {};
    const opts: any = { method: 'DELETE', headers };
    if (token) headers.Authorization = `Bearer ${token}`; else opts.credentials = 'include';
    const res = await fetch(`/api/projects/${id}`, opts);
    if (res.ok) { setProjects(prev => prev.filter(p => p.id !== id)); if (active === id) setActive(prev => prev ? null : null); alert('Proyecto eliminado') }
    else { const txt = await res.text(); alert('Error eliminando proyecto: ' + txt) }
  }

  async function adminLogout() {
    // call server to clear cookie and clear local token
    await fetch('/api/admin/logout', { method: 'POST', credentials: 'include' });
    localStorage.removeItem('token');
    setIsAdmin(false);
    alert('Logout realizado');
  }

  return (
    <div>
      <header>
        <h1>Feedback Hub</h1>
        <div className="header-right">
          <span className="mode">Modo público · Feedback anónimo</span>
          <button onClick={adminLogin} className="btn small">Admin</button>
          {isAdmin && (
            <>
              <a href="/admin" className="btn small" style={{ marginLeft: 8, textDecoration: 'none' }}>📊 Panel</a>
              <button onClick={createProject} className="btn small" style={{ marginLeft: 8 }}>Nuevo proyecto</button>
              <button onClick={adminLogout} className="btn small" style={{ marginLeft: 8 }}>Logout</button>
            </>
          )}
        </div>
      </header>


      <div className="container">
        <aside>
          <h3>Proyectos</h3>
          <ul>
            {projects.map(p => (
              <li key={p.id} className={p.id === active ? 'project-item active' : ''}>
                <span style={{ cursor: 'pointer' }} onClick={() => { setActive(p.id); fetchFeedbackFor(p.id); }}>{p.title}</span>
              </li>
            ))}
          </ul>
        </aside>

        <main>
          <div className="project-header">
            <h2>{projects.find(p => p.id === active)?.title ?? 'Selecciona proyecto'}</h2>
            <div>
              <label className="file-btn">
                <input ref={fileRef} onChange={handleFile} type="file" accept="image/*" hidden />
                <span className="btn">Subir captura</span>
              </label>
            </div>
          </div>

          <div className="feedback-layout">
            <div className="screen" id="screen-area">
              <h3>Captura / Pantalla</h3>
              <div id="screen-wrap" className="screen-placeholder" ref={screenRef} onClick={handleImageClick}>
                {imageSrc ? <img src={imageSrc} alt="captura" /> : 'Sube o arrastra una captura aquí'}
              </div>
            </div>

            <div className="comments">
              <h3>Comentarios</h3>
              <div id="comments-list">
                {comments.map(c => (
                  <div key={c.id} className="comment">
                    <div className="comment-header">
                      <strong>{c.name || 'Anónimo'}</strong>
                      <span className="tag">{c.tag || 'General'}</span>
                      {c.imagePath && <span className="image-badge">📷</span>}
                    </div>
                    <p>{c.text}</p>
                    {c.imagePath && (
                      <a href={c.imagePath} target="_blank" rel="noopener noreferrer" className="comment-image-link">
                        <img src={c.imagePath} alt="Captura adjunta" className="comment-thumbnail" />
                      </a>
                    )}
                  </div>
                ))}
              </div>

              <div className="comment-form">
                <input ref={nameRef} placeholder="Nombre (opcional)" />
                <textarea ref={textRef} rows={3} placeholder="Escribe tu feedback…" />
                <div className="row">
                  <select ref={tagRef} defaultValue="General">
                    <option>General</option>
                    <option>UI</option>
                    <option>Bug</option>
                    <option>Performance</option>
                  </select>
                  <button onClick={sendComment} className="btn">Enviar feedback</button>
                </div>
              </div>
            </div>
          </div>

        </main>
      </div>
    </div>
  )
}
