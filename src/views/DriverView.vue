<script setup>
import { computed, onBeforeUnmount, ref } from 'vue'
import { appStore } from '../stores/app'
const selectedDuty = ref('')
const payment = ref('card')
const boardingStop = ref('')
const locationStatus = ref('Not started')
const lastPosition = ref(null)
const lastTicket = ref(null)
const checkComplete = ref(false)
let watchId = null

const availableDuties = computed(() => appStore.state.duties.filter(duty => duty.service_date === new Date().toISOString().slice(0,10) && (!duty.driver_id || duty.driver_id === appStore.state.user?.id)))
const duty = computed(() => appStore.state.activeDuty || appStore.state.duties.find(item => item.id === selectedDuty.value))
const vehicle = computed(() => appStore.state.vehicles.find(item => item.id === duty.value?.vehicle_id))
const route = computed(() => appStore.state.routes.find(item => item.id === duty.value?.route_id))
const activeFares = computed(() => appStore.state.fares.filter(fare => fare.active))
const dutyTickets = computed(() => appStore.state.tickets.filter(ticket => ticket.duty_id === appStore.state.activeDuty?.id))
const dutyTotal = computed(() => dutyTickets.value.reduce((sum,ticket)=>sum+Number(ticket.amount_pence||0),0))
function distanceMetres(aLat,aLng,bLat,bLng){const R=6371000;const toRad=n=>n*Math.PI/180;const dLat=toRad(bLat-aLat),dLng=toRad(bLng-aLng);const x=Math.sin(dLat/2)**2+Math.cos(toRad(aLat))*Math.cos(toRad(bLat))*Math.sin(dLng/2)**2;return 2*R*Math.atan2(Math.sqrt(x),Math.sqrt(1-x))}
function suggestNearestStop(position){const stops=Array.isArray(route.value?.stops)?route.value.stops:[];if(!stops.length||boardingStop.value)return;const ranked=stops.map(stop=>({...stop,distance:distanceMetres(position.coords.latitude,position.coords.longitude,Number(stop.latitude),Number(stop.longitude))})).filter(stop=>Number.isFinite(stop.distance)).sort((a,b)=>a.distance-b.distance);if(ranked[0]&&ranked[0].distance<500)boardingStop.value=ranked[0].name||ranked[0].stop_name||''}

