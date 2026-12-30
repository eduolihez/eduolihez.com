/** Doble de `cloudflare:email` para Vitest (ver vitest.config.ts). */
export class EmailMessage {
  constructor(
    readonly from: string,
    readonly to: string,
    readonly raw: unknown,
  ) {}
}
