<script setup>
import { computed, ref } from 'vue'
import { appStore } from '../stores/app'
import { fetchPublicLive, fetchPublicRoutes, fetchPublicVehicles } from '../services/bustimes'
const publicRoutes = ref([]), publicVehicles = ref([]), live = ref([]), loading = ref(''), error = ref(''), search = ref('')
const filteredRoutes = computed(() => { const term=search.value.toLowerCase(); return publicRoutes.value.filter(r=>`${r.route_number} ${r.description}`.toLowerCase().includes(term)) })
async function load(type) {
  loading.value=type; error.value=''
  try { if(type==='routes') publicRoutes.value=await fetchPublicRoutes(); if(type==='vehicles') publicVehicles.value=await fetchPublicVehicles(); if(type==='live') live.value=await fetchPublicLive() }
  catch(e){ error.value=e.message } finally { loading.value='' }
}
</script>
<template>
  <section class="page-heading"><div><p class="eyebrow dark">External network</p><h2>Public routes, fleet records and tracking</h2></div></section>
  <div class="notice warning"><strong>Public-data boundary:</strong> this page is for network awareness. Save only verified records into your private company database. Public vehicle records may represent ticket machines and can be incomplete.</div>
  <div v-if="error" class="notice error">{{ error }}</div>
  <section class="button-row"><button class="primary" @click="load('routes')">{{loading==='routes'?'Loading…':'Load public routes'}}</button><button class="primary" @click="load('vehicles')">{{loading==='vehicles'?'Loading…':'Load public vehicles'}}</button><button class="primary" @click="load('live')">{{loading==='live'?'Loading…':'Load live positions'}}</button></section>
  <section class="content-grid two-column">
    <article class="panel"><div class="panel-heading"><div><p class="eyebrow dark">Routes</p><h3>{{ publicRoutes.length }} public records</h3></div><button v-if="publicRoutes.length && appStore.can('settings')" class="secondary" @click="appStore.saveImportedRoutes(publicRoutes)">Save to company routes</button></div><input v-model="search" placeholder="Search routes"/><div class="table-wrap"><table class="data-table"><thead><tr><th>Route</th><th>Description</th></tr></thead><tbody><tr v-for="row in filteredRoutes" :key="row.id"><td><strong>{{row.route_number}}</strong></td><td>{{row.description}}</td></tr></tbody></table></div></article>
    <article class="panel"><div class="panel-heading"><div><p class="eyebrow dark">Fleet records</p><h3>{{ publicVehicles.length }} public records</h3></div><button v-if="publicVehicles.length && appStore.can('settings')" class="secondary" @click="appStore.saveImportedVehicles(publicVehicles)">Save to company fleet</button></div><div class="table-wrap"><table class="data-table"><thead><tr><th>Fleet</th><th>Registration</th><th>Type</th></tr></thead><tbody><tr v-for="row in publicVehicles" :key="row.id"><td>{{row.fleet_number}}</td><td>{{row.registration}}</td><td>{{row.vehicle_type}}</td></tr></tbody></table></div></article>
  </section>
  <section class="panel compact-top"><p class="eyebrow dark">Live public feed</p><h3>{{live.length}} reporting vehicles</h3><div class="vehicle-grid"><article v-for="row in live" :key="row.id+row.timestamp" class="vehicle-card"><span class="route-badge">{{row.route}}</span><h4>{{row.vehicle}}</h4><p>{{row.destination}}</p><a :href="`https://www.openstreetmap.org/?mlat=${row.latitude}&mlon=${row.longitude}#map=16/${row.latitude}/${row.longitude}`" target="_blank" rel="noreferrer">Open map</a></article></div></section>
</template>
