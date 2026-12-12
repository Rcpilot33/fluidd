import type { ConsoleState } from './types'

export const createState = (): ConsoleState => {
  return {
    consoleCommand: '',
    consoleSearch: '',
    consoleEntryCount: 0,
    console: [],
    gcodeHelp: {},
    commandHistory: [],
    autoScroll: true,
    lastCleared: 0,
    promptDialog: {
      open: false,
      items: [],
      pendingItems: null,
      footerButtons: []
    },
    globalTouchOffsetsDialog: {
      open: false,
      mode: 'touch',
      models: []
    },
    globalPrTouchOffsetsDialog: {
      open: false,
      selectedIndex: 0,
      increment: 0.010,
      surfaces: []
    },
    pendingGlobalPrTouchOffsets: null,
    materialZOffsetsDialog: {
      open: false,
      materials: []
    },
    m191SettingsDialog: {
      open: false,
      settings: []
    },
    consoleFilters: [],
    consoleFiltersRegexp: []
  }
}
