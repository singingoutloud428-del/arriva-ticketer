<script setup>
import { computed, ref } from 'vue'
import { appStore } from '../stores/app'
import EntityTable from '../components/EntityTable.vue'
const form=ref(blank()),editing=ref(false),search=ref('')
function blank(){return{id:'',full_name:'',employee_number:'',role:'driver',depot:'',active:true}}
const rows=computed(()=>appStore.state.profiles.filter(r=>`${r.full_name} ${r.employee_number} ${r.role}`.toLowerCase().includes(search.value.toLowerCase())))
const columns=[{key:'name',label:'Name',value:'full_name'},{key:'employee',label:'Employee no.',value:'employee_number'},{key:'role',label:'Role',value:'role'},{key:'depot',label:'Depot',value:'depot'},{key:'active',label:'Active',value:'active'}]
function edit(r){form.value={...r};editing.value=true}
async function submit(){await appStore.save('profiles',form.value);form.value=blank();editing.value=false}
async function del(r){if(confirm(`Delete ${r.full_name}?`))await appStore.remove('profiles',r.id)}
</script>
<template><section class="page-heading"><div><p class="eyebrow dark">Administration</p><h2>Staff and permissions</h2></div></section><div class="notice info">For Supabase mode, create the person’s login in Supabase Authentication first, then use the same user UUID for the profile record.</div><section class="content-grid split-form"><article class="panel"><p class="eyebrow dark">{{editing?'Edit profile':'Add profile'}}</p><form @submit.prevent="submit"><label>User UUID / ID<input v-model="form.id" required /></label><label>Full name<input v-model="form.full_name" required /></label><label>Employee number<input v-model="form.employee_number" required /></label><label>Role<select v-model="form.role"><option>admin</option><option>controller</option><option>driver</option><option>inspector</option></select></label><label>Depot<input v-model="form.depot" /></label><label class="check-label"><input v-model="form.active" type="checkbox"/> Active account</label><button class="primary large">Save profile</button></form></article><article class="panel"><input v-model="search" placeholder="Search staff"/><EntityTable :columns="columns" :rows="rows" @edit="edit" @delete="del" /></article></section></template>
