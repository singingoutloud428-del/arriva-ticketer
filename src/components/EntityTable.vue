<script setup>
defineProps({ columns: { type: Array, required: true }, rows: { type: Array, required: true }, empty: { type: String, default: 'No records.' }, rowKey: { type: String, default: 'id' } })
defineEmits(['edit','delete'])
function display(row, column) {
  const value = typeof column.value === 'function' ? column.value(row) : row[column.value || column.key]
  return value === true ? 'Yes' : value === false ? 'No' : value ?? '—'
}
</script>
<template>
  <div class="table-wrap">
    <table class="data-table">
      <thead><tr><th v-for="column in columns" :key="column.key">{{ column.label }}</th><th class="actions-column">Actions</th></tr></thead>
      <tbody v-if="rows.length">
        <tr v-for="row in rows" :key="row[rowKey]">
          <td v-for="column in columns" :key="column.key" :data-label="column.label">{{ display(row, column) }}</td>
          <td class="row-actions"><button class="text-button" type="button" @click="$emit('edit', row)">Edit</button><button class="text-button danger" type="button" @click="$emit('delete', row)">Delete</button></td>
        </tr>
      </tbody>
    </table>
    <p v-if="!rows.length" class="empty-state">{{ empty }}</p>
  </div>
</template>
