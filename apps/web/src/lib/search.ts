import type { Payload } from 'payload'

/**
 * Búsqueda global del sitio: artículos, oraciones, glosario e iglesias.
 * Sin acentos ni mayúsculas ("oracion" encuentra "Oración"), todas las palabras deben aparecer,
 * y el título pesa más que el resumen y el resumen más que el cuerpo.
 */
export type SearchKind = 'article' | 'prayer' | 'church' | 'term'
export type SearchHit = { kind: SearchKind; title: string; url: string; snippet: string; score: number }
export type Doc = { kind: SearchKind; title: string; url: string; summary?: string; body?: string; extra?: string }

export const KIND_LABEL: Record<SearchKind, string> = { article: 'Formación', prayer: 'Oración', church: 'Iglesia', term: 'Glosario' }

/** Minúsculas, sin acentos ni signos. */
export function normalize(s: string): string {
  return s
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Raíz sencilla: quita la "s"/"es" final de palabras largas, para que "oraciones" encuentre "oración". */
function stem(w: string): string {
  if (w.length > 5 && w.endsWith('es')) return w.slice(0, -2)
  if (w.length > 3 && w.endsWith('s')) return w.slice(0, -1)
  return w
}

export function tokens(q: string): string[] {
  return normalize(q).split(' ').filter((t) => t.length >= 2).map(stem)
}

function snippetFrom(text: string, tok: string): string {
  const flat = text.replace(/[#*_>`\[\]]/g, '').replace(/\s+/g, ' ').trim()
  const i = normalize(flat).indexOf(tok)
  if (i < 0) return flat.slice(0, 160)
  // normalize puede cambiar el largo (signos), así que solo se usa como guía aproximada.
  const start = Math.max(0, Math.min(i, flat.length) - 50)
  return (start > 0 ? '…' : '') + flat.slice(start, start + 170) + (start + 170 < flat.length ? '…' : '')
}

export function searchDocs(docs: Doc[], query: string, limit = 40): SearchHit[] {
  const toks = tokens(query)
  if (toks.length === 0) return []
  const hits: SearchHit[] = []
  for (const d of docs) {
    const t = normalize(d.title)
    const s = normalize(d.summary ?? '')
    const b = normalize(d.body ?? '')
    const x = normalize(d.extra ?? '')
    let score = 0
    let ok = true
    for (const tok of toks) {
      const inT = t.includes(tok)
      const inS = s.includes(tok)
      const inB = b.includes(tok)
      const inX = x.includes(tok)
      if (!inT && !inS && !inB && !inX) { ok = false; break }
      score += (inT ? 10 : 0) + (inS ? 4 : 0) + (inX ? 3 : 0) + (inB ? 1 : 0)
    }
    if (!ok) continue
    if (t.startsWith(toks[0])) score += 3
    const first = toks[0]
    const from = normalize(d.summary ?? '').includes(first) ? d.summary! : normalize(d.body ?? '').includes(first) ? d.body! : (d.summary || d.body || d.extra || '')
    hits.push({ kind: d.kind, title: d.title, url: d.url, snippet: snippetFrom(from, first), score })
  }
  return hits.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title, 'es')).slice(0, limit)
}

/** Reúne lo buscable de la base de datos. Lo público solo ve publicado; `drafts` incluye borradores (desarrollo o panel). */
export async function loadDocs(payload: Payload, drafts: boolean): Promise<Doc[]> {
  const docs: Doc[] = []
  const articles = await payload.find({
    collection: 'articles',
    where: drafts ? {} : { status: { equals: 'PUBLISHED' } },
    locale: 'es',
    depth: 0,
    limit: 500,
    overrideAccess: true,
  })
  for (const a of articles.docs) docs.push({ kind: 'article', title: a.title, url: `/formacion/${a.slug}`, summary: a.summary ?? '', body: a.body ?? '' })

  const prayers = await payload.find({
    collection: 'prayers',
    where: drafts ? {} : { published: { equals: true } },
    depth: 0,
    limit: 500,
    overrideAccess: true,
  })
  for (const p of prayers.docs) docs.push({ kind: 'prayer', title: p.title, url: `/oraciones/${p.slug}`, body: p.body ?? '' })

  const terms = await payload.find({
    collection: 'glossary',
    where: drafts ? {} : { published: { equals: true } },
    depth: 0,
    limit: 1000,
    pagination: false,
    overrideAccess: true,
  })
  for (const t of terms.docs) docs.push({ kind: 'term', title: t.term, url: `/glosario#${t.slug}`, body: t.definition ?? '' })

  const churches = await payload.find({
    collection: 'churches',
    where: drafts ? {} : { published: { equals: true } },
    depth: 0,
    limit: 1000,
    pagination: false,
    overrideAccess: true,
  })
  for (const c of churches.docs) docs.push({ kind: 'church', title: c.name, url: `/parroquias/${c.slug}`, extra: [c.city, c.address, c.pastor].filter(Boolean).join(' ') })
  return docs
}

export async function searchSite(payload: Payload, query: string, drafts: boolean): Promise<SearchHit[]> {
  return searchDocs(await loadDocs(payload, drafts), query)
}
