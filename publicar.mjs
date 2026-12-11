// Genera distribution.json con Nebula y cambia los enlaces de los mods ajenos a Modrinth.
//
// Uso (con Node 22):   node publicar.mjs
// Después:             git add -A && git commit -m "..." && git push
//
// - Nebula debe estar en ../Nebula con su .env apuntando a esta carpeta (ROOT) y a GitHub Pages
//   (BASE_URL). Para usar otra ruta: variable de entorno NEBULA_DIR.
// - Cada jar de fabricmods/ que no sea del Chamosafío se busca en Modrinth por su huella SHA-1.
//   Si un jar no está en Modrinth, el script se detiene: hay que publicarlo aquí (quitarlo del
//   .gitignore) o reemplazarlo por la versión de Modrinth.
// - Helios valida cada archivo con su MD5, así que el enlace de Modrinth sirve siempre que sea el
//   mismo jar (la huella lo garantiza).

import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = dirname(fileURLToPath(import.meta.url))
const NEBULA_DIR = resolve(process.env.NEBULA_DIR ?? join(ROOT, '..', 'Nebula'))
const DISTRO = join(ROOT, 'distribution.json')
const BASE_URL = 'https://nokimislayer.github.io/kimi-launcher-dist/'
/** Mods propios: se publican en GitHub Pages, no en Modrinth. */
const PROPIOS = [/^chamosafio-/i]

function generarConNebula() {
    if (!existsSync(join(NEBULA_DIR, 'dist', 'index.js'))) {
        throw new Error(`No encontré Nebula compilado en ${NEBULA_DIR} (falta dist/index.js).`)
    }
    console.log('1) Generando distribution.json con Nebula...')
    execFileSync(process.execPath, ['dist/index.js', 'generate', 'distro'], { cwd: NEBULA_DIR, stdio: 'ignore' })
}

function sha1(path) {
    return createHash('sha1').update(readFileSync(path)).digest('hex')
}

async function urlEnModrinth(hash) {
    const res = await fetch(`https://api.modrinth.com/v2/version_file/${hash}?algorithm=sha1`, {
        headers: { 'User-Agent': 'catalog-publisher/1.0' }
    })
    if (res.status === 404) return null
    if (!res.ok) throw new Error(`Modrinth respondió ${res.status}`)
    const version = await res.json()
    return version.files.find(f => f.hashes?.sha1 === hash)?.url ?? null
}

function* modulos(lista) {
    for (const m of lista ?? []) {
        yield m
        yield* modulos(m.subModules)
    }
}

async function main() {
    generarConNebula()

    console.log('2) Cambiando los mods ajenos a Modrinth...')
    const distro = JSON.parse(readFileSync(DISTRO, 'utf8'))
    let cambiados = 0
    for (const server of distro.servers) {
        for (const m of modulos(server.modules)) {
            const url = m.artifact?.url
            if (m.type !== 'FabricMod' || !url?.startsWith(BASE_URL)) continue
            const relativa = decodeURIComponent(url.slice(BASE_URL.length))
            const nombre = relativa.split('/').pop()
            if (PROPIOS.some(r => r.test(nombre))) {
                console.log(`   ${nombre}: propio, se queda en GitHub Pages`)
                continue
            }
            const nuevo = await urlEnModrinth(sha1(join(ROOT, relativa)))
            if (!nuevo) {
                throw new Error(`${nombre} no está en Modrinth. Publícalo aquí o usa la versión de Modrinth.`)
            }
            m.artifact.url = nuevo
            cambiados++
            console.log(`   ${nombre}: Modrinth`)
        }
    }
    writeFileSync(DISTRO, JSON.stringify(distro, null, 2) + '\n')
    console.log(`Listo: ${cambiados} mods apuntan a Modrinth. Revisa con "git status" y sube con git push.`)
}

main().catch(err => {
    console.error(`ERROR: ${err.message}`)
    process.exit(1)
})
