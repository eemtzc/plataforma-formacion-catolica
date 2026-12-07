// @vitest-environment node
import { getPayload, type Payload } from 'payload'
import config from '@/payload.config'
import { BIBLE_BOOKS, BIBLE_BOOK_NAME } from '@/lib/bibleBooks'
import { describe, it, beforeAll, afterAll, expect } from 'vitest'

let payload: Payload
const ids: string[] = []
const tag = `b${Date.now()}`

beforeAll(async () => {
  payload = await getPayload({ config })
})
afterAll(async () => {
  for (const id of ids) await payload.delete({ collection: 'articles', id }).catch(() => {})
})

describe('Catholic canon book list', () => {
  it('has exactly 73 books: 46 Old Testament + 27 New Testament', () => {
    expect(BIBLE_BOOKS).toHaveLength(73)
    expect(BIBLE_BOOKS[45].code).toBe('Mal') // last of the Old Testament
    expect(BIBLE_BOOKS[46].code).toBe('Matt') // first of the New Testament
    expect(BIBLE_BOOKS[72].code).toBe('Rev')
  })
  it('has unique codes and unique names', () => {
    expect(new Set(BIBLE_BOOKS.map((b) => b.code)).size).toBe(73)
    expect(new Set(BIBLE_BOOKS.map((b) => b.name)).size).toBe(73)
  })
  it('shows Spanish names with correct accents', () => {
    expect(BIBLE_BOOK_NAME['Gen']).toBe('Génesis')
    expect(BIBLE_BOOK_NAME['Luke']).toBe('Lucas')
  })
})

describe('scripture reference book field', () => {
  it('accepts a canon book', async () => {
    const a = await payload.create({
      collection: 'articles',
      data: { title: `Libro ok ${tag}`, doctrinalClassification: 'DOCTRINE', scriptureRefs: [{ book: 'Luke', chapter: 1, verses: '28' }] } as any,
    })
    ids.push(String(a.id))
    expect(a.scriptureRefs?.[0]?.book).toBe('Luke')
  })
  it('rejects a misspelled or non-canon book', async () => {
    for (const book of ['Genesis', 'Lucas ', 'Tercer Libro']) {
      await expect(
        payload.create({
          collection: 'articles',
          data: { title: `Libro mal ${tag}-${book.length}`, doctrinalClassification: 'DOCTRINE', scriptureRefs: [{ book, chapter: 1 }] } as any,
        }),
      ).rejects.toThrow()
    }
  })
})
