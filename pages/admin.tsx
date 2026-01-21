import { useEffect, useState } from 'react'
import Head from 'next/head'

type Project = { id: string; title: string }
type Feedback = {
  id: string
  name?: string | null
  text: string
  tag?: string | null
  status: string
  imagePath?: string | null
  createdAt: string
  project: { id: string; title: string }
}

export default function AdminDashboard() {
  const [isAdmin, setIsAdmin] = useState(false)
  const [loading, setLoading] = useState(true)
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [filters, setFilters] = useState({ projectId: '', tag: '', status: '' })
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null)

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000)
  }

  const getAuthHeaders = () => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
    return token ? { Authorization: `Bearer ${token}` } : {}
  }

  useEffect(() => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
    const opts: any = { method: 'GET' }
    if (token) opts.headers = { Authorization: `Bearer ${token}` }
    else opts.credentials = 'include'

    fetch('/api/admin/me', opts)
      .then((r) => {
        if (r.ok) {
          setIsAdmin(true)
          fetchProjects()
        } else {
          setIsAdmin(false)
        }
        setLoading(false)
      })
      .catch(() => {
        setIsAdmin(false)
        setLoading(false)
      })
  }, [])

  useEffect(() => {
    if (isAdmin) fetchFeedbacks()
  }, [isAdmin, page, filters])

  async function fetchProjects() {
    const res = await fetch('/api/projects')
    const data = await res.json()
    setProjects(data)
  }

  async function createProject() {
    const title = prompt('Nombre del proyecto:')
    if (!title) return
    const res = await fetch('/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders() } as any,
      credentials: 'include',
      body: JSON.stringify({ title }),
    })
    if (res.ok) {
      showToast('Proyecto creado')
      fetchProjects()
    } else {
      showToast('Error al crear proyecto', 'error')
    }
  }

  async function deleteProject(id: string) {
    const res = await fetch(`/api/projects/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders() as any,
      credentials: 'include',
    })
    if (res.ok) {
      showToast('Proyecto eliminado')
      fetchProjects()
    } else {
      showToast('Error al eliminar proyecto', 'error')
    }
  }


  async function fetchFeedbacks() {
    const params = new URLSearchParams({ page: String(page), limit: '15' })
    if (filters.projectId) params.append('projectId', filters.projectId)
    if (filters.tag) params.append('tag', filters.tag)
    if (filters.status) params.append('status', filters.status)

    const res = await fetch(`/api/admin/feedback?${params}`, {
      headers: getAuthHeaders() as any,
      credentials: 'include',
    })
    if (res.ok) {
      const data = await res.json()
      setFeedbacks(data.feedbacks)
      setTotal(data.total)
    }
  }

  async function updateStatus(id: string, status: string) {
    const res = await fetch('/api/admin/feedback', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders() } as any,
      credentials: 'include',
      body: JSON.stringify({ id, status }),
    })
    if (res.ok) {
      showToast(`Estado actualizado a "${status}"`)
      fetchFeedbacks()
    } else {
      showToast('Error al actualizar', 'error')
    }
  }

  async function deleteFeedback(id: string) {
    if (!confirm('¿Eliminar este feedback?')) return
    const res = await fetch('/api/admin/feedback', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders() } as any,
      credentials: 'include',
      body: JSON.stringify({ id }),
    })
    if (res.ok) {
      showToast('Feedback eliminado')
      fetchFeedbacks()
    } else {
      showToast('Error al eliminar', 'error')
    }
  }

  function exportData(format: 'json' | 'csv') {
    if (format === 'json') {
      const blob = new Blob([JSON.stringify(feedbacks, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'feedbacks.json'
      a.click()
    } else {
      const headers = ['ID', 'Proyecto', 'Nombre', 'Comentario', 'Tag', 'Estado', 'Fecha']
      const rows = feedbacks.map((f) => [
        f.id,
        f.project?.title || '',
        f.name || 'Anónimo',
        `"${f.text.replace(/"/g, '""')}"`,
        f.tag || 'General',
        f.status,
        new Date(f.createdAt).toLocaleString(),
      ])
      const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
      const blob = new Blob([csv], { type: 'text/csv' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'feedbacks.csv'
      a.click()
    }
    showToast(`Exportado como ${format.toUpperCase()}`)
  }

  async function adminLogin() {
    const pass = prompt('Clave admin:')
    if (!pass) return
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ password: pass }),
    })
    if (res.ok) {
      const body = await res.json()
      if (body.token) localStorage.setItem('token', body.token)
      setIsAdmin(true)
      showToast('Login exitoso')
      fetchProjects()
    } else {
      showToast('Login fallido', 'error')
    }
  }

  const totalPages = Math.ceil(total / 15)

  if (loading) {
    return (
      <div className="admin-loading">
        <div className="spinner"></div>
        <p>Cargando...</p>
      </div>
    )
  }

  if (!isAdmin) {
    return (
      <div className="admin-login-page">
        <Head>
          <title>Admin Login | Feedback Hub</title>
        </Head>
        <div className="login-card">
          <h1>🔐 Admin Login</h1>
          <p>Ingresa como administrador para ver el panel.</p>
          <button onClick={adminLogin} className="btn-primary">
            Iniciar Sesión
          </button>
          <a href="/" className="back-link">← Volver al sitio público</a>
        </div>
      </div>
    )
  }

  return (
    <div className="admin-page">
      <Head>
        <title>Admin Dashboard | Feedback Hub</title>
      </Head>

      {/* Toast */}
      {toast && (
        <div className={`toast toast-${toast.type}`}>
          {toast.message}
        </div>
      )}

      {/* Header */}
      <header className="admin-header">
        <div className="header-left">
          <h1>📊 Panel de Admin</h1>
          <span className="badge">{total} feedbacks</span>
        </div>
        <div className="header-right">
          <button onClick={() => exportData('csv')} className="btn-secondary">
            📥 CSV
          </button>
          <button onClick={() => exportData('json')} className="btn-secondary">
            📥 JSON
          </button>
          <a href="/" className="btn-outline">🏠 Sitio</a>
        </div>
      </header>

      {/* Projects Management */}
      <div className="projects-bar">
        <span className="projects-label">📁 Proyectos:</span>
        {projects.map((p) => (
          <div key={p.id} className="project-chip">
            <span>{p.title}</span>
            <button
              onClick={() => {
                const confirmName = prompt(`Para eliminar "${p.title}", escribe el nombre del proyecto:`);
                if (confirmName === p.title) {
                  deleteProject(p.id);
                } else if (confirmName !== null) {
                  showToast('Nombre incorrecto, eliminación cancelada', 'error');
                }
              }}
              className="chip-delete"
              title="Eliminar proyecto"
            >
              ×
            </button>
          </div>
        ))}
        <button onClick={createProject} className="btn-add-project">
          + Nuevo
        </button>
      </div>

      {/* Filters */}
      <div className="filters-bar">
        <select
          value={filters.projectId}
          onChange={(e) => setFilters({ ...filters, projectId: e.target.value })}
        >
          <option value="">Todos los proyectos</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>{p.title}</option>
          ))}
        </select>

        <select
          value={filters.tag}
          onChange={(e) => setFilters({ ...filters, tag: e.target.value })}
        >
          <option value="">Todos los tags</option>
          <option value="General">General</option>
          <option value="UI">UI</option>
          <option value="Bug">Bug</option>
          <option value="Performance">Performance</option>
        </select>

        <select
          value={filters.status}
          onChange={(e) => setFilters({ ...filters, status: e.target.value })}
        >
          <option value="">Todos los estados</option>
          <option value="pending">🟡 Pendiente</option>
          <option value="reviewed">🔵 Revisado</option>
          <option value="resolved">🟢 Resuelto</option>
        </select>

        <button onClick={() => setFilters({ projectId: '', tag: '', status: '' })} className="btn-ghost">
          Limpiar filtros
        </button>
      </div>

      {/* Table */}
      <div className="table-container">
        <table className="feedback-table">
          <thead>
            <tr>
              <th>Estado</th>
              <th>Proyecto</th>
              <th>Comentario</th>
              <th>Imagen</th>
              <th>Autor</th>
              <th>Tag</th>
              <th>Fecha</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {feedbacks.map((f) => (
              <tr key={f.id} className={`status-${f.status}`}>
                <td>
                  <select
                    value={f.status}
                    onChange={(e) => updateStatus(f.id, e.target.value)}
                    className="status-select"
                  >
                    <option value="pending">🟡 Pendiente</option>
                    <option value="reviewed">🔵 Revisado</option>
                    <option value="resolved">🟢 Resuelto</option>
                  </select>
                </td>
                <td className="project-cell">{f.project?.title || '—'}</td>
                <td className="text-cell">{f.text}</td>
                <td className="image-cell">
                  {f.imagePath ? (
                    <a href={f.imagePath} target="_blank" rel="noopener noreferrer">
                      <img src={f.imagePath} alt="img" className="table-thumbnail" />
                    </a>
                  ) : <span className="no-image">—</span>}
                </td>
                <td>{f.name || 'Anónimo'}</td>
                <td><span className={`tag tag-${(f.tag || 'General').toLowerCase()}`}>{f.tag || 'General'}</span></td>
                <td className="date-cell">{new Date(f.createdAt).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</td>
                <td className="actions-cell">
                  {f.status !== 'resolved' && (
                    <button onClick={() => updateStatus(f.id, 'resolved')} className="btn-success-small" title="Marcar como resuelto">
                      ✅
                    </button>
                  )}
                  <button onClick={() => deleteFeedback(f.id)} className="btn-danger-small" title="Eliminar">
                    🗑️
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="pagination">
          <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>
            ← Anterior
          </button>
          <span>Página {page} de {totalPages}</span>
          <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}>
            Siguiente →
          </button>
        </div>
      )}

      <style jsx>{`
        .admin-page {
          min-height: 100vh;
          background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
          color: #f1f5f9;
        }

        .admin-loading {
          min-height: 100vh;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
          color: #f1f5f9;
        }

        .spinner {
          width: 40px;
          height: 40px;
          border: 3px solid rgba(255,255,255,0.1);
          border-top-color: #3b82f6;
          border-radius: 50%;
          animation: spin 0.8s linear infinite;
        }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        .admin-login-page {
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
        }

        .login-card {
          background: rgba(255, 255, 255, 0.05);
          backdrop-filter: blur(12px);
          border: 1px solid rgba(255, 255, 255, 0.1);
          border-radius: 16px;
          padding: 48px;
          text-align: center;
          color: #f1f5f9;
        }

        .login-card h1 {
          font-size: 28px;
          margin-bottom: 12px;
        }

        .login-card p {
          color: #94a3b8;
          margin-bottom: 24px;
        }

        .back-link {
          display: block;
          margin-top: 16px;
          color: #64748b;
          text-decoration: none;
        }

        .back-link:hover {
          color: #94a3b8;
        }

        .admin-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 20px 32px;
          background: rgba(255, 255, 255, 0.03);
          border-bottom: 1px solid rgba(255, 255, 255, 0.06);
        }

        .header-left {
          display: flex;
          align-items: center;
          gap: 16px;
        }

        .header-left h1 {
          font-size: 22px;
          font-weight: 600;
          margin: 0;
        }

        .badge {
          background: linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%);
          padding: 4px 12px;
          border-radius: 20px;
          font-size: 13px;
          font-weight: 500;
        }

        .header-right {
          display: flex;
          gap: 8px;
        }

        .btn-primary {
          background: linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%);
          color: white;
          border: none;
          padding: 12px 24px;
          border-radius: 10px;
          font-size: 15px;
          font-weight: 500;
          cursor: pointer;
          transition: transform 0.2s, box-shadow 0.2s;
        }

        .btn-primary:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 20px rgba(59, 130, 246, 0.3);
        }

        .btn-secondary {
          background: rgba(255, 255, 255, 0.08);
          color: #e2e8f0;
          border: 1px solid rgba(255, 255, 255, 0.1);
          padding: 8px 16px;
          border-radius: 8px;
          font-size: 14px;
          cursor: pointer;
          transition: background 0.2s;
        }

        .btn-secondary:hover {
          background: rgba(255, 255, 255, 0.12);
        }

        .btn-outline {
          background: transparent;
          color: #94a3b8;
          border: 1px solid rgba(255, 255, 255, 0.15);
          padding: 8px 16px;
          border-radius: 8px;
          font-size: 14px;
          cursor: pointer;
          text-decoration: none;
          transition: all 0.2s;
        }

        .btn-outline:hover {
          border-color: #3b82f6;
          color: #3b82f6;
        }

        .btn-ghost {
          background: transparent;
          color: #64748b;
          border: none;
          padding: 8px 16px;
          border-radius: 8px;
          font-size: 14px;
          cursor: pointer;
          transition: color 0.2s;
        }

        .btn-ghost:hover {
          color: #94a3b8;
        }

        .projects-bar {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 16px 32px;
          background: rgba(255, 255, 255, 0.02);
          border-bottom: 1px solid rgba(255, 255, 255, 0.05);
          flex-wrap: wrap;
        }

        .projects-label {
          color: #64748b;
          font-size: 13px;
          font-weight: 500;
        }

        .project-chip {
          display: flex;
          align-items: center;
          gap: 6px;
          background: rgba(99, 102, 241, 0.15);
          border: 1px solid rgba(99, 102, 241, 0.3);
          padding: 6px 10px;
          border-radius: 20px;
          font-size: 13px;
          color: #a5b4fc;
        }

        .chip-delete {
          background: none;
          border: none;
          color: #94a3b8;
          font-size: 16px;
          cursor: pointer;
          padding: 0;
          width: 18px;
          height: 18px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 50%;
          transition: all 0.2s;
        }

        .chip-delete:hover {
          background: rgba(239, 68, 68, 0.3);
          color: #f87171;
        }

        .btn-add-project {
          background: rgba(34, 197, 94, 0.15);
          border: 1px dashed rgba(34, 197, 94, 0.4);
          color: #4ade80;
          padding: 6px 12px;
          border-radius: 20px;
          font-size: 13px;
          cursor: pointer;
          transition: all 0.2s;
        }

        .btn-add-project:hover {
          background: rgba(34, 197, 94, 0.25);
          border-style: solid;
        }

        .filters-bar {
          display: flex;
          gap: 12px;
          padding: 20px 32px;
          flex-wrap: wrap;
        }

        .filters-bar select {
          background: rgba(255, 255, 255, 0.06);
          color: #e2e8f0;
          border: 1px solid rgba(255, 255, 255, 0.1);
          padding: 10px 16px;
          border-radius: 8px;
          font-size: 14px;
          cursor: pointer;
          min-width: 180px;
        }

        .table-container {
          padding: 0 32px;
          overflow-x: auto;
        }

        .feedback-table {
          width: 100%;
          border-collapse: collapse;
          background: rgba(255, 255, 255, 0.03);
          border-radius: 12px;
          overflow: hidden;
        }

        .feedback-table th {
          background: rgba(255, 255, 255, 0.05);
          padding: 14px 16px;
          text-align: left;
          font-weight: 500;
          font-size: 13px;
          color: #94a3b8;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        .feedback-table td {
          padding: 16px;
          border-top: 1px solid rgba(255, 255, 255, 0.05);
          font-size: 14px;
        }

        .feedback-table tr:hover {
          background: rgba(255, 255, 255, 0.02);
        }

        .status-select {
          background: rgba(0, 0, 0, 0.3);
          color: inherit;
          border: 1px solid rgba(255, 255, 255, 0.1);
          padding: 6px 10px;
          border-radius: 6px;
          font-size: 13px;
          cursor: pointer;
        }

        .project-cell {
          color: #a5b4fc;
          font-weight: 500;
        }

        .text-cell {
          max-width: 300px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .date-cell {
          color: #64748b;
          font-size: 13px;
        }

        .tag {
          display: inline-block;
          padding: 4px 10px;
          border-radius: 6px;
          font-size: 12px;
          font-weight: 500;
        }

        .tag-general { background: #334155; color: #cbd5e1; }
        .tag-ui { background: #1e3a5f; color: #93c5fd; }
        .tag-bug { background: #4c0519; color: #fda4af; }
        .tag-performance { background: #365314; color: #bef264; }

        .btn-danger-small {
          background: rgba(239, 68, 68, 0.15);
          color: #f87171;
          border: none;
          padding: 6px 10px;
          border-radius: 6px;
          cursor: pointer;
          transition: background 0.2s;
        }

        .btn-danger-small:hover {
          background: rgba(239, 68, 68, 0.25);
        }

        .btn-success-small {
          background: rgba(34, 197, 94, 0.15);
          color: #4ade80;
          border: none;
          padding: 6px 10px;
          border-radius: 6px;
          cursor: pointer;
          transition: background 0.2s;
        }

        .btn-success-small:hover {
          background: rgba(34, 197, 94, 0.25);
        }

        .actions-cell {
          display: flex;
          gap: 6px;
        }

        /* Status row colors */
        .status-pending {
          background: linear-gradient(90deg, rgba(234, 179, 8, 0.2) 0%, rgba(234, 179, 8, 0.05) 100%);
          border-left: 4px solid #eab308;
        }

        .status-pending:hover {
          background: linear-gradient(90deg, rgba(234, 179, 8, 0.28) 0%, rgba(234, 179, 8, 0.1) 100%);
        }

        .status-reviewed {
          background: linear-gradient(90deg, rgba(59, 130, 246, 0.2) 0%, rgba(59, 130, 246, 0.05) 100%);
          border-left: 4px solid #3b82f6;
        }

        .status-reviewed:hover {
          background: linear-gradient(90deg, rgba(59, 130, 246, 0.28) 0%, rgba(59, 130, 246, 0.1) 100%);
        }

        .status-resolved {
          background: linear-gradient(90deg, rgba(34, 197, 94, 0.2) 0%, rgba(34, 197, 94, 0.05) 100%);
          border-left: 4px solid #22c55e;
        }

        .status-resolved:hover {
          background: linear-gradient(90deg, rgba(34, 197, 94, 0.28) 0%, rgba(34, 197, 94, 0.1) 100%);
        }

        .table-thumbnail {
          width: 40px;
          height: 40px;
          object-fit: cover;
          border-radius: 4px;
          border: 1px solid rgba(255, 255, 255, 0.1);
          transition: transform 0.2s;
        }

        .table-thumbnail:hover {
          transform: scale(2.5);
          z-index: 10;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.5);
          border-color: rgba(255, 255, 255, 0.3);
        }

        .image-cell {
          text-align: center;
          width: 60px;
        }

        .no-image {
          color: #64748b;
          font-size: 12px;
        }

        .pagination {
          display: flex;
          justify-content: center;
          align-items: center;
          gap: 16px;
          padding: 24px;
        }

        .pagination button {
          background: rgba(255, 255, 255, 0.08);
          color: #e2e8f0;
          border: 1px solid rgba(255, 255, 255, 0.1);
          padding: 10px 20px;
          border-radius: 8px;
          cursor: pointer;
          transition: background 0.2s;
        }

        .pagination button:disabled {
          opacity: 0.4;
          cursor: not-allowed;
        }

        .pagination button:not(:disabled):hover {
          background: rgba(255, 255, 255, 0.12);
        }

        .pagination span {
          color: #94a3b8;
        }

        .toast {
          position: fixed;
          top: 24px;
          right: 24px;
          padding: 14px 24px;
          border-radius: 10px;
          font-size: 14px;
          font-weight: 500;
          animation: slideIn 0.3s ease;
          z-index: 1000;
        }

        .toast-success {
          background: linear-gradient(135deg, #059669 0%, #10b981 100%);
          color: white;
        }

        .toast-error {
          background: linear-gradient(135deg, #dc2626 0%, #ef4444 100%);
          color: white;
        }

        @keyframes slideIn {
          from { transform: translateX(100%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }

        @media (max-width: 768px) {
          .admin-header {
            flex-direction: column;
            gap: 16px;
          }

          .filters-bar {
            flex-direction: column;
          }

          .filters-bar select {
            width: 100%;
          }

          .text-cell {
            max-width: 150px;
          }
        }
      `}</style>
    </div>
  )
}
