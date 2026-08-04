<script setup>
import { appStore } from '../stores/app'
defineProps({ view: String })
defineEmits(['toggle-menu'])
</script>

<template>
  <header class="top-header">
    <button class="menu-button" type="button" aria-label="Open navigation" @click="$emit('toggle-menu')">☰</button>
    <div class="brand-block">
      <p class="eyebrow">Operations platform</p>
      <h1>{{ appStore.operatorConfig.name }}</h1>
    </div>
    <div class="header-status">
      <span :class="['status-dot', appStore.state.online ? 'online' : 'offline']"></span>
      <span>{{ appStore.state.online ? 'Online' : 'Offline' }}</span>
      <strong>{{ appStore.state.user?.full_name }}</strong>
      <button class="ghost light" type="button" @click="appStore.signOut">Sign out</button>
    </div>
  </header>
</template>
