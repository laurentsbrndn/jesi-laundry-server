export type DbStatus = 'up' | 'down' | 'skipped'

export interface HealthDto {
  status: 'ok' | 'degraded'
  db: DbStatus
}
