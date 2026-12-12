import type { GetterTree } from 'vuex'
import type { WebcamsState } from './types'

export const getters = {
  getWebcams: (state) => {
    return [...state.webcams]
      .sort((a, b) => (a.name ?? '').localeCompare(b.name ?? ''))
  },

  getEnabledWebcams: (state, getters) => {
    const webcams: Moonraker.Webcam.Entry[] = getters.getWebcams

    return webcams
      .filter(webcam => webcam.enabled)
  },

  getSelectedWebcamId: (state, getters): string => {
    const enabled: Moonraker.Webcam.Entry[] = getters.getEnabledWebcams
    const selected = state.sessionWebcam
    if (selected && (selected === 'all' || enabled.some(camera => camera.uid === selected))) {
      return selected
    }
    const front = enabled.find(camera => camera.name?.trim().toLowerCase() === 'front')
    if (front) return front.uid
    return enabled.some(camera => camera.uid === state.activeWebcam) ? state.activeWebcam : 'all'
  },

  getVisibleWebcams: (_, getters) => {
    const enabledWebcams: Moonraker.Webcam.Entry[] = getters.getEnabledWebcams
    const selected: string = getters.getSelectedWebcamId

    return selected === 'all'
      ? enabledWebcams
      : enabledWebcams
        .filter(webcam => webcam.uid === selected)
  },

  getWebcamById: (state) => (id: string) => {
    return state.webcams.find(webcam => webcam.uid === id)
  }
} satisfies GetterTree<WebcamsState, unknown>
