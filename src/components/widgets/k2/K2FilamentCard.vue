<template>
  <collapsable-card
    :title="$t('app.k2.title.filament')"
    icon="$filament"
    draggable
    layout-path="dashboard.k2-filament-card"
  >
    <v-card-text class="k2-filament">
      <v-alert
        v-if="!deviceReady"
        dense
        text
        type="info"
      >
        {{ $t('app.k2.msg.unavailable') }}
      </v-alert>
      <div v-else-if="!device.slots.length">
        {{ $t('app.k2.msg.no_slots') }}
      </div>
      <template v-else>
        <div
          v-if="units.length"
          class="k2-units mb-3"
        >
          <button
            v-for="unit in units"
            :key="unit.id"
            type="button"
            class="k2-unit"
            :aria-pressed="unit.id === activeUnit?.id"
            :disabled="sending"
            @click="selectUnit(unit.id)"
          >
            <strong>{{ $t('app.k2.label.unit', { id: unit.id }) }}</strong>
            <span
              class="k2-dots"
              aria-hidden="true"
            >
              <span
                v-for="{ label, slot } in unit.positions"
                :key="label"
                :class="{ 'k2-vacant': !slot?.occupied }"
                :style="{ backgroundColor: slot?.occupied ? slot.color : undefined }"
              />
            </span>
            <span
              v-if="unit.humidity != null"
              class="k2-humidity"
              :title="$t('app.k2.label.humidity').toString()"
            >
              <v-icon small>$mmuHumidity</v-icon>{{ unit.humidity }}%
            </span>
          </button>
        </div>
        <div class="k2-slots">
          <button
            v-for="{ label, slot } in positions"
            :key="label"
            type="button"
            class="k2-slot"
            :aria-pressed="!!slot && selectedSlot === slot"
            :disabled="sending || !slot?.occupied"
            @click="selectSlot(slot)"
          >
            <span class="k2-label">{{ label }}</span>
            <span
              class="k2-spool"
              aria-hidden="true"
              :class="{
                'k2-vacant': !slot?.occupied,
                'k2-unknown': slot?.occupied && slot.percent == null
              }"
              :style="spoolStyle(slot)"
            />
            <strong>{{ slot?.occupied ? slot.material : $t('app.k2.label.empty') }}</strong>
            <span
              v-if="slot?.occupied && slot.percent != null"
              class="k2-remaining"
            >{{ slot.percent }}%</span>
            <span
              v-if="slot?.occupied && slot.name"
              class="k2-name"
            >{{ slot.name }}</span>
          </button>
        </div>
        <div class="k2-footer my-3">
          <span role="status">
            <template v-if="device.pending">{{ $t('app.k2.msg.pending') }}</template>
            <template v-else-if="!idle">{{ $t('app.k2.msg.busy') }}</template>
            <template v-else-if="selectedSlot">
              <strong>{{ selectedSlot.external ? $t('app.k2.label.external') : selectedSlot.label }}</strong>
              · {{ selectedSlot.name || selectedSlot.material }}
            </template>
            <template v-else>{{ $t('app.k2.msg.select_slot') }}</template>
          </span>
          <app-btn
            v-if="selectedSlot"
            small
            text
            color="primary"
            @click="details = true"
          >
            {{ $t('app.k2.btn.details') }}
          </app-btn>
        </div>
        <div class="k2-footer">
          <app-btn
            color="primary"
            :disabled="!canMove"
            :loading="sending"
            @click="move('feed')"
          >
            {{ $t('app.k2.btn.load') }}
          </app-btn>
          <app-btn
            :disabled="!canMove"
            :loading="sending"
            @click="move('retract')"
          >
            {{ $t('app.k2.btn.unload') }}
          </app-btn>
          <span
            v-if="device.auto_refill !== null"
            class="k2-refill text-caption"
          >
            {{ $t('app.k2.label.auto_refill') }}:
            {{ $t(device.auto_refill ? 'app.general.label.on' : 'app.general.label.off') }}
          </span>
        </div>
        <v-dialog
          v-if="selectedSlot"
          v-model="details"
          max-width="400"
        >
          <v-card>
            <v-card-title>
              {{ selectedSlot.external ? $t('app.k2.label.external') : selectedSlot.label }}
              · {{ $t('app.k2.btn.details') }}
            </v-card-title>
            <v-card-text>
              <dl class="k2-details">
                <dt>{{ $t('app.k2.label.material') }}</dt>
                <dd>{{ selectedSlot.material }}</dd>
                <template v-if="selectedSlot.name">
                  <dt>{{ $t('app.k2.label.name') }}</dt>
                  <dd>{{ selectedSlot.name }}</dd>
                </template>
                <dt>{{ $t('app.k2.label.color') }}</dt>
                <dd>
                  <span
                    class="k2-color"
                    :style="{ backgroundColor: selectedSlot.color }"
                  />
                  {{ selectedSlot.color }}
                </dd>
                <template v-if="selectedSlot.percent != null">
                  <dt>{{ $t('app.k2.label.remaining') }}</dt>
                  <dd>{{ selectedSlot.percent }}%</dd>
                </template>
                <template v-if="!selectedSlot.external && activeUnit?.humidity != null">
                  <dt>{{ $t('app.k2.label.humidity') }}</dt>
                  <dd>{{ activeUnit.humidity }}%</dd>
                </template>
              </dl>
            </v-card-text>
            <v-card-actions>
              <v-spacer />
              <app-btn
                text
                @click="details = false"
              >
                {{ $t('app.general.btn.close') }}
              </app-btn>
            </v-card-actions>
          </v-card>
        </v-dialog>
      </template>
    </v-card-text>
  </collapsable-card>
