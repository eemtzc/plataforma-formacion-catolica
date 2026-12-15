import { ZONE_LABELS } from '@/collections/Churches'

/** Una fila cruda del Excel (hoja "Todas"), con los encabezados tal como vienen. */
export type RawChurchRow = Record<string, string>

export interface ChurchData {
  name: string
  type: 'CATHEDRAL' | 'PARISH' | 'MISSION' | 'CHURCH'
  zone?: 'EL_PASO' | 'WEST_TEXAS'
  city?: string
  address?: string
  postalCode?: string
  poBox?: string
  phone?: string
  pastor?: string
  vicars?: string
  scheduleText?: string
  notes?: string
  source: string
}

export interface MappedChurch {
  data: ChurchData
  /** Problemas que el importador no corrige solo: se le muestran a Eduardo. */
  warnings: string[]
}

const TYPE_MAP: Record<string, ChurchData['type']> = {
  catedral: 'CATHEDRAL',
  parroquia: 'PARISH',
  mision: 'MISSION',
  iglesia: 'CHURCH',
}
const ZONE_BY_LABEL: Record<string, NonNullable<ChurchData['zone']>> = Object.fromEntries(
  (Object.entries(ZONE_LABELS) as Array<[NonNullable<ChurchData['zone']>, string]>).map(([k, v]) => [norm(v), k]),
)

/** minúsculas, sin acentos, sin espacios sobrantes: para comparar. */
export function norm(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim()
}

/** 'N/D', 'n/a', '-' o vacío significan "no hay dato". */
export function cleanCell(v: unknown): string | undefined {
  if (v === null || v === undefined) return undefined
  const s = String(v).replace(/\s+/g, ' ').trim()
  if (!s || /^(n\/?d|n\/?a|-|—)$/i.test(s)) return undefined
  return s
}

/** (915)533-3427 -> (915) 533-3427. Si no se reconoce, se deja igual. */
export function normalizePhone(v: string | undefined): string | undefined {
  if (!v) return v
  const m = /^\(?(\d{3})\)?[\s.-]*(\d{3})[\s.-]*(\d{4})$/.exec(v)
  return m ? `(${m[1]}) ${m[2]}-${m[3]}` : v
}

/** Textos largos: conserva los saltos de bloque ' | ' pero limpia espacios. */
export function cleanSchedule(v: unknown): string | undefined {
  if (v === null || v === undefined) return undefined
  const s = String(v)
    .split('|')
    .map((p) => p.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .join(' | ')
  return s || undefined
}

export function mapChurchRow(raw: RawChurchRow, source: string): MappedChurch | null {
  const name = cleanCell(raw['Nombre'])
  if (!name) return null
  const warnings: string[] = []

  const typeKey = norm(cleanCell(raw['Tipo']) ?? '')
  const type = TYPE_MAP[typeKey]
  if (!type) warnings.push(`Tipo desconocido "${raw['Tipo']}"; se usó Parroquia.`)

  const zoneKey = norm(cleanCell(raw['Zona']) ?? '')
  const zone = ZONE_BY_LABEL[zoneKey]
  if (zoneKey && !zone) warnings.push(`Zona desconocida "${raw['Zona']}"; se dejó vacía.`)

  const postal = cleanCell(raw['Código postal'])
  if (postal && !/^\d{5}(-\d{4})?$/.test(postal)) warnings.push(`Código postal con formato raro: "${postal}".`)

  return {
    warnings,
    data: {
      name,
      type: type ?? 'PARISH',
      zone,
      city: cleanCell(raw['Ciudad']),
      address: cleanCell(raw['Dirección']),
      postalCode: postal,
      poBox: cleanCell(raw['Apartado postal']),
      phone: normalizePhone(cleanCell(raw['Teléfono'])),
      pastor: cleanCell(raw['Párroco / administrador']),
      vicars: cleanCell(raw['Vicarios parroquiales']),
      scheduleText: cleanSchedule(raw['Horarios de misa']),
      notes: cleanCell(raw['Notas']),
      source,
    },
  }
}

/** Campos que el importador es dueño de actualizar (los demás los edita el panel). */
export const IMPORT_OWNED = ['type', 'zone', 'city', 'address', 'postalCode', 'poBox', 'phone', 'pastor', 'vicars', 'scheduleText', 'source'] as const
