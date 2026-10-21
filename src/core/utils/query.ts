import { z } from 'zod'

/** Query strings only carry text, so a flag is "true" or "false". */
export const booleanFlag = z.enum(['true', 'false']).transform((value) => value === 'true')
