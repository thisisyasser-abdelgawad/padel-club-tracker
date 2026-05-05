import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../supabase'
import { Plus, Users, ChevronRight, Trash2, X } from 'lucide-react'

export default function GroupsPage() {
  const [groups, setGroups] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [name, setName] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => { fetchGroups() }, [])

  async function fetchGroups() {
    setLoading(true)
    const { data } = await supabase
      .from('groups')
      .select('*, players(count), sessions(count)')
      .order('created_at', { ascending: false })
    setGroups(data || [])
    setLoading(false)
  }

  async function createGroup() {
    if (!name.trim()) return
    setSaving(true)
    await supabase.from('groups').insert({ name: name.trim() })
    setName('')
    setShowModal(false)
    setSaving(false)
    fetchGroups()
  }

  async function deleteGroup(id, e) {
    e.preventDefault()
    e.stopPropagation()
    if (!confirm('Delete this group and all its data?')) return
    await supabase.from('groups').delete().eq('id', id)
    fetchGroups()
  }

  return (
    <div className="fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 28 }}>
        <div>
          <h1 style={{ fontFamily: 'var(--sans)', fontWeight: 800, fontSize: 28, letterSpacing: '-0.03em', color: 'var(--green)' }}>Your Groups</h1>
          <p style={{ color: 'var(--text-light)', fontSize: 12, marginTop: 4 }}>Create groups for each padel crew you play with</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          <Plus size={14} /> New Group
        </button>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 60, color: 'var(--text-light)', fontSize: 13 }}>Loading...</div>
      ) : groups.length === 0 ? (
        <div className="card" style={{ padding: 60, textAlign: 'center' }}>
          <div style={{ fontSize: 40, marginBottom: 16 }}>🎾</div>
          <div style={{ fontFamily: 'var(--sans)', fontWeight: 700, fontSize: 18, color: 'var(--green)', marginBottom: 8 }}>No groups yet</div>
          <p style={{ color: 'var(--text-light)', fontSize: 13, marginBottom: 24 }}>Create your first group to start tracking games</p>
          <button className="btn btn-primary btn-lg" onClick={() => setShowModal(true)}>
            <Plus size={14} /> Create a Group
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 12 }}>
          {groups.map(g => (
            <Link key={g.id} to={`/group/${g.id}`} style={{ textDecoration: 'none' }}>
              <div className="card" style={{ padding: '18px 22px', display: 'flex', alignItems: 'center', gap: 16, transition: 'box-shadow 0.15s', cursor: 'pointer' }}
                onMouseEnter={e => e.currentTarget.style.boxShadow = 'var(--shadow-md)'}
                onMouseLeave={e => e.currentTarget.style.boxShadow = 'var(--shadow)'}>
                <div style={{ width: 44, height: 44, borderRadius: 10, background: 'var(--green-pale)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Users size={20} color="var(--green)" />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontFamily: 'var(--sans)', fontWeight: 700, fontSize: 16, color: 'var(--green)' }}>{g.name}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-light)', marginTop: 3 }}>
                    {g.players?.[0]?.count ?? 0} players · {g.sessions?.[0]?.count ?? 0} sessions
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <button className="btn btn-danger btn-sm" onClick={(e) => deleteGroup(g.id, e)}>
                    <Trash2 size={12} />
                  </button>
                  <ChevronRight size={18} color="var(--text-light)" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200, padding: 20 }}>
          <div className="card fade-in" style={{ width: '100%', maxWidth: 420, padding: 28 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <div style={{ fontFamily: 'var(--sans)', fontWeight: 700, fontSize: 18, color: 'var(--green)' }}>New Group</div>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowModal(false)}><X size={14} /></button>
            </div>
            <input className="input" placeholder="e.g. Friday Crew, Work Team..." value={name} onChange={e => setName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && createGroup()} autoFocus />
            <div style={{ display: 'flex', gap: 8, marginTop: 16, justifyContent: 'flex-end' }}>
              <button className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={createGroup} disabled={saving || !name.trim()}>
                {saving ? 'Creating...' : 'Create Group'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
