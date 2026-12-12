<template>
  <v-dialog
    :value="true"
    max-width="440"
    scrollable
    @input="!$event && $emit('close')"
  >
    <v-card>
      <v-card-title>
        {{ label }} · {{ $t(title) }}
      </v-card-title>
      <v-card-text v-if="scan">
        {{ $t('app.k2.msg.scan', { slot: label }) }}
      </v-card-text>
      <v-card-text v-else>
        <template v-if="edit">
          <v-progress-linear
            v-if="loading"
            indeterminate
          />
          <v-alert
            v-else-if="!catalog.profiles.length || !catalog.colors.length"
            dense
            text
            type="warning"
          >
            {{ $t('app.k2.msg.catalog') }}
          </v-alert>
          <template v-else>
            <div class="k2-options">
              <v-select
                :value="brand"
                :label="$t('app.k2.label.brand')"
                :items="brands"
                outlined
                dense
                hide-details
                @change="changeBrand"
              />
              <v-select
                :value="material"
                :label="$t('app.k2.label.type')"
                :items="materials"
                :disabled="!brand"
                outlined
                dense
                hide-details
                @change="changeMaterial"
              />
            </div>
            <v-select
              v-model="profileKey"
              :label="$t('app.k2.label.name')"
              :items="profiles"
              item-text="name"
              item-value="key"
              :disabled="!material"
              outlined
              dense
              hide-details
              class="mb-4"
            />
            <div class="d-flex justify-space-between mb-2">
              <span>{{ $t('app.k2.label.color') }}</span>
              <strong>{{ color }}</strong>
            </div>
            <div class="k2-palette mb-4">
              <button
                v-for="rgb in catalog.colors"
                :key="rgb"
                type="button"
                :title="rgb"
                :aria-label="rgb"
                :aria-pressed="rgb === color"
                @click="color = rgb"
              >
                <span :style="{ backgroundColor: rgb }" />
              </button>
            </div>
          </template>
        </template>
        <div
          v-if="command?.action === 'clear'"
          role="status"
        >
          {{ $t('app.k2.msg.clear', { slot: label }) }}
        </div>
        <dl class="k2-details">
          <template v-if="!edit">
            <template v-if="spool.brand">
              <dt>{{ $t('app.k2.label.brand') }}</dt>
              <dd>{{ spool.brand }}</dd>
            </template>
            <dt>{{ $t('app.k2.label.type') }}</dt>
            <dd>{{ spool.material || '—' }}</dd>
            <template v-if="spool.name">
              <dt>{{ $t('app.k2.label.name') }}</dt>
              <dd>{{ spool.name }}</dd>
            </template>
            <dt>{{ $t('app.k2.label.color') }}</dt>
            <dd>
              <span
                class="k2-swatch"
                :style="{ backgroundColor: spool.color }"
              />
              {{ spool.color }}
            </dd>
          </template>
          <template v-if="info?.min_temp && info.max_temp">
            <dt>{{ $t('app.k2.label.temperature') }}</dt>
            <dd>{{ info.min_temp }}°C – {{ info.max_temp }}°C</dd>
          </template>
          <template v-if="info?.pressure != null">
            <dt>{{ $t('app.k2.label.pressure') }}</dt>
            <dd>{{ info.pressure }}</dd>
          </template>
          <template v-if="!edit && spool.percent != null">
            <dt>{{ $t('app.k2.label.remaining') }}</dt>
            <dd>{{ spool.percent }}%</dd>
          </template>
          <template v-if="!edit && !spool.external && spool.humidity != null">
            <dt>{{ $t('app.k2.label.humidity') }}</dt>
            <dd>{{ spool.humidity }}%</dd>
          </template>
        </dl>
        <div
          v-if="spool.source === 'rfid'"
          class="mt-4"
        >
          {{ $t('app.k2.msg.readonly') }}
        </div>
      </v-card-text>
      <v-card-actions>
        <app-btn
          v-if="edit"
          :disabled="loading"
          @click="reset"
        >
          {{ $t('app.k2.btn.reset') }}
        </app-btn>
        <v-spacer />
        <app-btn @click="$emit('close')">
          {{ $t(edit || scan ? 'app.general.btn.cancel' : 'app.general.btn.close') }}
        </app-btn>
        <app-btn
          v-if="scan || edit"
          color="primary"
          :disabled="!enabled || !command"
          @click="$emit('submit', command)"
        >
          {{ $t(scan ? 'app.k2.btn.scan' : 'app.general.btn.save') }}
        </app-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script lang="ts">
