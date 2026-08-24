export function requireAdminPassword(action = 'continue') {
  const password = window.prompt(`Enter admin password to ${action}.`)
  return password === 'admin123'
}
