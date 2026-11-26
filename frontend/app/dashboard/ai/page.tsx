'use client'
import { useEffect, useRef, useState } from 'react'
import Markdown from '../../../components/Markdown'
import RolePage from '../../../components/RolePage'
import { getStudentId } from '../../../lib/auth'
import { supabase } from '../../../lib/supabase'
import type { Feature } from '../../../lib/aiSkills'

const features: { id: Feature; title: string; icon: string; desc: string; hint: string; profile?: boolean }[] = [
  { id: 'parse', title: 'Resume Structuring', icon: 'CV', desc: 'Turn pasted resume text into structured JSON for profile review.', hint: 'Paste resume text here. Do not include information that is not needed.' },
  { id: 'resume', title: 'Resume Analyzer', icon: 'AI', desc: 'Review strengths, missing details, wording, and bullet points.', hint: 'Paste your resume text here.' },
  { id: 'match', title: 'Job Fit Assistant', icon: '↗', desc: 'Compare a student profile against a job description with evidence.', hint: 'STUDENT PROFILE:\nSkills: Python, SQL...\nEducation: ...\n\nJOB DESCRIPTION:\nRequired skills and responsibilities...', profile: true },
  { id: 'career', title: 'Career Guidance', icon: '◎', desc: 'Explore possible paths, skill gaps, and a practical starter plan.', hint: 'Profile: ...\nSkills: ...\nInterests: ...\nConstraints: ...', profile: true },
  { id: 'interview', title: 'Mock Interview', icon: 'Q', desc: 'Generate role-specific questions, rubrics, and answer feedback.', hint: 'Target role: ...\nExperience level: ...\nFocus areas: ...\nMy practice answers (optional): ...' },
  { id: 'rank', title: 'Job Shortlist', icon: '≋', desc: 'Compare and order several pasted job descriptions against a profile.', hint: 'STUDENT PROFILE:\n...\n\nJOB 1:\n...\n\nJOB 2:\n...\n\nJOB 3:\n...', profile: true },
  { id: 'report', title: 'Report Explainer', icon: 'SQL', desc: 'Explain SQL output and placement statistics without inventing numbers.', hint: 'Paste a SQL query result, table, or placement report here.' },
]
const MAX = 24000

async function buildProfileText(): Promise<string> {
  const sid = await getStudentId(); if (!sid) throw new Error('Profile text can only be built for student accounts.')
  const db = supabase()
  const [s, sk, ed, pr, ce] = await Promise.all([
    db.from('students').select('college,degree,branch,graduation_year,cgpa,bio').eq('id', sid).maybeSingle(),
    db.from('student_skills').select('proficiency,skills(name)').eq('student_id', sid),
    db.from('education').select('institution,degree,field_of_study,start_year,end_year,grade').eq('student_id', sid),
    db.from('projects').select('title,description,project_url').eq('student_id', sid),
    db.from('certifications').select('name,issuer,issue_date').eq('student_id', sid)])
  const d = s.data || {} as any
  const L: string[] = ['STUDENT PROFILE (from my CareerAI profile):']
  if (d.degree || d.branch) L.push(`Degree: ${[d.degree, d.branch].filter(Boolean).join(', ')}${d.college ? ` — ${d.college}` : ''}${d.graduation_year ? ` (${d.graduation_year})` : ''}`)
  if (d.cgpa != null) L.push(`CGPA: ${d.cgpa}/10`)
  if (d.bio) L.push(`Summary: ${d.bio}`)
  if (sk.data?.length) L.push('Skills: ' + sk.data.map((x: any) => `${x.skills?.name} (${x.proficiency}/5)`).join(', '))
  if (ed.data?.length) L.push('Education:\n' + ed.data.map((e: any) => `- ${e.institution}${e.degree ? `, ${e.degree}` : ''}${e.field_of_study ? ` in ${e.field_of_study}` : ''} ${e.start_year ?? ''}–${e.end_year ?? ''}${e.grade ? `, grade ${e.grade}` : ''}`).join('\n'))
  if (pr.data?.length) L.push('Projects:\n' + pr.data.map((p: any) => `- ${p.title}${p.description ? `: ${p.description}` : ''}`).join('\n'))
  if (ce.data?.length) L.push('Certifications:\n' + ce.data.map((c: any) => `- ${c.name}${c.issuer ? ` (${c.issuer})` : ''}`).join('\n'))
  return L.join('\n')
}

