import type { ReactNode } from 'react'

// Small, dependency-free Markdown renderer (headings, lists, bold/italic/code, fenced code, tables).
// It builds React nodes, never raw HTML, so model output cannot inject markup.
function inline(text: string, keyBase: string): ReactNode[] {
  const parts: ReactNode[] = []
  const re = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*\s][^*]*\*|\[[^\]]+\]\(https?:\/\/[^)\s]+\))/g
  let last = 0, m: RegExpExecArray | null, i = 0
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push(text.slice(last, m.index))
    const t = m[0], k = `${keyBase}-${i++}`
    if (t.startsWith('**')) parts.push(<strong key={k}>{t.slice(2, -2)}</strong>)
    else if (t.startsWith('`')) parts.push(<code key={k}>{t.slice(1, -1)}</code>)
    else if (t.startsWith('[')) { const mm = /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/.exec(t)!; parts.push(<a key={k} href={mm[2]} target="_blank" rel="noopener noreferrer">{mm[1]}</a>) }
    else parts.push(<em key={k}>{t.slice(1, -1)}</em>)
    last = m.index + t.length
  }
  if (last < text.length) parts.push(text.slice(last))
  return parts
}

export default function Markdown({ text }: { text: string }) {
  const lines = text.replace(/\r/g, '').split('\n')
  const out: ReactNode[] = []
  let i = 0, key = 0
  while (i < lines.length) {
    const line = lines[i]
    if (/^```/.test(line)) {
      const code: string[] = []; i++
      while (i < lines.length && !/^```/.test(lines[i])) code.push(lines[i++])
      i++; out.push(<pre key={key++} className="mdcode"><code>{code.join('\n')}</code></pre>); continue
    }
    const h = /^(#{1,4})\s+(.*)$/.exec(line)
    if (h) { const L = Math.min(h[1].length + 1, 5); const Tag = (`h${L}`) as 'h2'; out.push(<Tag key={key++}>{inline(h[2], `h${key}`)}</Tag>); i++; continue }
    if (/^\s*([-*•])\s+/.test(line) || /^\s*\d+[.)]\s+/.test(line)) {
      const ordered = /^\s*\d+[.)]\s+/.test(line); const items: ReactNode[] = []
      while (i < lines.length && (ordered ? /^\s*\d+[.)]\s+/.test(lines[i]) : /^\s*([-*•])\s+/.test(lines[i]))) {
        items.push(<li key={i}>{inline(lines[i].replace(/^\s*(?:[-*•]|\d+[.)])\s+/, ''), `li${i}`)}</li>); i++
      }
      out.push(ordered ? <ol key={key++}>{items}</ol> : <ul key={key++}>{items}</ul>); continue
    }
    if (/^\|.*\|\s*$/.test(line) && i + 1 < lines.length && /^\|[\s:|-]+\|\s*$/.test(lines[i + 1])) {
      const cells = (l: string) => l.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim())
      const head = cells(line); i += 2; const rows: string[][] = []
      while (i < lines.length && /^\|.*\|\s*$/.test(lines[i])) rows.push(cells(lines[i++]))
      out.push(<div className="tablewrap" key={key++}><table className="table"><thead><tr>{head.map((c, j) => <th key={j}>{inline(c, `th${j}`)}</th>)}</tr></thead><tbody>{rows.map((r, a) => <tr key={a}>{r.map((c, b) => <td key={b} style={{ whiteSpace: 'normal' }}>{inline(c, `td${a}${b}`)}</td>)}</tr>)}</tbody></table></div>); continue
    }
    if (/^\s*(---|\*\*\*)\s*$/.test(line)) { out.push(<hr key={key++} />); i++; continue }
    if (!line.trim()) { i++; continue }
    const para: string[] = [line]; i++
    while (i < lines.length && lines[i].trim() && !/^(#{1,4}\s|```|\s*([-*•]|\d+[.)])\s|\|)/.test(lines[i])) para.push(lines[i++])
    out.push(<p key={key++}>{inline(para.join(' '), `p${key}`)}</p>)
  }
  return <div className="markdown">{out}</div>
}
