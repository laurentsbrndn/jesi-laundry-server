import type { AuthUser } from '../../core/auth/auth-context.js'

export interface AuthUserDto {
  id: string
  email: string
  name: string
  role: 'OWNER' | 'EDITOR'
}

/** Only these four fields ever leave the auth module; never the password hash. */
export function toAuthUserDto(user: AuthUser): AuthUserDto {
  return { id: user.id, email: user.email, name: user.name, role: user.role }
}
