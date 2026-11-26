'use client'
import { useEffect, useMemo, useState } from 'react'
import RolePage from '../../../components/RolePage'
import { currentUser } from '../../../lib/auth'
import { supabase } from '../../../lib/supabase'

type Skill = { id: number; name: string; category?: string | null }
type MySkill = Skill & { proficiency: number }
const LEVELS = [{ value: 1, label: 'Beginner' }, { value: 2, label: 'Basic' }, { value: 3, label: 'Intermediate' }, { value: 4, label: 'Advanced' }, { value: 5, label: 'Expert' }]
const STARTER_SKILLS = [
  ['Communication','Soft skills'],['Teamwork','Soft skills'],['Leadership','Soft skills'],['Problem Solving','Soft skills'],['Critical Thinking','Soft skills'],['Time Management','Soft skills'],['Public Speaking','Soft skills'],['Writing','Soft skills'],
  ['Python','Programming'],['Java','Programming'],['JavaScript','Programming'],['TypeScript','Programming'],['C','Programming'],['C++','Programming'],['C#','Programming'],['Go','Programming'],['Rust','Programming'],['PHP','Programming'],['Ruby','Programming'],['Kotlin','Programming'],['Swift','Programming'],['SQL','Data'],['PostgreSQL','Data'],['MySQL','Data'],['MongoDB','Data'],['Excel','Data'],['Power BI','Data'],['Tableau','Data'],['Data Analysis','Data'],['Machine Learning','AI & Data'],['Deep Learning','AI & Data'],['Natural Language Processing','AI & Data'],['Computer Vision','AI & Data'],['Generative AI','AI & Data'],['Statistics','AI & Data'],
  ['HTML','Web development'],['CSS','Web development'],['React','Web development'],['Next.js','Web development'],['Node.js','Web development'],['Express.js','Web development'],['Tailwind CSS','Web development'],['REST APIs','Web development'],['GraphQL','Web development'],['Git','Tools'],['GitHub','Tools'],['Docker','Tools'],['Kubernetes','Tools'],['Linux','Tools'],['AWS','Cloud'],['Microsoft Azure','Cloud'],['Google Cloud','Cloud'],['Figma','Design'],['UI Design','Design'],['UX Research','Design'],['Adobe Photoshop','Design'],['Video Editing','Creative'],['Content Writing','Creative'],['Digital Marketing','Marketing'],['SEO','Marketing'],['Sales','Business'],['Project Management','Business'],['Agile','Business'],['Accounting','Finance'],['Customer Service','Business'],['Hindi','Languages'],['English','Languages'],['Spanish','Languages']
] as const

