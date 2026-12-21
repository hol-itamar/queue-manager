import { describe, expect, it } from 'vitest'
import { messageFromErrorBody } from '../api/errors'
import { formatWait, formatWaitShort, secondsSince, toCsv } from './format'

describe('formatWait', () => {
  it('formats seconds, minutes and hours', () => {
    expect(formatWait(42)).toBe('42 s')
    expect(formatWait(250)).toBe('4 min 10 s')
    expect(formatWait(240)).toBe('4 min')
    expect(formatWait(3900)).toBe('1 h 05 min')
    expect(formatWait(null)).toBe('—')
  })

  it('has a short form', () => {
    expect(formatWaitShort(250)).toBe('4m')
    expect(formatWaitShort(3900)).toBe('1h 5m')
  })
})

describe('secondsSince', () => {
  it('never goes negative when the server clock is ahead', () => {
    expect(secondsSince(2_000, 1_000_000)).toBe(0)
  })
})

describe('toCsv', () => {
  it('quotes fields so commas and quotes survive', () => {
    expect(toCsv([{ name: 'Levi, Noa', note: 'said "hi"' }])).toBe('"name","note"\n"Levi, Noa","said ""hi"""')
  })
})

describe('messageFromErrorBody', () => {
  it('reads FastAPI HTTPException and validation errors', () => {
    expect(messageFromErrorBody({ detail: 'The line is full' }, 'x')).toBe('The line is full')
    expect(messageFromErrorBody({ detail: [{ loc: ['body', 'name'], msg: 'Field required' }] }, 'x')).toBe('name: Field required')
    expect(messageFromErrorBody('oops', 'fallback')).toBe('fallback')
  })
})
