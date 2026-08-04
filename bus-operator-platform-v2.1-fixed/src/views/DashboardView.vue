<script setup>
import { computed } from 'vue'
import { appStore } from '../stores/app'
const openDefects = computed(() => appStore.state.defects.filter(item => item.status !== 'resolved').length)
const activeDuties = computed(() => appStore.state.duties.filter(item => item.status === 'active').length)
const revenue = computed(() => `£${(appStore.todayRevenue.value / 100).toFixed(2)}`)
const recentTickets = computed(() => appStore.state.tickets.slice().sort((a,b) => String(b.issued_at).localeCompare(String(a.issued_at))).slice(0,8))
const routeName = id => appStore.state.routes.find(route => route.id === id)?.route_number || '—'
</script>
<template>
  <section class="page-heading"><div><p class="eyebrow dark">Control room</p><h2>Operations dashboard</h2></div><span class="mode-pill">{{ appStore.state.backendMode === 'supabase' ? 'Shared cloud database' : 'Local device database' }}</span></section>
  <section class="metric-grid four">
    <article class="metric-card"><span>Tickets today</span><strong>{{ appStore.todayTickets.value.length }}</strong><small>Issued transactions</small></article>
    <article class="metric-card"><span>Revenue today</span><strong>{{ revenue }}</strong><small>Excludes voids</small></article>
    <article class="metric-card"><span>Active duties</span><strong>{{ activeDuties }}</strong><small>Internal allocations</small></article>
    <article class="metric-card warning-card"><span>Open defects</span><strong>{{ openDefects }}</strong><small>Require review</small></article>
  </section>
  <section class="content-grid two-column">
    <article class="panel">
      <div class="panel-heading"><div><p class="eyebrow dark">Sales</p><h3>Recent tickets</h3></div></div>
      <div v-if="recentTickets.length" class="record-list">
        <div v-for="ticket in recentTickets" :key="ticket.id" class="record-row"><span><strong>{{ ticket.product_name }}</strong><small>{{ ticket.ticket_number }} · Route {{ routeName(ticket.route_id) }}</small></span><strong>£{{ (ticket.amount_pence/100).toFixed(2) }}</strong></div>
      </div><p v-else class="empty-state">No tickets have been issued yet.</p>
    </article>
    <article class="panel">
      <p class="eyebrow dark">Readiness</p><h3>Company setup status</h3>
      <div class="status-list">
        <div><span>Backend</span><strong>{{ appStore.state.backendMode === 'supabase' ? 'Connected and shared' : 'Local only — add Supabase for multiple devices' }}</strong></div>
        <div><span>Staff accounts</span><strong>{{ appStore.state.profiles.length }}</strong></div>
        <div><span>Company vehicles</span><strong>{{ appStore.state.vehicles.length }}</strong></div>
        <div><span>Company routes</span><strong>{{ appStore.state.routes.length }}</strong></div>
        <div><span>Offline queue</span><strong>{{ appStore.state.offlineQueue.length }}</strong></div>
      </div>
    </article>
  </section>
</template>
