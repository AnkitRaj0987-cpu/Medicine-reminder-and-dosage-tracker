/**
 * e2e-verify.js — end-to-end smoke test for auth + medicine CRUD.
 * Uses only Node built-ins (http module). No test framework required.
 * Run: node tests/e2e-verify.js
 */

require('dotenv').config()
const http = require('http')

const BASE_HOST = 'localhost'
const BASE_PORT = 5000
const BASE_PATH = '/api'

let cookieJar = ''   // stores Set-Cookie from responses
let otherCookieJar = ''
let demoCookieJar = ''

function request(method, path, body, jar) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null
    const opts = {
      hostname: BASE_HOST,
      port: BASE_PORT,
      path: BASE_PATH + path,
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(jar ? { Cookie: jar } : {}),
        ...(data ? { 'Content-Length': Buffer.byteLength(data) } : {}),
      },
    }
    const req = http.request(opts, (res) => {
      let raw = ''
      res.on('data', (c) => { raw += c })
      res.on('end', () => {
        // Collect cookies
        const setCookie = res.headers['set-cookie']
        if (setCookie) {
          const newCookies = setCookie.map((c) => c.split(';')[0]).join('; ')
          if (jar === cookieJar || jar === undefined) cookieJar = newCookies
          else if (jar === otherCookieJar) otherCookieJar = newCookies
          else if (jar === demoCookieJar) demoCookieJar = newCookies
        }
        try {
          resolve({ status: res.statusCode, body: JSON.parse(raw) })
        } catch {
          resolve({ status: res.statusCode, body: raw })
        }
      })
    })
    req.on('error', reject)
    if (data) req.write(data)
    req.end()
  })
}

// ── helpers ───────────────────────────────────────────────────────────────────
let passed = 0
let failed = 0

function check(label, condition, detail = '') {
  if (condition) {
    console.log(`  ✓  ${label}`)
    passed++
  } else {
    console.log(`  ✗  ${label}${detail ? ' — ' + detail : ''}`)
    failed++
  }
}

