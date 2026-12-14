export const logger = {
  info: (message: string, detail: unknown = '') => console.log(`[cari] ${message}`, detail),
  error: (message: string, detail: unknown = '') => console.error(`[cari] ${message}`, detail)
}
