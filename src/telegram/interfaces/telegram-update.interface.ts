export interface TelegramUpdate {
  message?: { text?: string; chat?: { id: number; type: string } };
}
