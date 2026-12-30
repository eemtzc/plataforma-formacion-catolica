import { describe, it, expect } from 'vitest'
import { createLimiter } from '@/lib/rateLimit'

describe('limitador de peticiones', () => {
  it('permite hasta el límite y bloquea el excedente con tiempo de espera', () => {
    const l = createLimiter(3, 60_000)
    const t = 1_000_000
    expect([l('a', t).ok, l('a', t).ok, l('a', t).ok]).toEqual([true, true, true])
    const blocked = l('a', t + 10_000)
    expect(blocked.ok).toBe(false)
    expect(blocked.retryAfter).toBe(50)
  })
  it('cada clave lleva su cuenta y la ventana se reinicia', () => {
    const l = createLimiter(1, 1000)
    expect(l('a', 0).ok).toBe(true)
    expect(l('b', 0).ok).toBe(true)
    expect(l('a', 500).ok).toBe(false)
    expect(l('a', 1001).ok).toBe(true)
  })
})