</template>

<script lang="ts">
import { Component, Mixins, Watch } from 'vue-property-decorator'
import K2DeviceMixin from '@/mixins/k2-device'
import { SocketActions } from '@/api/socketActions'
import type { K2Slot } from '@/store/k2Device/types'
import { getCfsUnits, sameFilament, spoolStyle } from '@/util/k2-filament'

@Component
export default class K2FilamentCard extends Mixins(K2DeviceMixin) {
  unitId: number | null = null
  selected: K2Slot | null = null
  details = false

  get units () {
    return getCfsUnits(this.device.slots)
  }

  get activeUnit () {
    return this.units.find(unit => unit.id === this.unitId) ?? this.units[0]
  }

  get positions () {
    const external = this.device.slots.find(slot => slot.external)
    return [
      { label: this.$t('app.k2.label.external').toString(), slot: external },
      ...(this.activeUnit?.positions ?? [])
    ]
  }

  get selectedSlot () {
    const selected = this.selected
    if (!selected || !this.deviceReady) return
    return this.positions.find(({ slot }) => slot && sameFilament(slot, selected))?.slot
  }

  get idle () {
    const state = this.$typedState.printer.printer.print_stats?.state
    return this.device.can_feed && !this.device.pending && !this.printerBusy &&
      (state === 'standby' || state === 'complete' || state === 'cancelled')
  }

  get canMove () {
    return !!this.selectedSlot && this.idle && !this.sending
  }

  spoolStyle = spoolStyle

  selectUnit (id: number) {
    if (this.activeUnit?.id === id) return
    this.unitId = id
    this.selectSlot()
  }

  selectSlot (slot?: K2Slot) {
    this.selected = slot?.occupied ? slot : null
    this.details = false
  }

  @Watch('selectedSlot')
  onSlotChange () {
    if (!this.selectedSlot) this.selectSlot()
  }

  @Watch('units', { immediate: true })
  onUnitsChange () {
    if (!this.units.some(unit => unit.id === this.unitId)) {
      this.unitId = this.activeUnit?.id ?? null
    }
  }

  move (action: 'feed' | 'retract') {
    const slot = this.selectedSlot
    if (!this.canMove || !slot) return
    return this.sendDeviceCommand(() => SocketActions.serverK2DeviceFilament(
      slot.box_id, slot.slot_id, action
    ))
  }
}
</script>

