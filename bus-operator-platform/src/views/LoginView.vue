<script setup>
import { ref } from 'vue'
import { appStore } from '../stores/app'
const email = ref('admin@demo.local')
const password = ref('admin123')
async function submit() {
  try { await appStore.signIn(email.value.trim(), password.value) }
  catch (error) { appStore.state.error = error.message }
}
</script>
<template>
  <main class="login-page">
    <section class="login-card">
      <div class="login-brand"><div class="operator-mark large-mark">{{ appStore.operatorConfig.shortName }}</div><div><p class="eyebrow dark">Secure staff access</p><h1>{{ appStore.operatorConfig.name }}</h1></div></div>
      <div v-if="appStore.state.error" class="notice error">{{ appStore.state.error }}</div>
      <form @submit.prevent="submit">
        <label>Email address<input v-model="email" type="email" autocomplete="username" required /></label>
        <label>Password<input v-model="password" type="password" autocomplete="current-password" required /></label>
        <button class="primary large" :disabled="appStore.state.busy">{{ appStore.state.busy ? 'Signing in…' : 'Sign in' }}</button>
      </form>
      <div v-if="appStore.state.backendMode === 'demo'" class="demo-accounts">
        <strong>Demo accounts</strong>
        <p>Admin: admin@demo.local / admin123</p><p>Driver: driver@demo.local / driver123</p><p>Inspector: inspector@demo.local / inspect123</p>
      </div>
    </section>
  </main>
</template>
