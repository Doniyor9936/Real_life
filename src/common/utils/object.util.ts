/** PATCH: yuborilmagan maydonlar mavjud qiymatni o'chirib yubormasligi uchun */
export const definedOnly = <T extends object>(dto: T): Partial<T> =>
  Object.fromEntries(Object.entries(dto).filter(([, value]) => value !== undefined)) as Partial<T>;