import { Component, Prop, Vue } from 'vue-property-decorator'
import { SocketActions } from '@/api/socketActions'
import type { K2Catalog, K2FilamentAction, K2Slot } from '@/store/k2Device/types'

@Component
export default class K2SlotDialog extends Vue {
  @Prop({ required: true }) readonly spool!: K2Slot
  @Prop({ type: Boolean }) readonly scan!: boolean
  @Prop({ type: Boolean }) readonly enabled!: boolean

  catalog: K2Catalog = { profiles: [], colors: [] }
  loading = false
  brand = ''
  material = ''
  profileKey = ''
  color = ''
  resetRequested = false

  get label () {
    return this.spool.external ? this.$t('app.k2.label.external') : this.spool.label
  }

  get edit () {
    return !this.scan && this.spool.source === 'manual'
  }

  get title () {
    if (this.scan) return 'app.k2.btn.scan'
    return this.edit ? 'app.general.btn.edit' : 'app.k2.btn.details'
  }

  get brands () {
    return [...new Set(this.catalog.profiles.map(p => p.brand))]
  }

  get materials () {
    return [...new Set(this.catalog.profiles.filter(p => p.brand === this.brand).map(p => p.material))]
  }

  get profiles () {
    return this.catalog.profiles.filter(p => p.brand === this.brand && p.material === this.material)
  }

  get info () {
    return this.edit ? this.profiles.find(p => p.key === this.profileKey) : this.spool
  }

  get command (): K2FilamentAction | undefined {
    const revision = this.spool.revision
    if (!revision) return
    if (this.scan) return { action: 'scan', revision }
    if (this.edit && this.spool.can_clear && this.resetRequested && !this.brand && !this.color) {
      return { action: 'clear', revision }
    }
    if (this.edit && this.info && this.catalog.colors.includes(this.color)) {
      return { action: 'edit', revision, profile: this.profileKey, color: this.color }
    }
  }

  async mounted () {
    if (!this.edit) return
    this.loading = true
    try {
      this.catalog = await SocketActions.serverK2DeviceCatalog()
      this.loadAssignment()
    } catch {
      // The socket client reports the error. Leave Save disabled.
    } finally {
      this.loading = false
    }
  }

  reset () {
    this.changeBrand('')
    this.color = ''
    this.resetRequested = true
  }

  loadAssignment () {
    this.brand = this.brands.find(b => b === this.spool.brand) ?? ''
    this.material = this.materials.find(m => m === this.spool.material) ?? ''
    this.profileKey = this.profiles.find(p => p.name === this.spool.name)?.key ?? ''
    const color = this.spool.color.toUpperCase()
    this.color = this.spool.occupied && this.spool.has_color !== false && this.catalog.colors.includes(color) ? color : ''
  }

  changeBrand (brand: string) {
    this.resetRequested = false
    this.brand = brand
    this.changeMaterial('')
  }

  changeMaterial (material: string) {
    this.material = material
    this.profileKey = ''
  }
}
</script>

<style scoped>
.k2-options { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; padding: 6px 0 16px; }
.k2-details { display: grid; grid-template-columns: auto 1fr; gap: 12px; overflow-wrap: anywhere; }
.k2-details dd { text-align: end; font-weight: bold; }
.k2-palette { display: grid; grid-template-columns: repeat(auto-fit, minmax(36px, 1fr)); max-height: 144px; overflow: auto; }
.k2-palette button { display: grid; place-items: center; height: 36px; }
.k2-palette button span, .k2-swatch { display: inline-block; border-radius: 50%; width: 24px; height: 24px; border: 1px solid #999; }
.k2-palette button[aria-pressed="true"] span { outline: 2px solid currentColor; outline-offset: 2px; }
.k2-swatch { vertical-align: middle; margin-right: 4px; width: 16px; height: 16px; }
@media (max-width: 440px) {
  .k2-options { grid-template-columns: 1fr; }
}
</style>