async function run() {
  const ts    = Date.now()
  const email = `kiro-e2e-${ts}@test.local`
  const pass  = 'TestPass123!'

  // ── 1. Health ──────────────────────────────────────────────────────────────
  console.log('\n[1] Health')
  const h = await request('GET', '/health')
  check('GET /api/health returns ok', h.body.status === 'ok', JSON.stringify(h.body))

  // ── 2. Register ────────────────────────────────────────────────────────────
  console.log('\n[2] Sign Up')
  const reg = await request('POST', '/auth/register', { fullName: 'E2E Patient', email, password: pass })
  check('POST /auth/register → 201', reg.status === 201, `status=${reg.status}`)
  check('Response has user.id', !!reg.body.user?.id, JSON.stringify(reg.body))
  check('Set-Cookie issued after register', cookieJar.includes('medora_token'), `cookie=${cookieJar}`)
  const userId = reg.body.user?.id

  // ── 3. Logout ──────────────────────────────────────────────────────────────
  console.log('\n[3] Logout')
  const lo = await request('POST', '/auth/logout', null, cookieJar)
  check('POST /auth/logout → 200', lo.status === 200, `status=${lo.status}`)
  // Clear cookie
  cookieJar = ''

  // ── 4. Login ───────────────────────────────────────────────────────────────
  console.log('\n[4] Sign In')
  const login = await request('POST', '/auth/login', { email, password: pass })
  check('POST /auth/login → 200', login.status === 200, `status=${login.status}`)
  check('user.id matches registered id', login.body.user?.id === userId, `expected=${userId} got=${login.body.user?.id}`)
  check('Set-Cookie re-issued on login', cookieJar.includes('medora_token'), `cookie=${cookieJar}`)

  // ── 5. Bad password ────────────────────────────────────────────────────────
  console.log('\n[5] Wrong password')
  const bad = await request('POST', '/auth/login', { email, password: 'wrongpassword' })
  check('Wrong password → 401', bad.status === 401, `status=${bad.status}`)
  check('Error message returned', !!bad.body.error, JSON.stringify(bad.body))

  // ── 6. Protected route — GET /user ─────────────────────────────────────────
  console.log('\n[6] Protected route (/user)')
  const me = await request('GET', '/user', null, cookieJar)
  check('GET /user → 200', me.status === 200, `status=${me.status}`)
  check('Returns correct email', me.body.email === email, `email=${me.body.email}`)

  // ── 7. Unauthenticated access ──────────────────────────────────────────────
  console.log('\n[7] Unauthenticated access')
  const unauth = await request('GET', '/medicines')  // no cookie
  check('No cookie → 401', unauth.status === 401, `status=${unauth.status}`)

  // ── 8. Create medicine ─────────────────────────────────────────────────────
  console.log('\n[8] Create medicine')
  const create = await request('POST', '/medicines', {
    name: 'Paracetamol', dosageAmount: '500', dosageUnit: 'mg', dosageForm: 'tablet',
    frequency: 'twice-daily', time: '8:00 AM', instruction: 'After food',
  }, cookieJar)
  check('POST /medicines → 201', create.status === 201, `status=${create.status} body=${JSON.stringify(create.body)}`)
  check('Returned medicine has _id', !!create.body._id, JSON.stringify(create.body))
  check('userId matches logged-in user', String(create.body.userId) === String(userId), `medUserId=${create.body.userId} userId=${userId}`)
  const medId = create.body._id

  // ── 9. List medicines ──────────────────────────────────────────────────────
  console.log('\n[9] List medicines')
  const list = await request('GET', '/medicines', null, cookieJar)
  check('GET /medicines → 200', list.status === 200, `status=${list.status}`)
  const found = Array.isArray(list.body) && list.body.find((m) => m._id === medId)
  check('Created medicine appears in list', !!found, `list length=${list.body?.length}`)

  // ── 10. Update medicine ────────────────────────────────────────────────────
  console.log('\n[10] Update medicine')
  const upd = await request('PUT', `/medicines/${medId}`, { name: 'Paracetamol 500', instruction: 'With water' }, cookieJar)
  check('PUT /medicines/:id → 200', upd.status === 200, `status=${upd.status}`)
  check('Name updated', upd.body.name === 'Paracetamol 500', `name=${upd.body.name}`)
  check('Instruction updated', upd.body.instruction === 'With water', `instruction=${upd.body.instruction}`)

  // ── 11. Persistence after update ──────────────────────────────────────────
  console.log('\n[11] Persistence — update')
  const list2 = await request('GET', '/medicines', null, cookieJar)
  const found2 = Array.isArray(list2.body) && list2.body.find((m) => m._id === medId)
  check('Updated name persists after re-fetch', found2?.name === 'Paracetamol 500', `name=${found2?.name}`)

  // ── 12. Ownership ─────────────────────────────────────────────────────────
  console.log('\n[12] Ownership protection')
  const otherEmail = `other-${ts}@test.local`
  const regOther = await request('POST', '/auth/register', { fullName: 'Other User', email: otherEmail, password: 'Other1234!' })
  // Capture the other user's cookie
  const otherToken = cookieJar  // register sets cookieJar — grab it
  // Restore main user's cookie (we need to re-login as main user)
  const relogin = await request('POST', '/auth/login', { email, password: pass })
  const mainToken = cookieJar

  // Other user tries to update main user's medicine
  cookieJar = otherToken
  const ownAttempt = await request('PUT', `/medicines/${medId}`, { name: 'Hijacked' }, otherToken)
  check('Other user cannot update medicine → 404', ownAttempt.status === 404, `status=${ownAttempt.status}`)

  // Other user tries to delete
  const ownDel = await request('DELETE', `/medicines/${medId}`, null, otherToken)
  check('Other user cannot delete medicine → 404', ownDel.status === 404, `status=${ownDel.status}`)

  cookieJar = mainToken  // restore main user

  // ── 13. Delete medicine ────────────────────────────────────────────────────
  console.log('\n[13] Delete medicine')
  const del = await request('DELETE', `/medicines/${medId}`, null, cookieJar)
  check('DELETE /medicines/:id → 200', del.status === 200, `status=${del.status}`)
  check('success=true returned', del.body.success === true, JSON.stringify(del.body))

  // ── 14. Persistence after delete ──────────────────────────────────────────
  console.log('\n[14] Persistence — delete')
  const list3 = await request('GET', '/medicines', null, cookieJar)
  const stillThere = Array.isArray(list3.body) && list3.body.find((m) => m._id === medId)
  check('Deleted medicine gone from DB after re-fetch', !stillThere, `found=${!!stillThere}`)

  // ── 15. Demo seed ──────────────────────────────────────────────────────────
  console.log('\n[15] Demo seed (new account)')
  const demoEmail = `demo-seed-${ts}@test.local`
  await request('POST', '/auth/register', { fullName: 'Demo Patient', email: demoEmail, password: 'Demo12345!' })
  const demoToken = cookieJar

  const seed1 = await request('POST', '/medicines/seed-demo', null, demoToken)
  check('POST /medicines/seed-demo → 201 on empty account', seed1.status === 201, `status=${seed1.status}`)
  check('seeded=true', seed1.body.seeded === true, JSON.stringify(seed1.body))
  check('count=5 demo medicines', seed1.body.count === 5, `count=${seed1.body.count}`)

  // 15b. idempotent — second call must not seed again
  const seed2 = await request('POST', '/medicines/seed-demo', null, demoToken)
  check('Second seed call → 200 (no-op)', seed2.status === 200, `status=${seed2.status}`)
  check('seeded=false (idempotent)', seed2.body.seeded === false, JSON.stringify(seed2.body))

  // verify demo meds in DB
  const demoList = await request('GET', '/medicines', null, demoToken)
  check('Demo medicines retrievable from DB', Array.isArray(demoList.body) && demoList.body.length === 5, `count=${demoList.body?.length}`)

  // ── Summary ────────────────────────────────────────────────────────────────
  console.log('\n' + '─'.repeat(50))
  console.log(`Results: ${passed} passed, ${failed} failed`)
  if (failed > 0) process.exit(1)
}

run().catch((err) => {
  console.error('Test runner crashed:', err)
  process.exit(1)
})
