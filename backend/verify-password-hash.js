// verify-password-hash.js
// Verify that password_hash is stored as bcryptjs hash, not plaintext

const bcryptjs = require('bcryptjs')
const mongoose = require('mongoose')
const User = require('./models/User')

require('dotenv').config()

async function verify() {
  try {
    await mongoose.connect(process.env.MONGO_URI)
    console.log('\n🔐 Verifying Password Hash Storage\n')
    console.log('─'.repeat(70))
    
    const user = await User.findOne({ email: 'ankit@example.com' })
    if (!user) {
      console.log('❌ User not found')
      process.exit(1)
    }
    
    console.log(`User: ${user.email}`)
    console.log(`Password hash: ${user.password_hash.substring(0, 30)}...`)
    console.log(`Hash length: ${user.password_hash.length} (bcryptjs = 60)`)
    console.log(`Hash starts with $2 (bcrypt sig): ${user.password_hash.startsWith('$2')}`)
    
    console.log('\n─'.repeat(70))
    console.log('Verification Tests:\n')
    
    // Test 1: Correct password
    const correctPassword = 'demo@123secure'
    const isValid = await bcryptjs.compare(correctPassword, user.password_hash)
    console.log(`✓ Correct password "${correctPassword}" verifies: ${isValid}`)
    
    // Test 2: Wrong password
    const wrongPassword = 'wrong'
    const isInvalid = await bcryptjs.compare(wrongPassword, user.password_hash)
    console.log(`✓ Wrong password "${wrongPassword}" fails: ${!isInvalid}`)
    
    // Test 3: Hash is not plaintext
    const isPlaintext = user.password_hash === correctPassword
    console.log(`✓ Hash is NOT plaintext: ${!isPlaintext}`)
    
    // Test 4: Hash does not contain plaintext
    const containsPassword = user.password_hash.includes(correctPassword)
    console.log(`✓ Hash does NOT contain plaintext: ${!containsPassword}`)
    
    console.log('\n' + '─'.repeat(70))
    
    if (isValid && !isInvalid && !isPlaintext && !containsPassword) {
      console.log('\n✅ ALL VERIFICATION CHECKS PASSED!\n')
      console.log('Password is securely stored as bcryptjs hash (cost: 12)\n')
      process.exit(0)
    } else {
      console.log('\n❌ VERIFICATION FAILED!\n')
      process.exit(1)
    }
  } catch (err) {
    console.error('Error:', err.message)
    process.exit(1)
  }
}

verify()
