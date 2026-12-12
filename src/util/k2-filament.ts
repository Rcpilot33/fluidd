import { TinyColor } from '@ctrl/tinycolor'
import type { K2Slot } from '@/store/k2Device/types'
import { getCfsHumidity } from './k2-humidity'

export function getCfsUnits (slots: K2Slot[]) {
  const humidity = getCfsHumidity(slots)
  return [1, 2, 3, 4].flatMap(id => {
    const unit = slots.filter(slot => !slot.external && slot.box_id === id)
    if (!unit.length) return []

    return [{
      id,
      humidity: humidity.find(box => box.id === id)?.value,
      positions: ['A', 'B', 'C', 'D'].map((letter, index) => ({
        label: id + letter,
        slot: unit.find(slot => slot.slot_id === index)
      }))
    }]
  })
}

// A refreshed snapshot can change remaining quantity without changing the spool.
export function sameSlot (a: K2Slot, b: K2Slot) {
  return a.revision === b.revision && a.source === b.source && a.occupied === b.occupied &&
    a.box_id === b.box_id && a.slot_id === b.slot_id &&
    a.external === b.external && a.material === b.material && a.name === b.name && a.color === b.color
}

export function sameFilament (a: K2Slot, b: K2Slot) {
  return a.occupied && sameSlot(a, b)
}

// Missing percentages are common for the external holder. Zero is a real reading.
export function spoolStyle (slot?: K2Slot) {
  if (!slot?.occupied) return {}
  return {
    '--k2-filament': slot.color,
    '--k2-track': new TinyColor(slot.color).getLuminance() < 0.18 ? '#afb4ba' : '#383c41',
    '--k2-remaining': (slot.percent ?? 0) + '%'
  }
}
