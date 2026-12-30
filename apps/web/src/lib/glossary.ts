import type { Payload } from 'payload'
import type { Glossary } from '@/payload-types'

export async function listTerms(payload: Payload, drafts: boolean): Promise<Glossary[]> {
  const res = await payload.find({
    collection: 'glossary',
    where: drafts ? {} : { published: { equals: true } },
    limit: 1000,
    pagination: false,
    depth: 0,
    overrideAccess: true,
  })
  return res.docs.sort((a, b) => a.term.localeCompare(b.term, 'es'))
}

/** Letra de índice: la primera letra sin acento y en mayúscula ("Ángelus" va en A). */
export function letterOf(term: string): string {
  const l = term.normalize('NFD').replace(/\p{M}/gu, '').trim().charAt(0).toUpperCase()
  return /[A-Z]/.test(l) ? l : '#'
}

export function groupByLetter(terms: Glossary[]): { letter: string; terms: Glossary[] }[] {
  const map = new Map<string, Glossary[]>()
  for (const t of terms) {
    const l = letterOf(t.term)
    map.set(l, [...(map.get(l) ?? []), t])
  }
  return [...map].map(([letter, terms]) => ({ letter, terms: [...terms].sort((a, b) => a.term.localeCompare(b.term, 'es')) })).sort((a, b) => a.letter.localeCompare(b.letter, 'es'))
}
