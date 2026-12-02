import { copyFileSync, statSync } from 'node:fs'

const from = new URL('../dist/index.html', import.meta.url)
const to = new URL('../makad-control.html', import.meta.url)
copyFileSync(from, to)
const kb = Math.round(statSync(to).size / 1024)
console.log(`wrote makad-control.html (${kb} KB)`)
