<script setup>
import { computed, ref } from 'vue'
import { appStore } from '../stores/app'

const form = ref(JSON.parse(JSON.stringify(appStore.state.settings || {})))
if (!form.value.operational_mode) form.value.operational_mode = 'training'
if (typeof form.value.authorisation_confirmed !== 'boolean') form.value.authorisation_confirmed = false
const confirmationText = ref('')
const confirmationChecked = ref(Boolean(form.value.authorisation_confirmed))
const saved = ref(false)
const effectiveMode = computed(() => appStore.operationalTicketsEnabled.value ? 'Operational' : 'Training')

async function save() {
  saved.value = false
  if (form.value.operational_mode === 'operational' && !appStore.operatorConfig.operationalModeForced) {
    if (!confirmationChecked.value || confirmationText.value.trim().toUpperCase() !== 'ENABLE OPERATIONAL MODE') {
      appStore.state.error = 'To enable operational mode, confirm authorisation and type ENABLE OPERATIONAL MODE.'
      return
    }
    form.value.authorisation_confirmed = true
  } else if (form.value.operational_mode !== 'operational') {
    form.value.authorisation_confirmed = false
  }
  for (const [id, value] of Object.entries(form.value)) await appStore.save('settings', { id, value })
  appStore.state.settings = { ...form.value }
  saved.value = true
}
</script>

<template>
  <section class="page-heading">
    <div><p class="eyebrow dark">Configuration</p><h2>System settings</h2></div>
    <span class="mode-pill">{{ effectiveMode }}</span>
  </section>
  <section class="content-grid two-column">
    <article class="panel">
      <form @submit.prevent="save">
        <label>System mode
          <select v-model="form.operational_mode" :disabled="appStore.operatorConfig.operationalModeForced">
            <option value="training">Training — tickets are not valid</option>
            <option value="operational">Operational — live ticket issue</option>
          </select>
        </label>
        <div v-if="form.operational_mode === 'operational' && !appStore.operatorConfig.operationalModeForced" class="notice warning mode-confirmation">
          <div>
            <strong>Authorisation required</strong>
            <p>Only enable this after your organisation has approved fares, ticket wording, accounting, refunds, security and use of its branding.</p>
          </div>
        </div>
        <label v-if="form.operational_mode === 'operational' && !appStore.operatorConfig.operationalModeForced" class="check-label">
          <input v-model="confirmationChecked" type="checkbox" /> I confirm I am authorised to operate this ticketing system.
        </label>
        <label v-if="form.operational_mode === 'operational' && !appStore.operatorConfig.operationalModeForced">Type ENABLE OPERATIONAL MODE
          <input v-model="confirmationText" autocomplete="off" />
        </label>
        <label>GPS interval, seconds<input v-model.number="form.position_interval_seconds" type="number" min="10" /></label>
        <label>Position retention, days<input v-model.number="form.retention_days" type="number" min="1" /></label>
        <label>Printer mode
          <select v-model="form.printer_mode">
            <option value="browser">Browser / AirPrint</option>
            <option value="network">Network print bridge (future)</option>
            <option value="native">Native app SDK (future)</option>
          </select>
        </label>
        <label>Ticket footer<textarea v-model="form.ticket_footer" rows="3"></textarea></label>
        <button class="primary large">Save settings</button>
        <p v-if="saved" class="fine-print">Settings saved.</p>
      </form>
    </article>
    <article class="panel">
      <p class="eyebrow dark">Environment</p>
      <div class="status-list">
        <div><span>Operator</span><strong>{{ appStore.operatorConfig.name }}</strong></div>
        <div><span>Public operator code</span><strong>{{ appStore.operatorConfig.publicOperatorCode }}</strong></div>
        <div><span>Database</span><strong>{{ appStore.state.backendMode === 'supabase' ? 'Shared Supabase database' : 'Local device storage' }}</strong></div>
        <div><span>Ticket mode</span><strong>{{ effectiveMode }}</strong></div>
      </div>
      <div v-if="appStore.state.backendMode === 'local'" class="notice info">
        <span><strong>Local mode is working.</strong> Data is stored only in this browser. Connect Supabase before using several iPads, iPhones or office computers.</span>
      </div>
      <div class="notice warning">
        <span>Changing the ticket mode does not certify the system, connect card payments, or make unofficial branding authorised.</span>
      </div>
    </article>
  </section>
</template>
