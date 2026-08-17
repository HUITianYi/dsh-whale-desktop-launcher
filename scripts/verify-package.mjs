import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const packageJson = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'))
assert.equal(packageJson.dsh?.bundle?.patch, './cordis.patch.yml')
assert.equal(packageJson.main, './lib/index.js')

for (const relativePath of [
  '../assets/DeepSeek Harness.exe',
  '../assets/whale-girl.ico',
  '../assets/whale-girl.png',
  '../cordis.patch.yml',
  '../lib/index.js',
]) {
  const bytes = await readFile(new URL(relativePath, import.meta.url))
  assert.ok(bytes.length > 0, `${relativePath} must not be empty`)
}

const executable = await readFile(new URL('../assets/DeepSeek Harness.exe', import.meta.url))
assert.equal(executable.subarray(0, 2).toString('ascii'), 'MZ')

const icon = await readFile(new URL('../assets/whale-girl.ico', import.meta.url))
assert.deepEqual([...icon.subarray(0, 4)], [0, 0, 1, 0])

for (const lifecycle of ['preinstall', 'install', 'postinstall', 'prepare']) {
  assert.equal(packageJson.scripts?.[lifecycle], undefined, `${lifecycle} must stay absent`)
}

console.log('package verification passed')
