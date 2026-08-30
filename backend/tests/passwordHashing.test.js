/**
 * passwordHashing.test.js
 * Minimum password hashing security tests using bcryptjs
 * Run: node tests/passwordHashing.test.js
 */

const assert = require('assert')
const bcryptjs = require('bcryptjs')

const tests = []
function addTest(name, fn) {
  tests.push({ name, fn })
}

// ============================================================================
// PASSWORD HASHING TESTS
// ============================================================================

addTest('hash is generated with bcryptjs', async () => {
  const password = 'Test123!'
  const hash = await bcryptjs.hash(password, 12)
  assert(hash, 'Hash should be generated')
  assert.strictEqual(hash.length, 60, 'bcryptjs hash is 60 characters')
})

addTest('hash is not equal to plaintext password', async () => {
  const password = 'SecurePassword123!'
  const hash = await bcryptjs.hash(password, 12)
  assert.notStrictEqual(hash, password, 'Hash differs from password')
})

addTest('bcryptjs hash has bcrypt signature', async () => {
  const password = 'Test123!'
  const hash = await bcryptjs.hash(password, 12)
  assert(hash.startsWith('$2'), 'bcryptjs hash starts with $2')
})

addTest('correct password verifies successfully', async () => {
  const password = 'CorrectPassword123!'
  const hash = await bcryptjs.hash(password, 12)
  const isValid = await bcryptjs.compare(password, hash)
  assert.strictEqual(isValid, true, 'Correct password verifies')
})

addTest('incorrect password fails verification', async () => {
  const password = 'CorrectPassword123!'
  const wrongPassword = 'WrongPassword456'
  const hash = await bcryptjs.hash(password, 12)
  const isValid = await bcryptjs.compare(wrongPassword, hash)
  assert.strictEqual(isValid, false, 'Wrong password fails')
})

addTest('same password produces different hashes (unique salt)', async () => {
  const password = 'Test123!'
  const hash1 = await bcryptjs.hash(password, 12)
  const hash2 = await bcryptjs.hash(password, 12)
  const hash3 = await bcryptjs.hash(password, 12)
  
  assert.notStrictEqual(hash1, hash2, 'Hash 1 differs from Hash 2')
  assert.notStrictEqual(hash2, hash3, 'Hash 2 differs from Hash 3')
  assert.notStrictEqual(hash1, hash3, 'Hash 1 differs from Hash 3')
})

addTest('all hashes of same password still verify password', async () => {
  const password = 'Test123!'
  const hash1 = await bcryptjs.hash(password, 12)
  const hash2 = await bcryptjs.hash(password, 12)
  const hash3 = await bcryptjs.hash(password, 12)
  
  assert(await bcryptjs.compare(password, hash1), 'Hash1 verifies password')
  assert(await bcryptjs.compare(password, hash2), 'Hash2 verifies password')
  assert(await bcryptjs.compare(password, hash3), 'Hash3 verifies password')
})

addTest('cost factor 12 is embedded in hash', async () => {
  const password = 'Test123!'
  const hash = await bcryptjs.hash(password, 12)
  const costString = hash.substring(4, 6)
  assert.strictEqual(costString, '12', 'Cost factor 12 in hash')
})

addTest('hash does not contain plaintext password', async () => {
  const password = 'SecurePassword123!'
  const hash = await bcryptjs.hash(password, 12)
  assert(!hash.includes(password), 'Hash does not contain password')
})

addTest('bcryptjs handles special characters', async () => {
  const password = 'P@ss!w0rd#$%^&*()'
  const hash = await bcryptjs.hash(password, 12)
  const isValid = await bcryptjs.compare(password, hash)
  assert.strictEqual(isValid, true, 'Special characters work')
})

addTest('password comparison returns boolean', async () => {
  const password = 'Test123!'
  const hash = await bcryptjs.hash(password, 12)
  const result = await bcryptjs.compare(password, hash)
  assert.strictEqual(typeof result, 'boolean', 'Returns boolean')
})

addTest('hash with reversed password/hash fails', async () => {
  const password = 'Test123!'
  const hash = await bcryptjs.hash(password, 12)
  const reverseVerify = await bcryptjs.compare(hash, password)
  assert.strictEqual(reverseVerify, false, 'Reversed parameters fail')
})

// ============================================================================
// RUN TESTS
// ============================================================================

async function runTests() {
  console.log('\n🔐 Password Hashing Tests (bcryptjs)\n')
  console.log('═'.repeat(70))
  
  let passed = 0
  let failed = 0
  const errors = []
  
  for (const { name, fn } of tests) {
    try {
      await fn()
      console.log(`  ✓ ${name}`)
      passed++
    } catch (err) {
      console.log(`  ✗ ${name}`)
      errors.push({ name, error: err.message })
      failed++
    }
  }
  
  console.log('═'.repeat(70))
  console.log(`\n📊 Results: ${passed} passed, ${failed} failed (total: ${tests.length})\n`)
  
  if (failed > 0) {
    console.log('❌ FAILURES:\n')
    for (const { name, error } of errors) {
      console.log(`  • ${name}`)
      console.log(`    Error: ${error}\n`)
    }
  }
  
  if (failed === 0) {
    console.log('✅ ALL TESTS PASSED!\n')
    process.exit(0)
  } else {
    console.log(`❌ ${failed} TEST(S) FAILED!\n`)
    process.exit(1)
  }
}

runTests()



