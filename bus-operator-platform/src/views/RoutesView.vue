<script setup>
import { computed, ref } from 'vue'
import { appStore } from '../stores/app'
import EntityTable from '../components/EntityTable.vue'
const form = ref(blank()), editing = ref(false), search = ref('')
function blank(){return{id:'',route_number:'',origin:'',destination:'',description:'',external_id:'',stops:[],active:true}}
const rows=computed(()=>appStore.state.routes.filter(r=>`${r.route_number} ${r.origin} ${r.destination} ${r.description}`.toLowerCase().includes(search.value.toLowerCase())))
const columns=[{key:'route',label:'Route',value:'route_number'},{key:'origin',label:'Origin',value:'origin'},{key:'destination',label:'Destination',value:'destination'},{key:'description',label:'Description',value:'description'},{key:'stops',label:'Stops',value:r=>Array.isArray(r.stops)?r.stops.length:0}]
function edit(row){form.value={...row,stops:Array.isArray(row.stops)?row.stops:[]};editing.value=true}
async function submit(){await appStore.save('routes',form.value);form.value=blank();editing.value=false}
async function del(row){if(confirm(`Delete route ${row.route_number}?`))await appStore.remove('routes',row.id)}
function importStops(event){const file=event.target.files?.[0];if(!file)return;const reader=new FileReader();reader.onload=()=>{try{const parsed=JSON.parse(reader.result);if(!Array.isArray(parsed))throw new Error('Expected an array');form.value.stops=parsed}catch(e){appStore.state.error=`Stop JSON could not be read: ${e.message}`}};reader.readAsText(file)}
</script>
<template>
  <section class="page-heading"><div><p class="eyebrow dark">Network configuration</p><h2>Company routes and stops</h2></div></section>
  <section class="content-grid split-form">
    <article class="panel"><p class="eyebrow dark">{{editing?'Edit route':'Add route'}}</p><form @submit.prevent="submit"><label>Route number<input v-model="form.route_number" required/></label><label>Origin<input v-model="form.origin"/></label><label>Destination<input v-model="form.destination"/></label><label>Description<input v-model="form.description"/></label><label>Stops JSON file<input type="file" accept="application/json" @change="importStops"/></label><p class="fine-print">Each stop may contain name, latitude and longitude. The driver ETM can suggest the nearest stop when coordinates are present.</p><label class="check-label"><input v-model="form.active" type="checkbox"/> Active route</label><button class="primary large">Save route</button></form></article>
    <article class="panel"><input v-model="search" placeholder="Search company routes"/><EntityTable :columns="columns" :rows="rows" @edit="edit" @delete="del"/></article>
  </section>
</template>
