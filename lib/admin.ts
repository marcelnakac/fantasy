const ADMIN_EMAIL = 'marcelnakac@gmail.com'

export function isAdminEmail(email: string | null | undefined) {
  return !!email && email.trim().toLowerCase() === ADMIN_EMAIL
}
