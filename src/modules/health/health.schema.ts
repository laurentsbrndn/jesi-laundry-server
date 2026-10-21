export type DbStatus = 'up' | 'down'

export interface HealthDto {
  status: 'ok' | 'degraded'
  db: DbStatus
}
