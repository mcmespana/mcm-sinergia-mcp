/**
 * Genera generated/manual.json: el manual de la wiki ya descargado y
 * convertido, para que las funciones no lo hagan en cada arranque en frío.
 * Corre solo antes de `next build`. Si la wiki no responde o la descarga sale
 * incompleta NO rompe el build: no escribe nada y el servidor lee en vivo.
 */

import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { SNAPSHOT_PATH, buildSnapshot } from '../lib/wiki/manual'

async function main() {
  const file = path.join(process.cwd(), SNAPSHOT_PATH)
  rmSync(file, { force: true })
  try {
    // La wiki a veces falla en algunas páginas: se reintenta hasta 4 veces, con pausas (la wiki limita el ritmo).
    let snap = await buildSnapshot()
    for (let attempt = 2; attempt <= 4 && snap.corpus.failed.length > 0; attempt++) {
      console.warn(`[manual] ${snap.corpus.failed.length} páginas sin descargar, intento ${attempt}/4, espero un poco…`)
      await new Promise((resolve) => setTimeout(resolve, 20_000 * (attempt - 1)))
      snap = await buildSnapshot()
    }
    if (snap.corpus.docs.length === 0 || snap.corpus.failed.length > 0) {
      console.warn(
        `[manual] Instantánea descartada (${snap.corpus.docs.length} páginas, ${snap.corpus.failed.length} sin descargar): se leerá en vivo.`,
      )
      return
    }
    mkdirSync(path.dirname(file), { recursive: true })
    writeFileSync(file, JSON.stringify(snap))
    console.log(`[manual] Instantánea lista: ${snap.corpus.docs.length} páginas.`)
  } catch (error) {
    console.warn('[manual] No se pudo generar la instantánea, se leerá en vivo:', error instanceof Error ? error.message : error)
  }
}

main()