function AIStudio({ role }: { role: string }) {
  const [feature, setFeature] = useState<Feature>('resume')
  const [input, setInput] = useState('')
  const [result, setResult] = useState('')
  const [meta, setMeta] = useState<{ model: string; skill: string } | null>(null)
  const [tried, setTried] = useState<any[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [copied, setCopied] = useState(false)
  const [status, setStatus] = useState<{ configured: boolean } | null>(null)
  const file = useRef<HTMLInputElement>(null)
  const selected = features.find(f => f.id === feature)!

  useEffect(() => { fetch('/api/ai').then(r => r.json()).then(setStatus).catch(() => setStatus(null)) }, [])

  async function run() {
    setLoading(true); setError(''); setResult(''); setMeta(null); setTried([])
    try {
      const { data: { session } } = await supabase().auth.getSession()
      const response = await fetch('/api/ai', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access_token ?? ''}` }, body: JSON.stringify({ feature, input }) })
      const data = await response.json().catch(() => ({}))
      setTried(data.tried || [])
      if (!response.ok) throw new Error(data.error || `Request failed (HTTP ${response.status})`)
      setResult(data.result || ''); setMeta({ model: data.model, skill: data.skill })
    } catch (e) { setError(e instanceof Error ? e.message : 'Something went wrong') }
    finally { setLoading(false) }
  }

  async function insertProfile() {
    try { const t = await buildProfileText(); setInput(prev => (prev.trim() ? t + '\n\n' + prev : t + '\n\n').slice(0, MAX)); setError('') }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not load your profile') }
  }
  function loadFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]; e.target.value = ''; if (!f) return
    if (!/\.(txt|md|csv|json|sql)$/i.test(f.name)) { setError('Upload a text file (.txt, .md, .csv, .json, .sql), or paste the text. PDF/DOCX parsing is not supported yet.'); return }
    if (f.size > 200_000) { setError('That file is too large (200 KB max).'); return }
    f.text().then(t => { setInput(t.slice(0, MAX)); setError('') })
  }
  async function copy() { await navigator.clipboard.writeText(result).catch(() => {}); setCopied(true); setTimeout(() => setCopied(false), 1500) }

  return <div className="ai-page">
    <div className="aihero"><span className="eyebrow">CAREER DEVELOPMENT</span><h1>Your career toolkit</h1><p>Practical tools to improve your resume, explore career paths, prepare for interviews, and understand job opportunities.</p>
      <div className="ai-model-chips"><span>Resume support</span><span>Career planning</span><span>Interview practice</span><span>Job comparison</span>{status && <span>{status.configured ? '● AI service ready' : '○ AI key not configured'}</span>}</div></div>
    <div className="ai-tools-grid">{features.map(f => <button type="button" key={f.id} className={`card ai-tool ${feature === f.id ? 'selected' : ''}`} aria-pressed={feature === f.id} onClick={() => { setFeature(f.id); setResult(''); setError(''); setTried([]) }}><div className="featureicon">{f.icon}</div><h3>{f.title}</h3><p className="muted">{f.desc}</p><small>Career tool</small></button>)}</div>
    <section className="card ai-workspace"><div className="sectionhead"><div><span className="pill">CAREER TOOL</span><h2>{selected.title}</h2><p className="muted">{selected.desc}</p></div></div>
      <label className="field-label" htmlFor="ai-input">Paste relevant content</label>
      <textarea id="ai-input" className="aiinput" rows={11} value={input} onChange={e => setInput(e.target.value)} placeholder={selected.hint} maxLength={MAX} />
      <div className="toolbar" style={{ marginTop: 8 }}>
        <span className="muted small">{input.length.toLocaleString()} / {MAX.toLocaleString()} characters</span>
        {role === 'student' && selected.profile && <button type="button" className="btn secondary" onClick={insertProfile}>Insert my profile</button>}
        <button type="button" className="btn secondary" onClick={() => file.current?.click()}>Load text file</button>
        <input ref={file} type="file" hidden accept=".txt,.md,.csv,.json,.sql" onChange={loadFile} />
      </div>
      <p className="muted small">Redact personal information you do not need to share (phone, address, ID numbers) — the text is sent to an external AI service.</p>
      <div className="actions"><button className="btn" type="button" onClick={run} disabled={loading || input.trim().length < 20}>{loading ? 'Working… (up to a minute)' : 'Run AI skill'}</button><button className="btn secondary" type="button" onClick={() => { setInput(''); setResult(''); setError(''); setTried([]) }}>Clear</button></div>
      {error && <div className="msg error-msg" role="alert">{error}{tried.length > 0 && <details><summary className="small">What was tried</summary><ul className="small">{tried.map((t, i) => <li key={i}><code>{t.model}</code> → {t.status || 'no response'}{t.note ? ` (${t.note})` : ''}</li>)}</ul></details>}</div>}
      {result && <div className="ai-output"><div className="sectionhead"><h3>Result</h3><div className="actions" style={{ margin: 0 }}>{meta && <span className="muted small">{meta.model}</span>}<button className="btn secondary" type="button" onClick={copy}>{copied ? 'Copied ✓' : 'Copy'}</button></div></div>
        {feature === 'parse' ? <pre className="mdcode"><code>{result}</code></pre> : <Markdown text={result} />}</div>}
      <p className="muted small">AI output is advisory and may be wrong. It must not automatically accept or reject candidates. Review suggestions carefully and verify important details before using them.</p>
    </section>
  </div>
}
export default function Page() { return <RolePage>{p => <AIStudio role={p.role} />}</RolePage> }
