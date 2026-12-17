import { spawn, spawnSync } from 'node:child_process'
import { readdirSync, existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir, homedir } from 'node:os'
import { createRequire } from 'node:module'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
process.chdir(fileURLToPath(new URL('../', import.meta.url)))
const sources = ['backend/src/main/java']
const test = process.argv.includes('--test')
if (test) sources.push('backend/src/test/java')
const files = sources.flatMap((dir) =>
  readdirSync(dir, { recursive: true })
    .filter((p) => p.endsWith('.java'))
    .map((p) => join(dir, p)),
)
const candidates = [process.env.JAVA_HOME ? join(process.env.JAVA_HOME, 'bin') + '/' : null, '']
const extensions = join(homedir(), '.vscode/extensions')
if (existsSync(extensions))
  for (const ext of readdirSync(extensions).filter((s) => s.startsWith('redhat.java-'))) {
    const root = join(extensions, ext, 'jre')
    if (existsSync(root)) for (const jre of readdirSync(root)) candidates.push(join(root, jre, 'bin') + '/')
  }
const jdk = candidates.find(
  (p) =>
    p != null &&
    Number(spawnSync(p + 'javac', ['-version'], { encoding: 'utf8' }).stdout?.match(/javac (\d+)/)?.[1]) >=
      21,
)
if (jdk == null) throw Error('Install JDK 21 or newer and set JAVA_HOME.')
const dir = mkdtempSync(join(tmpdir(), 'underground-'))
process.on('exit', () => rmSync(dir, { force: true, recursive: true }))
function run(exe, args) {
  if (spawnSync(jdk + exe, args, { stdio: 'inherit' }).status !== 0) process.exit(1)
}
run('javac', ['--release', '21', '-d', dir, ...files])
if (test) {
  for (const name of [
    'explore.ExplorationChecks',
    'explore.RuinsChecks',
    'explore.ScavengeChecks',
    'survival.SurvivalChecks',
    'server.CoreIntegrationChecks',
    'survival.SchedulingChecks',
    'survival.CampaignChecks',
    'server.HttpChecks',
  ])
    run('java', ['-ea', '-cp', dir, 'underground.' + name])
} else {
  const apiOnly = process.argv.includes('--api')
  const frontend = createRequire(new URL('../frontend/package.json', import.meta.url))
  const vite = apiOnly ? null : join(dirname(frontend.resolve('vite/package.json')), 'bin/vite.js')
  const server = spawn(jdk + 'java', ['-cp', dir, 'underground.server.GameServer'], { stdio: 'inherit' })
  const children = [server]
  if (vite)
    children.push(
      spawn(
        process.execPath,
        [vite, ...(process.argv.includes('--preview') ? ['preview'] : [])],
        { cwd: 'frontend', stdio: 'inherit' },
      ),
    )
  function end(code) {
    for (const child of children) child.kill()
    process.exit(code ?? 0)
  }
  for (const child of children) child.on('exit', end)
  process.on('SIGTERM', () => end(0))
  process.on('SIGINT', () => end(0))
}
