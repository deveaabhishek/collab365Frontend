import { readdirSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const excluded = new Set(['node_modules', 'dist', '.git', 'test-results', 'playwright-report'])
const output = 'docs/PROJECT_TREE.txt'
writeFileSync(output, '')
const lines = ['influencer-moves-365-frontend/']
function walk(directory, depth) {
  const entries = readdirSync(directory).filter((name) => !excluded.has(name) && !name.endsWith('.tsbuildinfo')).sort()
  for (const name of entries) {
    const full = join(directory, name)
    const isDirectory = statSync(full).isDirectory()
    lines.push(`${'  '.repeat(depth)}${name}${isDirectory ? '/' : ''}`)
    if (isDirectory) walk(full, depth + 1)
  }
}
walk('.', 1)
writeFileSync(output, lines.join('\n') + '\n')
