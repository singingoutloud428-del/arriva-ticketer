import { computed, reactive } from 'vue'
import { backendConfigured, supabase } from '../lib/supabase'
import { operatorConfig } from '../config/operator'
import { routesSnapshot } from '../data/routesSnapshot'

const STORAGE_KEY = 'bus-operator-platform-local-v3'
const LEGACY_STORAGE_KEY = 'bus-operator-platform-demo-v2'
const QUEUE_KEY = 'bus-operator-offline-queue-v2'
const uid = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`
const now = () => new Date().toISOString()
const today = () => new Date().toISOString().slice(0, 10)

const localLogins = {
  'admin@local.app': { password: 'admin123', id: 'demo-admin', full_name: 'Operations Admin', employee_number: 'ADM001', role: 'admin', depot: 'Head Office' },
  'controller@local.app': { password: 'control123', id: 'demo-controller', full_name: 'Duty Controller', employee_number: 'CTL001', role: 'controller', depot: 'Maidstone' },
  'driver@local.app': { password: 'driver123', id: 'demo-driver', full_name: 'Demo Driver', employee_number: 'DRV001', role: 'driver', depot: 'Maidstone' },
  'inspector@local.app': { password: 'inspect123', id: 'demo-inspector', full_name: 'Revenue Inspector', employee_number: 'INS001', role: 'inspector', depot: 'Kent & Surrey' },
}

function seed() {
  const routeRows = routesSnapshot.map(route => ({
    id: route.id, route_number: route.lineName, origin: route.origin, destination: route.destination,
    description: route.description, external_id: route.id, active: true,
  }))
  return {
    profiles: Object.values(localLogins).map(({ password, ...profile }) => ({ ...profile, active: true })),
    vehicles: [
      { id: 'veh-1', fleet_number: '4521', registration: 'DEMO 4521', vehicle_type: 'Double deck', depot: 'Maidstone', capacity: 78, active: true },
      { id: 'veh-2', fleet_number: '3908', registration: 'DEMO 3908', vehicle_type: 'Single deck', depot: 'Gillingham', capacity: 42, active: true },
      { id: 'veh-3', fleet_number: '6501', registration: 'DEMO 6501', vehicle_type: 'Electric double deck', depot: 'Dartford', capacity: 74, active: true },
    ],
    routes: routeRows,
    duties: [
      { id: 'duty-1', duty_code: 'M101-A', service_date: today(), route_id: routeRows.find(r => r.route_number === '101')?.id || routeRows[0].id, vehicle_id: 'veh-1', driver_id: 'demo-driver', start_time: '06:15', end_time: '14:15', status: 'planned', source: 'internal' },
      { id: 'duty-2', duty_code: 'G700-B', service_date: today(), route_id: routeRows.find(r => r.route_number === '700')?.id || routeRows[1].id, vehicle_id: 'veh-2', driver_id: null, start_time: '09:30', end_time: '18:10', status: 'planned', source: 'internal' },
    ],
    fares: [
      { id: 'fare-1', name: 'Adult single', price_pence: 350, payment_methods: ['cash', 'card'], active: true },
      { id: 'fare-2', name: 'Child single', price_pence: 175, payment_methods: ['cash', 'card'], active: true },
      { id: 'fare-3', name: 'Adult return', price_pence: 550, payment_methods: ['cash', 'card'], active: true },
      { id: 'fare-4', name: 'Day ticket', price_pence: 700, payment_methods: ['cash', 'card'], active: true },
      { id: 'fare-5', name: 'Concession', price_pence: 0, payment_methods: ['pass'], active: true },
    ],
    tickets: [],
    positions: [],
    messages: [
      { id: 'msg-1', subject: 'Welcome', body: 'Check your allocated vehicle and complete the pre-service check before leaving the depot.', audience: 'all', priority: 'normal', created_at: now(), created_by: 'demo-admin' },
      { id: 'msg-2', subject: 'Control notice', body: 'Use the messages screen for operational updates. Do not rely on the public tracking feed for safety-critical decisions.', audience: 'drivers', priority: 'high', created_at: now(), created_by: 'demo-controller' },
    ],
    message_receipts: [],
    checks: [],
    defects: [
      { id: 'def-1', vehicle_id: 'veh-2', duty_id: null, reported_by: 'demo-driver', category: 'Interior', severity: 'minor', description: 'Sample defect record: damaged seat trim.', status: 'open', created_at: now() },
    ],
    settings: { position_interval_seconds: 20, retention_days: 90, printer_mode: 'browser', ticket_footer: 'Thank you for travelling with us.', operational_mode: 'training', authorisation_confirmed: false },
  }
}

function loadLocal() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY) || '{}'
    return { ...seed(), ...JSON.parse(raw) }
  } catch { return seed() }
}
function loadQueue() {
  try { return JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]') } catch { return [] }
}

const state = reactive({
  initialized: false,
  busy: false,
  error: '',
  backendMode: backendConfigured ? 'supabase' : 'local',
  user: null,
  profiles: [], vehicles: [], routes: [], duties: [], fares: [], tickets: [], positions: [], messages: [], message_receipts: [], checks: [], defects: [], settings: {},
  activeDuty: null,
  publicLive: [], publicTrips: [],
  offlineQueue: loadQueue(),
  online: navigator.onLine,
})

window.addEventListener('online', () => { state.online = true; flushQueue() })
window.addEventListener('offline', () => { state.online = false })

function persistLocal() {
  if (state.backendMode !== 'local') return
  const payload = {}
  for (const table of ['profiles','vehicles','routes','duties','fares','tickets','positions','messages','message_receipts','checks','defects','settings']) payload[table] = state[table]
  localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
}
function persistQueue() { localStorage.setItem(QUEUE_KEY, JSON.stringify(state.offlineQueue)) }

async function init() {
  if (state.initialized) return
  state.busy = true
  try {
    if (backendConfigured) {
      const { data } = await supabase.auth.getSession()
      if (data.session) await setSessionUser(data.session.user)
      supabase.auth.onAuthStateChange((_event, session) => session ? setSessionUser(session.user) : clearUser())
    } else {
      const data = loadLocal()
      Object.assign(state, data)
      const savedUserId = sessionStorage.getItem('bus-local-user')
      state.user = state.profiles.find(profile => profile.id === savedUserId) || null
    }
  } catch (error) { state.error = error.message }
  finally { state.initialized = true; state.busy = false }
}

async function setSessionUser(authUser) {
  const { data, error } = await supabase.from('profiles').select('*').eq('id', authUser.id).single()
  if (error) throw error
  state.user = data
  await loadPrivateData()
}
function clearUser() { state.user = null; state.activeDuty = null }

async function signIn(email, password) {
  state.error = ''; state.busy = true
  try {
    if (backendConfigured) {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) throw error
    } else {
      const login = localLogins[email.toLowerCase()]
      if (!login || login.password !== password) throw new Error('Incorrect local account email or password.')
      state.user = state.profiles.find(profile => profile.id === login.id)
      sessionStorage.setItem('bus-local-user', login.id)
    }
  } finally { state.busy = false }
}
async function signOut() {
  if (backendConfigured) await supabase.auth.signOut()
  sessionStorage.removeItem('bus-local-user')
  clearUser()
}

const tables = ['profiles','vehicles','routes','duties','fares','tickets','vehicle_positions','messages','message_receipts','vehicle_checks','defects']
const aliases = { vehicle_positions: 'positions', vehicle_checks: 'checks' }
async function loadPrivateData() {
  if (!backendConfigured || !state.user) return
  state.busy = true; state.error = ''
  try {
    for (const table of tables) {
      const query = supabase.from(table).select('*')
      const { data, error } = await query
      if (error) throw error
      state[aliases[table] || table] = data || []
    }
    const { data: settings } = await supabase.from('settings').select('*')
    state.settings = Object.fromEntries((settings || []).map(row => [row.id, row.value]))
  } catch (error) { state.error = error.message }
  finally { state.busy = false }
}

async function save(table, record) {
  if (table === 'settings') {
    const row = { id: record.id, value: record.value }
    if (backendConfigured) {
      const { error } = await supabase.from('settings').upsert(row)
      if (error) throw error
    }
    state.settings[row.id] = row.value
    persistLocal()
    return row
  }
  const storeName = aliases[table] || table
  const row = { ...record, id: record.id || uid() }
  if (backendConfigured) {
    if (!state.online) {
      state.offlineQueue.push({ action: 'upsert', table, row, queued_at: now() }); persistQueue()
    } else {
      const { data, error } = await supabase.from(table).upsert(row).select().single()
      if (error) throw error
      Object.assign(row, data)
    }
  }
  const index = state[storeName].findIndex(item => item.id === row.id)
  if (index >= 0) state[storeName][index] = row; else state[storeName].unshift(row)
  persistLocal()
  return row
}

async function remove(table, id) {
  const storeName = aliases[table] || table
  if (backendConfigured) {
    const { error } = await supabase.from(table).delete().eq('id', id)
    if (error) throw error
  }
  state[storeName] = state[storeName].filter(item => item.id !== id)
  persistLocal()
}

async function flushQueue() {
  if (!backendConfigured || !state.online || !state.offlineQueue.length) return
  const remaining = []
  for (const item of state.offlineQueue) {
    try {
      if (item.action === 'upsert') {
        const { error } = await supabase.from(item.table).upsert(item.row)
        if (error) throw error
      }
    } catch { remaining.push(item) }
  }
  state.offlineQueue = remaining; persistQueue()
}

async function startDuty(duty) {
  const updated = await save('duties', { ...duty, status: 'active', actual_start: now() })
  state.activeDuty = updated
  return updated
}
async function endDuty() {
  if (!state.activeDuty) return
  await save('duties', { ...state.activeDuty, status: 'completed', actual_end: now() })
  state.activeDuty = null
}

async function createTicket({ fare, payment_method, boarding_stop = '', latitude = null, longitude = null }) {
  if (!state.activeDuty || !state.user) throw new Error('Start a duty before issuing tickets.')
  const sequence = String(Date.now()).slice(-9)
  const ticket = {
    id: uid(), ticket_number: `${operatorConfig.shortName}-${sequence}`, duty_id: state.activeDuty.id,
    route_id: state.activeDuty.route_id, vehicle_id: state.activeDuty.vehicle_id, driver_id: state.user.id,
    fare_id: fare.id, product_name: fare.name, amount_pence: Number(fare.price_pence), payment_method,
    issued_at: now(), boarding_stop, latitude, longitude, status: 'issued',
    validity_note: operationalTicketsEnabled.value ? `Issued by ${operatorConfig.name}` : 'TRAINING TICKET — NOT VALID FOR TRAVEL',
  }
  return save('tickets', ticket)
}

async function recordPosition(position) {
  if (!state.activeDuty || !state.user) return
  return save('vehicle_positions', {
    id: uid(), duty_id: state.activeDuty.id, vehicle_id: state.activeDuty.vehicle_id, driver_id: state.user.id,
    latitude: position.coords.latitude, longitude: position.coords.longitude, accuracy: position.coords.accuracy,
    speed: position.coords.speed, heading: position.coords.heading, recorded_at: now(),
  })
}

async function saveImportedRoutes(rows) {
  for (const source of rows) {
    const existing = state.routes.find(item => item.external_id && item.external_id === source.external_id)
    const row = { ...source, id: existing?.id || (backendConfigured ? uid() : source.id || uid()), active: true }
    await save('routes', row)
  }
}
async function saveImportedVehicles(rows) {
  for (const source of rows) {
    const existing = state.vehicles.find(item => item.external_id && item.external_id === source.external_id)
    const row = { ...source, id: existing?.id || (backendConfigured ? uid() : source.id || uid()), active: source.active !== false }
    await save('vehicles', row)
  }
}

function can(view) {
  const role = state.user?.role
  if (!role) return false
  if (role === 'admin') return true
  const permissions = {
    controller: ['dashboard','network','routes','duties','live','fleet','tickets','messages','defects'],
    inspector: ['dashboard','live','inspector','tickets'],
    driver: ['driver','messages','defects'],
  }
  return permissions[role]?.includes(view) || false
}

const operationalTicketsEnabled = computed(() => {
  if (operatorConfig.operationalModeForced) return true
  return state.settings?.operational_mode === 'operational' && state.settings?.authorisation_confirmed === true
})
const systemModeLabel = computed(() => operationalTicketsEnabled.value ? 'Operational mode' : 'Training mode')

const activeTickets = computed(() => state.tickets.filter(ticket => ticket.status === 'issued'))
const todayTickets = computed(() => activeTickets.value.filter(ticket => String(ticket.issued_at).slice(0, 10) === today()))
const todayRevenue = computed(() => todayTickets.value.reduce((sum, ticket) => sum + Number(ticket.amount_pence || 0), 0))

export const appStore = {
  state, operatorConfig, init, signIn, signOut, loadPrivateData, save, remove, flushQueue, startDuty, endDuty,
  createTicket, recordPosition, saveImportedRoutes, saveImportedVehicles, can, operationalTicketsEnabled, systemModeLabel, activeTickets, todayTickets, todayRevenue,
}
