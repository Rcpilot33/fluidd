import { getters } from '../getters'
import { createState } from '../state'
import { createState as createPrinter } from '@/store/printer/state'

describe('K2 offset macro visibility', () => {
  const stock = { name: 'GLOBAL_Z_OFFSETS_NO_CARTO', categoryId: '0' }
  const material = { name: 'MATERIAL_Z_OFFSETS', categoryId: '0' }
  const macros = { getMacros: [stock, material] }

  it.each([true, false])('filters the stock offset editor when Cartographer is configured (%s)', enabled => {
    const root = { printer: createPrinter() }
    if (enabled) Object.assign(root.printer.printer.configfile.settings, { cartographer: {} })
    const visible = getters.getMacrosByCategory(createState(), macros, root)()
    expect(visible).toEqual(enabled ? [material] : [stock, material])
  })
})
