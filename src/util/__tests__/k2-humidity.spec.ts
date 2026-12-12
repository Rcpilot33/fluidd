import { getCfsHumidity } from '../k2-humidity'
import { getCfsUnits, sameFilament, sameSlot, spoolStyle } from '@/util/k2-filament'
import type { K2Slot } from '@/store/k2Device/types'

const slot = (boxId: number, slotId: number, humidity: number | null): K2Slot => ({
  box_id: boxId,
  slot_id: slotId,
  external: boxId === 0,
  label: `${boxId}${slotId}`,
  material: 'PLA',
  name: '',
  color: '#ff0000',
  occupied: true,
  percent: null,
  humidity
})

describe('CFS humidity readings', () => {
  it('keeps four independent unit readings and removes repeated per-slot values', () => {
    const slots = [slot(0, 0, 99), ...[1, 2, 3, 4].flatMap(boxId =>
      [0, 1, 2, 3].map(slotId => slot(boxId, slotId, 10 + boxId)))]
    expect(getCfsHumidity(slots)).toEqual([
      { id: 1, value: 11 }, { id: 2, value: 12 },
      { id: 3, value: 13 }, { id: 4, value: 14 }
    ])
  })

  it('preserves zero humidity and omits unavailable readings', () => {
    expect(getCfsHumidity([slot(1, 0, 0), slot(2, 0, null)])).toEqual([{ id: 1, value: 0 }])
    expect(getCfsHumidity([])).toEqual([])
  })
})

describe('CFS selection', () => {
  it('allows a blank holder editor without selecting it for movement', () => {
    const blank = { ...slot(0, 0, null), occupied: false, revision: 'holder' }
    expect(sameSlot(blank, { ...blank })).toBe(true)
    expect(sameFilament(blank, blank)).toBe(false)
    expect(sameSlot(blank, { ...blank, revision: 'replacement' })).toBe(false)
  })

  it('invalidates the target when RFID replaces a matching manual profile', () => {
    const spool = slot(2, 0, 15)
    expect(sameFilament({ ...spool, source: 'manual' }, { ...spool, source: 'rfid' })).toBe(false)
  })

  it('keeps physical positions for partial, unsorted units and excludes the holder', () => {
    const d = slot(4, 3, null)
    const a = slot(4, 0, 0)
    const units = getCfsUnits([d, slot(2, 1, 21), slot(0, 0, null), a])
    expect(units.map(unit => unit.id)).toEqual([2, 4])
    expect(units[1].humidity).toBe(0)
    expect(units[1].positions.map(p => p.label)).toEqual(['4A', '4B', '4C', '4D'])
    expect(units[1].positions.map(p => p.slot)).toEqual([a, undefined, undefined, d])
    expect(getCfsUnits([slot(0, 0, null)])).toEqual([])
  })

  it('keeps selection across sensor changes but rejects a different spool or position', () => {
    const selected = slot(2, 1, 10)
    expect(sameFilament(selected, { ...selected, percent: 0, humidity: 11 })).toBe(true)
    for (const change of [
      { occupied: false }, { color: '#ff00ff' }, { material: 'ASA' },
      { name: 'replacement' }, { slot_id: 0 }, { box_id: 3 }
    ]) {
      expect(sameFilament(selected, { ...selected, ...change })).toBe(false)
    }
  })
})

describe('K2 spool levels', () => {
  it.each([0, 9, 21, 86, 100])('uses the exact remaining percentage for %i%%', percent => {
    expect(spoolStyle({ ...slot(1, 0, 14), percent })).toMatchObject({
      '--k2-filament': '#ff0000',
      '--k2-remaining': percent + '%'
    })
  })

  it('uses contrasting tracks for dark and light filament', () => {
    const spool = slot(1, 1, 14)
    const track = (color: string) => spoolStyle({ ...spool, color })['--k2-track']
    expect(track('#000000')).toBe('#afb4ba')
    expect(track('#ffffff')).toBe('#383c41')
  })

  it('keeps the color for an unknown level and ignores stale data in an empty slot', () => {
    const external = slot(0, 0, null)
    expect(spoolStyle(external)).toMatchObject({ '--k2-filament': '#ff0000', '--k2-remaining': '0%' })
    expect(spoolStyle({ ...external, occupied: false, percent: 90 })).toEqual({})
    expect(spoolStyle()).toEqual({})
  })
})
