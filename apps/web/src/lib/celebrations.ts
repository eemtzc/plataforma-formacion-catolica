import type { Payload } from 'payload'
import type { Celebration } from '@/payload-types'

/** Celebraciones publicadas de una fecha AAAA-MM-DD: las de cada año y las de ese año en concreto. */
export async function celebrationsOn(payload: Payload, date: string): Promise<Celebration[]> {
  const [y, m, d] = date.split('-').map(Number)
  const res = await payload.find({
    collection: 'celebrations',
    where: {
      and: [
        { published: { equals: true } },
        { month: { equals: m } },
        { day: { equals: d } },
        { or: [{ year: { exists: false } }, { year: { equals: y } }] },
      ],
    },
    limit: 10,
    depth: 0,
    overrideAccess: true,
  })
  return res.docs
}

export const isSunday = (date: string): boolean => new Date(`${date}T00:00:00Z`).getUTCDay() === 0
