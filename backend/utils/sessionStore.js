const revokedJtis = new Set()

function revokeToken(jti) {
  if (jti) revokedJtis.add(String(jti))
}

function isTokenRevoked(jti) {
  return Boolean(jti && revokedJtis.has(String(jti)))
}

module.exports = {
  revokeToken,
  isTokenRevoked,
}