function startGps() {
  if (!navigator.geolocation) { locationStatus.value = 'Unsupported'; return }
  locationStatus.value = 'Requesting permission'
  watchId = navigator.geolocation.watchPosition(async position => {
    lastPosition.value = position
    suggestNearestStop(position)
    locationStatus.value = `Connected · ${Math.round(position.coords.accuracy)} m`
    if (appStore.state.activeDuty) await appStore.recordPosition(position).catch(() => {})
  }, error => locationStatus.value = error.message, { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 })
}
async function startDuty() {
  const selected = appStore.state.duties.find(item => item.id === selectedDuty.value)
  if (!selected || !checkComplete.value) return
  const active = await appStore.startDuty({ ...selected, driver_id: appStore.state.user.id })
  await appStore.save('vehicle_checks', { id:'', duty_id:active.id, vehicle_id:active.vehicle_id, driver_id:appStore.state.user.id, answers:{ driver_confirmation:true, lights:'checked', doors:'checked', tyres:'checked', accessibility:'checked' }, notes:'Pre-service check confirmed in driver ETM.', submitted_at:new Date().toISOString() })
  startGps()
}
async function sell(fare) {
  const popup = window.open('', '_blank', 'width=430,height=760')
  try {
    lastTicket.value = await appStore.createTicket({ fare, payment_method: payment.value, boarding_stop: boardingStop.value, latitude: lastPosition.value?.coords.latitude ?? null, longitude: lastPosition.value?.coords.longitude ?? null })
    printTicket(lastTicket.value, popup)
  } catch (error) {
    popup?.close()
    appStore.state.error = error.message
  }
}
function printTicket(ticket, existingPopup = null) {
  const popup = existingPopup || window.open('', '_blank', 'width=430,height=760')
  if (!popup) return
  popup.document.write(`<!doctype html><html><head><meta name="viewport" content="width=device-width"><title>${ticket.ticket_number}</title><style>body{width:58mm;margin:0 auto;padding:7mm 3mm;font:13px ui-monospace,monospace;color:#000}h1{text-align:center;font-size:17px}.big{text-align:center;font-size:20px;font-weight:800}.line{border-top:1px dashed #000;margin:9px 0}p{margin:5px 0}button{width:100%;padding:12px}@media print{button{display:none}}</style></head><body><h1>${appStore.operatorConfig.name}</h1><div class="line"></div><p class="big">${ticket.product_name}</p><p>Route: ${route.value?.route_number || '—'}</p><p>${route.value?.description || ''}</p><p>Vehicle: ${vehicle.value?.fleet_number || '—'}</p><p>Driver: ${appStore.state.user?.employee_number || '—'}</p><p>Payment: ${ticket.payment_method}</p><p>Date: ${new Date(ticket.issued_at).toLocaleDateString('en-GB')}</p><p>Time: ${new Date(ticket.issued_at).toLocaleTimeString('en-GB')}</p><p class="big">£${(ticket.amount_pence/100).toFixed(2)}</p><div class="line"></div><p>${ticket.ticket_number}</p><p>${ticket.validity_note}</p><p>${appStore.state.settings.ticket_footer || ''}</p><button onclick="window.print()">Print / AirPrint</button></body></html>`)
  popup.document.close()
}
async function finish() {
  if (watchId != null) navigator.geolocation.clearWatch(watchId)
  watchId = null
  await appStore.endDuty()
  selectedDuty.value = ''; checkComplete.value = false
}
onBeforeUnmount(() => watchId != null && navigator.geolocation.clearWatch(watchId))
</script>
<template>
  <div :class="['notice', appStore.operationalTicketsEnabled.value ? 'info' : 'warning']"><span><strong>{{ appStore.systemModeLabel.value }}.</strong> {{ appStore.operationalTicketsEnabled.value ? 'Tickets are being issued in operational mode.' : 'Printed tickets are marked not valid for travel.' }}</span></div>
  <div v-if="appStore.state.error" class="notice error">{{ appStore.state.error }}</div>
  <section v-if="!appStore.state.activeDuty" class="content-grid two-column">
    <article class="panel"><p class="eyebrow dark">Driver ETM</p><h2>Start duty</h2>
      <label>Allocated duty<select v-model="selectedDuty"><option value="" disabled>Select today’s duty</option><option v-for="item in availableDuties" :key="item.id" :value="item.id">{{ item.duty_code }} · {{ item.start_time }}–{{ item.end_time }}</option></select></label>
      <div v-if="duty" class="selected-summary"><strong>Route {{ route?.route_number }}</strong><span>{{ route?.description }}</span><span>Vehicle {{ vehicle?.fleet_number }} · {{ vehicle?.registration }}</span></div>
      <label class="check-label"><input v-model="checkComplete" type="checkbox" /> I have completed the pre-service vehicle check.</label>
      <button class="primary large" :disabled="!selectedDuty || !checkComplete" @click="startDuty">Start duty and GPS</button>
    </article>
    <article class="panel"><p class="eyebrow dark">Device</p><h2>Status</h2><div class="status-list"><div><span>Driver</span><strong>{{ appStore.state.user.full_name }}</strong></div><div><span>Connection</span><strong>{{ appStore.state.online ? 'Online' : 'Offline' }}</strong></div><div><span>Queued records</span><strong>{{ appStore.state.offlineQueue.length }}</strong></div><div><span>GPS</span><strong>{{ locationStatus }}</strong></div></div></article>
  </section>
  <section v-else>
    <div class="journey-strip"><div><span>Duty</span><strong>{{ duty?.duty_code }}</strong></div><div><span>Route</span><strong>{{ route?.route_number }} · {{ route?.description }}</strong></div><div><span>Vehicle</span><strong>{{ vehicle?.fleet_number }}</strong></div><div><span>GPS</span><strong>{{ locationStatus }}</strong></div></div>
    <div class="ticket-controls"><label>Boarding stop<input v-model="boardingStop" placeholder="Current or manual stop" /></label><label>Payment<select v-model="payment"><option value="card">Card</option><option value="cash">Cash</option><option value="pass">Pass</option></select></label></div>
    <div class="fare-grid"><button v-for="fare in activeFares" :key="fare.id" class="fare-button" @click="sell(fare)"><span>{{ fare.name }}</span><strong>£{{ (fare.price_pence/100).toFixed(2) }}</strong></button></div>
    <section class="content-grid two-column compact-top"><article class="panel"><p class="eyebrow dark">Duty sales</p><h3>{{ dutyTickets.length }} tickets</h3><div class="record-list"><div v-for="ticket in dutyTickets.slice(0,8)" :key="ticket.id" class="record-row"><span><strong>{{ ticket.product_name }}</strong><small>{{ new Date(ticket.issued_at).toLocaleTimeString('en-GB') }} · {{ ticket.payment_method }}</small></span><strong>£{{ (ticket.amount_pence/100).toFixed(2) }}</strong></div></div></article><article class="panel summary-panel"><p class="eyebrow dark">Duty total</p><div class="big-total">£{{ (dutyTotal/100).toFixed(2) }}</div><button class="secondary large" @click="finish">End duty</button></article></section>
  </section>
</template>
