export const normalizePhone = (value: string) => value.replace(/[\s()-]/g, '');
/** ILIKE uchun: %, _ va \ oddiy belgi sifatida qidiriladi */
export const likePattern = (value: string) => `%${value.replace(/[\\%_]/g, '\\$&')}%`;
