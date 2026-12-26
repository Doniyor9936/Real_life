/** Fayl saqlash shartnomasi: lokal disk yoki S3. Boshqa xotira qo'shish uchun shu klassdan meros oling */
export abstract class StorageService {
  /** Saqlangan faylning ochiq manzilini qaytaradi */
  abstract save(key: string, body: Buffer, contentType: string): Promise<string>;
}
