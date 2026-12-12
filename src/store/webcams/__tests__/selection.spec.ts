import Vue from 'vue'
import Vuex from 'vuex'
import { createState } from '../state'
import { mutations } from '../mutations'
import { getters } from '../getters'

Vue.use(Vuex)

const front = { uid: 'front-id', name: 'Front', enabled: true, source: 'database' } as const
const nozzle = { ...front, uid: 'nozzle-id', name: '3DO Nozzle Camera' }

function openDashboard (saved: string, cameras: Moonraker.Webcam.Entry[]) {
  const store = new Vuex.Store({ state: createState(), mutations, getters })
  store.commit('setInitWebcams', { activeWebcam: saved })
  store.commit('setWebcamsList', { webcams: cameras })
  return store
}

describe('dashboard camera selection', () => {
  it.each(['all', nozzle.uid])('opens on Front after the previous selection was %s', saved => {
    const store = openDashboard(saved, [nozzle, front])
    expect(store.getters.getSelectedWebcamId).toBe(front.uid)
    expect(store.getters.getVisibleWebcams).toEqual([front])
  })

  it('keeps All and individual camera selections until the dashboard is reopened', () => {
    const store = openDashboard('all', [nozzle, front])
    store.commit('setActiveWebcam', 'all')
    store.commit('setWebcamsList', { webcams: [nozzle, front] })
    expect(store.getters.getVisibleWebcams).toEqual([nozzle, front])
    store.commit('setActiveWebcam', nozzle.uid)
    store.commit('setInitWebcams', { activeWebcam: 'all' })
    expect(store.getters.getVisibleWebcams).toEqual([nozzle])
    expect(openDashboard(nozzle.uid, [nozzle, front]).getters.getVisibleWebcams).toEqual([front])
  })

  it('uses the saved choice when Front is disabled and falls back to All if it disappeared', () => {
    const store = openDashboard(nozzle.uid, [{ ...front, enabled: false }, nozzle])
    expect(store.getters.getSelectedWebcamId).toBe(nozzle.uid)
    store.commit('setWebcamsList', { webcams: [] })
    expect(store.getters.getSelectedWebcamId).toBe('all')
  })
})