<style scoped>
.k2-filament {
  container-type: inline-size;
  --k2-border: rgba(128, 128, 128, .35);
}
.k2-units, .k2-slots { display: grid; gap: 8px; }
.k2-units { grid-template-columns: repeat(auto-fit, minmax(min(155px, 100%), 1fr)); }
.k2-unit, .k2-slot {
  color: inherit;
  border: 1px solid var(--k2-border);
  border-radius: 6px;
  min-width: 0;
}
.k2-unit {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 8px 4px;
}
.k2-unit[aria-pressed="true"], .k2-slot[aria-pressed="true"] {
  border-color: var(--v-primary-base);
  box-shadow: inset 0 0 0 1px var(--v-primary-base);
  background: rgba(128, 128, 128, .1);
}
.k2-unit[aria-pressed="true"] strong, .k2-slot[aria-pressed="true"] .k2-label { color: var(--v-primary-base); }
.k2-unit:focus-visible, .k2-slot:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
.k2-unit:enabled:hover, .k2-slot:enabled:hover { background: rgba(128, 128, 128, .16); }
.k2-humidity { font-size: 12px; }
.k2-dots, .k2-humidity { display: inline-flex; align-items: center; gap: 3px; }
.k2-dots span, .k2-color, .k2-spool {
  display: inline-block;
  border-radius: 50%;
  border: 1px solid #999;
  width: 10px;
  height: 10px;
}
.k2-vacant { background: linear-gradient(120deg, transparent 47%, #999 48% 52%, transparent 53%); }
.k2-slots { grid-template-columns: repeat(5, minmax(0, 1fr)); }
.k2-slot {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 10px 4px;
  overflow-wrap: anywhere;
  line-height: 1.3;
  gap: 4px;
}
.k2-slot:only-child { grid-column: 1 / -1; }
.k2-slot:first-child { border-style: dashed; }
.k2-slot:disabled { opacity: .65; }
.k2-label { display: grid; align-items: center; min-height: 2.6em; font-weight: 600; }
.k2-spool {
  display: grid;
  place-items: center;
  width: min(85%, 68px);
  height: auto;
  aspect-ratio: 1;
  margin-bottom: 6px;
  border-width: 2px;
}
.k2-spool:not(.k2-vacant) {
  background: conic-gradient(var(--k2-filament) var(--k2-remaining), var(--k2-track) 0);
  box-shadow: inset 0 0 0 5px rgba(255, 255, 255, .13);
}
.k2-spool:not(.k2-vacant)::after {
  content: '';
  width: 32%;
  aspect-ratio: 1;
  background: #373737;
  border: 1px solid #999;
  border-radius: 50%;
}
.k2-spool.k2-unknown {
  border-style: dashed;
  background: transparent;
}
.k2-spool.k2-unknown::after {
  content: '?';
  display: grid;
  place-items: center;
  width: 52%;
  font-weight: bold;
  color: white;
  box-shadow: 0 0 0 3px var(--k2-filament);
}
.k2-name, .k2-remaining { font-size: 12px; }
.k2-name { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.k2-footer { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; overflow-wrap: anywhere; }
.k2-refill { margin-left: auto; }
.k2-details { display: grid; grid-template-columns: auto 1fr; gap: 12px; overflow-wrap: anywhere; }
.k2-details dd { text-align: end; font-weight: bold; }
@container (max-width: 650px) {
  .k2-units { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .k2-unit:only-child { grid-column: 1 / -1; }
  .k2-unit { gap: 6px; font-size: 12px; }
  .k2-slots { gap: 4px; }
  .k2-slot { padding: 8px 2px; font-size: 12px; }
}
@container (max-width: 420px) {
  .k2-name { display: none; }
  .k2-dots { gap: 2px; }
  .k2-dots span { width: 8px; height: 8px; }
  .k2-humidity { gap: 0; }
  .k2-slot { font-size: 11px; }
  .k2-unit { gap: 4px; white-space: nowrap; }
  .k2-unit .k2-humidity { font-size: 11px; }
}
@container (max-width: 325px) {
  .k2-unit { display: grid; grid-template-columns: auto auto; column-gap: 10px; padding: 4px; }
  .k2-dots { grid-row: 2; grid-column: 1 / -1; justify-content: center; gap: 6px; }
  .k2-slot:disabled strong { font-size: 10px; letter-spacing: 0; }
  .k2-refill { margin-left: 0; }
}
</style>
