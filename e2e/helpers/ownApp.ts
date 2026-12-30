import { execFileSync, spawn, type ChildProcess } from 'node:child_process'
import { TODAY } from './test'

const API_PORT = '8002'
const WEB_PORT = '5175'
export const OWN_APP = `http://localhost:${WEB_PORT}`

/** A second copy of the app on its own database, for tests that stop and start it. */
export async function startOwnApp(database: string) {
  const env = {
    ...process.env,
    ACCOUNTABLE_DB: database,
    ACCOUNTABLE_TODAY: TODAY,
    ACCOUNTABLE_API_PORT: API_PORT,
    ACCOUNTABLE_WEB_PORT: WEB_PORT,
  }
  const start = (command: string) =>
    spawn(command, { env, shell: true, stdio: 'ignore', detached: process.platform !== 'win32' })
  const running = [
    start(`uv run uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port ${API_PORT}`),
    start('npm run dev --workspace frontend -- --mode e2e-own'),
  ]
  const stop = async () => void (await Promise.all(running.map(stopWithChildren)))

  for (let tries = 0; tries < 100; tries++) {
    if (await answers()) return stop
    await new Promise((resolve) => setTimeout(resolve, 200))
  }
  await stop()
  throw new Error('The second copy of the app did not start')
}

async function answers() {
  try {
    return (await fetch(`http://127.0.0.1:${WEB_PORT}/api/health`)).ok
  } catch {
    return false
  }
}

function stopWithChildren(child: ChildProcess) {
  if (child.exitCode !== null || child.pid === undefined) return
  const ended = new Promise((resolve) => child.once('exit', resolve))
  if (process.platform === 'win32') execFileSync('taskkill', ['/pid', `${child.pid}`, '/t', '/f'])
  else process.kill(-child.pid, 'SIGTERM')
  return ended
}
