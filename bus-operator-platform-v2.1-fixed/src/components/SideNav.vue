<script setup>
import { computed } from 'vue'
import { appStore } from '../stores/app'
const props = defineProps({ view: String, open: Boolean })
const emit = defineEmits(['change', 'close'])
const items = [
  ['dashboard','Dashboard','▦'], ['driver','Driver ETM','▣'], ['network','Public network','⌁'], ['routes','Company routes','⇄'], ['duties','Duties','◷'],
  ['live','Live tracking','◎'], ['staff','Staff','♙'], ['fleet','Fleet','▰'], ['fares','Fares','£'], ['tickets','Tickets & revenue','▤'],
  ['inspector','Inspector','⌕'], ['messages','Messages','✉'], ['defects','Checks & defects','⚠'], ['settings','Settings','⚙'],
]
const visible = computed(() => items.filter(([id]) => appStore.can(id)))
function choose(id) { emit('change', id); emit('close') }
</script>

<template>
  <div v-if="open" class="nav-backdrop" @click="$emit('close')"></div>
  <aside :class="['side-nav', { open }]">
    <div class="operator-mark">{{ appStore.operatorConfig.shortName }}</div>
    <nav aria-label="Operations navigation">
      <button v-for="[id,label,icon] in visible" :key="id" type="button" :class="['nav-item',{active:view===id}]" @click="choose(id)">
        <span>{{ icon }}</span><span>{{ label }}</span>
      </button>
    </nav>
    <div class="nav-footer">
      <small>{{ appStore.state.backendMode === 'supabase' ? 'Shared cloud database' : 'Local device database' }}</small>
      <small>{{ appStore.state.offlineQueue.length }} queued change{{ appStore.state.offlineQueue.length === 1 ? '' : 's' }}</small>
    </div>
  </aside>
</template>
