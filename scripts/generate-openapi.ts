import { readFile, writeFile } from 'node:fs/promises'
import { renderDocument } from '../src/openapi/document.js'

const OUTPUT = new URL('../docs/openapi.json', import.meta.url)
const check = process.argv.includes('--check')

const expected = renderDocument()

if (check) {
  const current = await readFile(OUTPUT, 'utf8').catch(() => '')
  if (current !== expected) {
    process.stderr.write('docs/openapi.json is out of date. Run: npm run docs:openapi\n')
    process.exit(1)
  }
  process.stdout.write('docs/openapi.json is up to date.\n')
} else {
  await writeFile(OUTPUT, expected)
  process.stdout.write('Wrote docs/openapi.json\n')
}