export default function Skills() {
  const [catalog, setCatalog] = useState<Skill[]>([])
  const [mine, setMine] = useState<MySkill[]>([])
  const [selectedId, setSelectedId] = useState('')
  const [search, setSearch] = useState('')
  const [customName, setCustomName] = useState('')
  const [customMode, setCustomMode] = useState(false)
  const [proficiency, setProficiency] = useState(3)
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  async function load() {
    const u = await currentUser(); if (!u) return
    const client = supabase()
    const [{ data: all, error: catalogError }, { data: student, error: studentError }] = await Promise.all([
      client.from('skills').select('id,name,category').order('name'),
      client.from('students').select('id').eq('profile_id', u.id).single(),
    ])
    if (catalogError) { setMsg(catalogError.message); return }
    if (studentError || !student) { setMsg(studentError?.message || 'Student profile not found.'); return }
    const { data: links, error } = await client.from('student_skills').select('skill_id,proficiency,skills(id,name,category)').eq('student_id', student.id)
    if (error) { setMsg(error.message); return }
    const merged = new Map<number, Skill>()
    ;(all || []).forEach((s: Skill) => merged.set(s.id, s))
    // Starter suggestions live only in the dropdown (negative ids, unique per list position); they are inserted into the database when chosen.
    const known = new Set([...merged.values()].map(s => s.name.toLowerCase()))
    STARTER_SKILLS.forEach(([name, category], i) => { if (!known.has(name.toLowerCase())) merged.set(-(i + 1), { id: -(i + 1), name, category }) })
    setCatalog([...merged.values()].sort((a,b) => a.name.localeCompare(b.name)))
    setMine((links || []).map((row: any) => ({ id: row.skills.id, name: row.skills.name, category: row.skills.category, proficiency: Number(row.proficiency) })).sort((a,b)=>a.name.localeCompare(b.name)))
  }
  useEffect(() => { void load() }, [])

  const options = useMemo(() => catalog.filter(s => s.name.toLowerCase().includes(search.toLowerCase()) && !mine.some(m => m.name.toLowerCase() === s.name.toLowerCase())), [catalog, search, mine])

  async function add() {
    const picked = customMode ? customName.trim().replace(/\s+/g, ' ') : catalog.find(s => String(s.id) === selectedId)?.name || ''
    if (!picked) { setMsg('Choose a skill from the list or enter a custom skill.'); return }
    if (picked.length > 80) { setMsg('Skill names must be 80 characters or fewer.'); return }
    if (mine.some(s => s.name.toLowerCase() === picked.toLowerCase())) { setMsg('That skill is already in your profile.'); return }
    setBusy(true); setMsg('')
    const u = await currentUser(); if (!u) { setMsg('Session expired. Sign in again.'); setBusy(false); return }
    const client = supabase()
    const { data: student, error: se } = await client.from('students').select('id').eq('profile_id', u.id).single()
    if (se || !student) { setMsg(se?.message || 'Student profile not found.'); setBusy(false); return }
    let skill = catalog.find(s => s.name.toLowerCase() === picked.toLowerCase() && s.id > 0) || null
    if (!skill) {
      const { data: found, error: fe } = await client.from('skills').select('id,name,category').ilike('name', picked.replace(/[\\%_]/g, m => '\\' + m)).maybeSingle()
      if (fe) { setMsg(fe.message); setBusy(false); return }
      skill = found as Skill | null
    }
    if (!skill) {
      const { data: created, error: ce } = await client.from('skills').insert({ name: picked, category: customMode ? 'Other' : (catalog.find(s=>s.name===picked)?.category || 'General') }).select('id,name,category').single()
      if (ce) { setMsg(`Could not add skill to catalog: ${ce.message}. Check the skills table INSERT policy in Supabase.`); setBusy(false); return }
      skill = created as Skill
    }
    const { error: linkError } = await client.from('student_skills').upsert({ student_id: student.id, skill_id: skill.id, proficiency }, { onConflict: 'student_id,skill_id' })
    if (linkError) { setMsg(`Skill was found, but could not be saved to your profile: ${linkError.message}`); setBusy(false); return }
    setMine(prev => [...prev, { ...skill!, proficiency }].sort((a,b)=>a.name.localeCompare(b.name)))
    setSelectedId(''); setSearch(''); setCustomName(''); setCustomMode(false); setMsg(`${picked} added to your profile.`); setBusy(false)
    void load()
  }

  async function updateLevel(skillId: number, level: number) {
    const u = await currentUser(); if (!u) return
    const client = supabase()
    const { data: student } = await client.from('students').select('id').eq('profile_id', u.id).single()
    if (!student) return
    const { error } = await client.from('student_skills').update({ proficiency: level }).eq('student_id', student.id).eq('skill_id', skillId)
    if (error) { setMsg(error.message); return }
    setMine(prev => prev.map(s => s.id === skillId ? { ...s, proficiency: level } : s)); setMsg('Proficiency updated.')
  }
  async function removeSkill(skillId: number) {
    const u = await currentUser(); if (!u) return
    const client = supabase(); const { data: student } = await client.from('students').select('id').eq('profile_id', u.id).single()
    if (!student) return
    const { error } = await client.from('student_skills').delete().eq('student_id', student.id).eq('skill_id', skillId)
    if (error) { setMsg(error.message); return }
    setMine(prev => prev.filter(s => s.id !== skillId)); setMsg('Skill removed from your profile.')
  }

  return <RolePage roles={['student']}>
    <div className="dashboardhead"><span className="eyebrow">YOUR PROFILE</span><h1>My skills</h1><p>Choose from a broad searchable skill list, set your proficiency, and build your personal skill profile.</p></div>
    <section className="card" style={{marginBottom:24}}>
      <h2 style={{marginTop:0}}>Add a skill</h2>
      <p className="muted">Search the list or choose “Add a skill not listed” to enter your own. Only skills you add appear in your profile below.</p>
      <div className="form-grid" style={{display:'grid',gridTemplateColumns:'minmax(0,2fr) minmax(180px,1fr)',gap:14,alignItems:'end'}}>
        <div><label className="field-label" htmlFor="skill-search">Find a skill</label><input id="skill-search" value={search} onChange={e=>{setSearch(e.target.value);setCustomMode(false);setSelectedId('')}} placeholder="Search Python, communication, Excel…" /></div>
        <div><label className="field-label" htmlFor="skill-level">Proficiency</label><select id="skill-level" value={proficiency} onChange={e=>setProficiency(Number(e.target.value))}>{LEVELS.map(l=><option key={l.value} value={l.value}>{l.value}/5 · {l.label}</option>)}</select></div>
      </div>
      <div style={{marginTop:14}}><label className="field-label" htmlFor="skill-option">Matching skills ({options.length})</label><select id="skill-option" value={selectedId} onChange={e=>setSelectedId(e.target.value)} style={{width:'100%'}}><option value="">Select a skill…</option>{options.map(s=><option key={`${s.id}-${s.name}`} value={String(s.id)}>{s.name}{s.category ? ` · ${s.category}` : ''}</option>)}</select></div>
      <div style={{display:'flex',gap:10,alignItems:'center',flexWrap:'wrap',marginTop:16}}><button className="btn" type="button" onClick={()=>void add()} disabled={busy || customMode || !selectedId}>{busy?'Saving…':'Add selected skill'}</button><button className="btn secondary" type="button" onClick={()=>{setCustomMode(v=>!v);setSelectedId('')}}>{customMode?'Choose from list':'＋ Add a skill not listed'}</button></div>
      {customMode && <div style={{display:'flex',gap:10,marginTop:14,flexWrap:'wrap'}}><input aria-label="Custom skill name" value={customName} onChange={e=>setCustomName(e.target.value)} placeholder="Enter any skill name" maxLength={80} style={{flex:'1 1 260px'}}/><button className="btn" type="button" onClick={()=>void add()} disabled={busy || !customName.trim()}>{busy?'Saving…':'Add custom skill'}</button></div>}
    </section>
    <div className="dashboardhead" style={{marginBottom:14}}><h2 style={{marginBottom:4}}>Your skill profile <span className="pill">{mine.length} skills</span></h2><p className="muted">These are the skills currently associated with your student profile.</p></div>
    {mine.length===0 ? <div className="card"><h3>No skills added yet</h3><p className="muted">Use the form above to add your first skill. Your personal skill overview will appear here.</p></div> : <div className="grid">{mine.map(s=><article className="card skill-card" key={s.id}><div className="skill-card-head"><span className="featureicon">✦</span><b>{s.name}</b></div><div style={{display:'flex',justifyContent:'space-between',gap:8,alignItems:'center',margin:'12px 0 8px'}}><span className="muted small">Proficiency</span><b>{s.proficiency}/5 · {LEVELS[s.proficiency-1].label}</b></div><div style={{height:6,background:'var(--border, #e5e7eb)',borderRadius:99,overflow:'hidden',marginBottom:14}}><div style={{height:'100%',width:`${s.proficiency*20}%`,background:'var(--accent, #5368e8)',borderRadius:99}}/></div><label className="field-label" htmlFor={`level-${s.id}`}>Update level</label><select id={`level-${s.id}`} className="skill-select" value={s.proficiency} onChange={e=>void updateLevel(s.id,Number(e.target.value))}>{LEVELS.map(l=><option key={l.value} value={l.value}>{l.value}/5 · {l.label}</option>)}</select><button type="button" className="btn secondary" style={{marginTop:12}} onClick={()=>void removeSkill(s.id)}>Remove</button></article>)}</div>}
    {msg && <div className="msg" role="status" style={{margin:'16px 0'}}>{msg}</div>}
  </RolePage>
}
