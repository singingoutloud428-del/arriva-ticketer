<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { appStore } from './stores/app'
import AppHeader from './components/AppHeader.vue'
import SideNav from './components/SideNav.vue'
import LoginView from './views/LoginView.vue'
import DashboardView from './views/DashboardView.vue'
import DriverView from './views/DriverView.vue'
import NetworkView from './views/NetworkView.vue'
import RoutesView from './views/RoutesView.vue'
import DutiesView from './views/DutiesView.vue'
import StaffView from './views/StaffView.vue'
import FleetView from './views/FleetView.vue'
import FaresView from './views/FaresView.vue'
import TicketsView from './views/TicketsView.vue'
import LiveView from './views/LiveView.vue'
import InspectorView from './views/InspectorView.vue'
import MessagesView from './views/MessagesView.vue'
import DefectsView from './views/DefectsView.vue'
import SettingsView from './views/SettingsView.vue'

const view = ref(location.hash.slice(1) || 'dashboard')
const menuOpen = ref(false)
const views = { dashboard:DashboardView, driver:DriverView, network:NetworkView, routes:RoutesView, duties:DutiesView, staff:StaffView, fleet:FleetView, fares:FaresView, tickets:TicketsView, live:LiveView, inspector:InspectorView, messages:MessagesView, defects:DefectsView, settings:SettingsView }
const current = computed(() => views[view.value] || DashboardView)
function changeView(next) { view.value = next; location.hash = next; window.scrollTo(0,0) }
watch(() => appStore.state.user, user => { if (user && !appStore.can(view.value)) changeView(user.role === 'driver' ? 'driver' : user.role === 'inspector' ? 'inspector' : 'dashboard') })
window.addEventListener('hashchange', () => { const next=location.hash.slice(1); if(next && appStore.can(next)) view.value=next })
onMounted(() => appStore.init())
</script>
<template>
  <div v-if="!appStore.state.initialized" class="loading-page">Loading operations platform…</div>
  <LoginView v-else-if="!appStore.state.user" />
  <div v-else class="app-shell">
    <AppHeader :view="view" @toggle-menu="menuOpen=!menuOpen" />
    <SideNav :view="view" :open="menuOpen" @change="changeView" @close="menuOpen=false" />
    <main class="app-main">
      <div v-if="appStore.state.error" class="notice error"><span>{{appStore.state.error}}</span><button class="text-button" @click="appStore.state.error=''">Dismiss</button></div>
      <component :is="current" />
    </main>
  </div>
</template>
