import { operatorConfig } from '../config/operator'
const OPERATOR_CODE = operatorConfig.publicOperatorCode

function proxyBase() {
  return import.meta.env.DEV ? '/bustimes-dev' : '/.netlify/functions/bustimes'
}

function buildUrl(path, params = {}) {
  if (import.meta.env.DEV) {
    const url = new URL(`${proxyBase()}/${path}`, window.location.origin)
    Object.entries(params).forEach(([key, value]) => value !== '' && value != null && url.searchParams.set(key, value))
    return url.toString()
  }
  const url = new URL(proxyBase(), window.location.origin)
  url.searchParams.set('path', path)
  Object.entries(params).forEach(([key, value]) => value !== '' && value != null && url.searchParams.set(key, value))
  return url.toString()
}

const results = payload => Array.isArray(payload) ? payload : Array.isArray(payload?.results) ? payload.results : Array.isArray(payload?.features) ? payload.features : []
const pick = (...values) => values.find(value => value !== undefined && value !== null && value !== '')

async function fetchAll(path, params = {}, maxPages = 20) {
  let url = buildUrl(path, { ...params, limit: 100 })
  const rows = []
  for (let page = 0; url && page < maxPages; page += 1) {
    const response = await fetch(url, { headers: { Accept: 'application/json' } })
    if (!response.ok) throw new Error(`Public network request failed (${response.status})`)
    const payload = await response.json()
    rows.push(...results(payload))
    if (!payload?.next) break
    const next = new URL(payload.next, 'https://bustimes.org')
    url = buildUrl(path, Object.fromEntries(next.searchParams.entries()))
  }
  return rows
}

export const normaliseService = (item, index = 0) => {
  const lineName = String(pick(item.line_name, item.lineName, item.name, item.slug, '?'))
  const description = String(pick(item.description, item.route_name, item.routeName, item.name, ''))
  const parts = description.split(/\s+[–-]\s+/)
  return { id: String(pick(item.id, item.slug, `${lineName}-${index}`)), route_number: lineName, origin: String(pick(item.origin, parts[0], '')), destination: String(pick(item.destination, parts[1], '')), description, external_id: String(pick(item.id, item.slug, '')) }
}

export const normaliseVehicle = (item, index = 0) => ({
  id: String(pick(item.id, item.slug, item.name, index)),
  fleet_number: String(pick(item.fleet_number, item.fleetNumber, item.name, '—')),
  registration: String(pick(item.reg, item.registration, '—')),
  vehicle_type: String(pick(item.vehicle_type, item.type, item.model, '—')),
  depot: String(pick(item.depot?.name, item.depot, 'Unassigned')),
  external_id: String(pick(item.id, item.slug, '')),
  active: !item.withdrawn,
})

export const normaliseLive = (item, index = 0) => {
  const geometry = item.geometry?.coordinates || item.coordinates || []
  const vehicle = item.vehicle || item.properties?.vehicle || {}
  const service = item.service || item.properties?.service || {}
  const trip = item.trip || item.properties?.trip || {}
  return {
    id: String(pick(item.id, item.vehicle_id, vehicle.id, index)),
    vehicle: String(pick(vehicle.name, vehicle.fleet_number, item.vehicle_name, 'Unknown')),
    registration: String(pick(vehicle.reg, vehicle.registration, item.registration, '—')),
    route: String(pick(service.line_name, service.name, item.line_name, '—')),
    destination: String(pick(item.destination, trip.destination, service.description, '—')),
    latitude: Number(pick(item.latitude, item.lat, geometry[1], NaN)),
    longitude: Number(pick(item.longitude, item.lon, item.lng, geometry[0], NaN)),
    heading: Number(pick(item.heading, item.bearing, NaN)),
    timestamp: String(pick(item.datetime, item.timestamp, item.recorded_at, '')),
    source: 'Bustimes public feed',
  }
}

export const normaliseTrip = (item, index = 0) => {
  const service = item.service || {}
  return {
    id: String(pick(item.id, item.trip_id, index)),
    duty_code: String(pick(item.block, item.block_id, item.block_ref, 'Public block')),
    route: String(pick(service.line_name, item.line_name, item.route, '—')),
    origin: String(pick(item.origin, item.start_name, service.description, '—')),
    destination: String(pick(item.destination, item.destination_name, '—')),
    start_time: String(pick(item.departure, item.start_time, item.departure_time, '—')),
    end_time: String(pick(item.arrival, item.end_time, item.arrival_time, '—')),
    source: 'public',
  }
}

export async function fetchPublicRoutes() {
  return (await fetchAll('api/services/', { operator: OPERATOR_CODE })).map(normaliseService)
}
export async function fetchPublicVehicles() {
  return (await fetchAll('api/vehicles/', { operator: OPERATOR_CODE, withdrawn: false })).map(normaliseVehicle)
}
export async function fetchPublicTrips(date) {
  return (await fetchAll('api/trips/', { operator: OPERATOR_CODE, date }, 30)).map(normaliseTrip)
}
export async function fetchPublicLive() {
  const response = await fetch(buildUrl('vehicles.json', { operator: OPERATOR_CODE }), { headers: { Accept: 'application/json' } })
  if (!response.ok) throw new Error(`Public live feed failed (${response.status})`)
  const payload = await response.json()
  const rows = results(payload).length ? results(payload) : Object.values(payload || {}).filter(value => value && typeof value === 'object')
  return rows.map(normaliseLive).filter(row => Number.isFinite(row.latitude) && Number.isFinite(row.longitude))
}
