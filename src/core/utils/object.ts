/** A copy of the object without the keys whose value is undefined (so only sent fields are written). */
export function definedFields<T extends Record<string, unknown>>(value: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(value).filter((entry) => entry[1] !== undefined),
  ) as Partial<T>
}
