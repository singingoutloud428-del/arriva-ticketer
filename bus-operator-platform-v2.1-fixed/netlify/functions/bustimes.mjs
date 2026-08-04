const ALLOWED_PATHS = new Set(['api/services/','api/vehicles/','api/trips/','api/vehiclejourneys/','vehicles.json'])
export async function handler(event) {
  try {
    const path = event.queryStringParameters?.path || ''
    if (!ALLOWED_PATHS.has(path)) return response(400, { error: 'Unsupported public endpoint.' })
    const target = new URL(`https://bustimes.org/${path}`)
    for (const [key,value] of Object.entries(event.queryStringParameters || {})) if (key !== 'path' && value != null) target.searchParams.append(key,value)
    const upstream = await fetch(target, { headers: { Accept:'application/json', 'User-Agent':'Bus-Operator-Platform/2.0 (operator development integration)' } })
    return { statusCode: upstream.status, headers: { 'Content-Type': upstream.headers.get('content-type') || 'application/json; charset=utf-8', 'Cache-Control': path === 'vehicles.json' ? 'public,max-age=15' : 'public,max-age=300', 'Access-Control-Allow-Origin':'*' }, body: await upstream.text() }
  } catch (error) { return response(500, { error:error.message }) }
}
function response(statusCode,payload){return{statusCode,headers:{'Content-Type':'application/json; charset=utf-8','Access-Control-Allow-Origin':'*'},body:JSON.stringify(payload)}}
