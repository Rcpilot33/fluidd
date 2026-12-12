// Development-only visual harness. Every command is simulated locally.
import '@/scss/global.scss'
import Vue from 'vue'
import { VApp, VMain, VContainer, VBtn } from 'vuetify/lib'
import store from '@/store'
import router from '@/router'
import i18n from '@/plugins/i18n'
import vuetify from '@/plugins/vuetify'
import { FiltersPlugin } from '@/plugins/filters'
import { SocketActions } from '@/api/socketActions'
import K2FansCard from '@/components/widgets/k2/K2FansCard.vue'
import K2FilamentCard from '@/components/widgets/k2/K2FilamentCard.vue'
import type { K2DeviceStatus } from '@/store/k2Device/types'

Vue.use(FiltersPlugin)
Vue.config.productionTip = false
const params = new URLSearchParams(location.search)
vuetify.framework.theme.dark = params.get('theme') !== 'light'
store.commit('socket/setStatus', 'ready')
store.commit('server/setServerInfo', {
  ...store.state.server.info,
  klippy_state: 'ready',
  klippy_connected: true,
  components: ['k2_device']
})
store.commit('printer/setSocketNotify', { print_stats: { state: 'standby' } })
const status: K2DeviceStatus = {
  connected: true,
  fans: { model: 25, case: 0, side: 65 },
  can_feed: true,
  pending: false,
  feed_state: 0,
  auto_refill: true,
  slots: ['PLA', 'PETG', '', 'PETG', 'ASA'].map((material, index) => ({
    box_id: index ? 1 : 0,
    slot_id: index ? index - 1 : 0,
    external: index === 0,
    label: index ? `1${String.fromCharCode(64 + index)}` : 'Spool Holder',
    material,
    name: index && material ? 'Sunlu ' + material + ' User' : '',
    color: ['#f9f9f9', '#000000', '#777777', '#183aff', '#000000'][index],
    occupied: !!material,
    percent: [null, 56, null, 93, 52][index],
    humidity: index ? 10 : null
  }))
}
const requested = params.get('cfs')
const unitCount = requested === '0' ? 0 : Math.min(4, Math.max(1, Number(requested) || 1))
if (!unitCount) status.slots = status.slots.filter(slot => slot.external)
if (unitCount === 1) {
  status.slots.forEach((slot, i) => {
    slot.material = ['', 'ASA', 'Hyper-PLA', 'PETG-HS', ''][i]
    slot.occupied = !!slot.material
    slot.name = ['', 'iSanmate ASA User', 'Creality Hyper-PLA User', 'Sunlu PETG-HS User', ''][i]
    slot.color = ['', '#ff0000', '#000000', '#ff0000', ''][i]
    slot.percent = [null, 86, 9, 21, null][i]
    slot.humidity = slot.external ? null : 14
  })
}
const firstUnitSlots = status.slots.filter(slot => slot.box_id === 1)
for (let boxId = 2; boxId <= unitCount; boxId++) {
  status.slots.push(...firstUnitSlots.map(slot => ({
    ...slot,
    box_id: boxId,
    label: `${boxId}${String.fromCharCode(65 + slot.slot_id)}`,
    color: [['#13ce57', '', '#e8492a', '#eee'], ['#efa72e', '', '#06b5d5', '#777'], ['#a08fd1', '', '#f387be', '#32ab83']][boxId - 2][slot.slot_id],
    humidity: 5 + 5 * boxId
  })))
}
const catalog = {
  profiles: [
    { key: 'asa', brand: 'iSanmate', material: 'ASA', name: 'iSanmate ASA User', min_temp: 240, max_temp: 280, pressure: 0.04 },
    { key: 'abs', brand: 'Creality', material: 'CR-ABS', name: 'Creality CR-ABS User', min_temp: 240, max_temp: 280, pressure: 0.04 },
    { key: 'pla', brand: 'Creality', material: 'Hyper-PLA', name: 'Creality Hyper-PLA User', min_temp: 190, max_temp: 240, pressure: 0.044 },
    { key: 'petg', brand: 'Sunlu', material: 'PETG-HS', name: 'Sunlu PETG-HS User', min_temp: 230, max_temp: 260, pressure: 0.05 }
  ],
  colors: ['#000000', '#777777', '#FFFFFF', '#FF0000', '#F38526', '#FFDB30', '#13CE57', '#183AFF', '#9129BD', '#F387BE']
}
if (!params.has('legacy')) {
  status.can_scan = true
  for (const slot of status.slots) {
    if (slot.label === '2A') Object.assign(slot, { material: 'CR-ABS', name: 'Creality CR-ABS User', color: '#000000' })
    const profile = catalog.profiles.find(p => p.name === slot.name)
    const manual = slot.external || (slot.label === '1A' && params.has('manual'))
    slot.can_clear = manual && slot.occupied
    slot.source = manual ? 'manual' : slot.occupied ? 'rfid' : null
    slot.revision = 'original'
    slot.brand = profile?.brand ?? (slot.occupied ? 'Sunlu' : '')
    slot.min_temp = profile?.min_temp
    slot.max_temp = profile?.max_temp
    slot.pressure = profile?.pressure
  }
}
const update = () => store.commit('k2Device/setStatus', structuredClone(status))
update()
setInterval(update, 2000)
SocketActions.serverK2DeviceFan = async (fan, speed) => {
  status.fans[fan] = speed
  update()
  return { sent: true }
}
SocketActions.serverK2DeviceCatalog = async () => structuredClone(catalog)
SocketActions.serverK2DeviceFilament = async (boxId, slotId, command) => {
  console.info('Simulated filament command', boxId, slotId, command.action)
  const slot = status.slots.find(s => s.box_id === boxId && s.slot_id === slotId)
  if (slot && command.action === 'edit') {
    Object.assign(slot, catalog.profiles.find(p => p.key === command.profile), {
      revision: command.profile + command.color, occupied: true, color: command.color, can_clear: true
    })
  }
  if (slot && command.action === 'clear') {
    Object.assign(slot, {
      revision: 'empty',
      material: '',
      brand: '',
      name: '',
      color: '',
      occupied: false,
      percent: null,
      pressure: null,
      min_temp: null,
      max_temp: null,
      can_clear: false
    })
  }
  status.pending = true
  status.can_feed = false
  update()
  setTimeout(() => { status.pending = false; status.can_feed = true; update() }, 4000)
  return { sent: true }
}
new Vue({
  store,
  router,
  i18n,
  vuetify,
  render: h => h(VApp, [h(VMain, [h(VContainer, { style: { maxWidth: '1000px' } }, [
    h('h1', { class: 'text-h5 my-5' }, 'K2 dashboard preview — simulated printer'),
    h('p', 'Local preview only. Fan and filament commands do not contact a printer.'),
    h(VBtn, { class: 'mb-4', on: { click: () => { status.connected = !status.connected; update() } } }, 'Toggle connection'),
    h(K2FansCard, { class: 'mb-4' }), h(K2FilamentCard)
  ])])])
}).$mount('#app')
