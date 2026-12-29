// `npm run dev`: starts the backend and the frontend together, and stops both on Ctrl+C.
import net from 'node:net'
import concurrently from 'concurrently'

function isFree(port, host) {
  return new Promise((resolve) => {
    const server = net.createServer()
    server.once('error', (error) => resolve(error.code !== 'EADDRINUSE'))
    server.listen({ port, host, exclusive: true }, () => server.close(() => resolve(true)))
  })
}

// Another program may already use the usual port. The spares start 10 higher, because
// the tests use 8001 and 5174 and must be able to run while the app is open.
async function freePort(usual) {
  const spares = Array.from({ length: 50 }, (_, i) => usual + 10 + i)
  for (const port of [usual, ...spares]) {
    if ((await isFree(port, '127.0.0.1')) && (await isFree(port, '::1'))) return port
  }
  throw new Error(`Port ${usual} is in use, and so are ${spares[0]} to ${spares.at(-1)}`)
}

async function answers(url) {
  try {
    return (await fetch(url, { signal: AbortSignal.timeout(2000) })).ok
  } catch {
    return false
  }
}

const apiPort = await freePort(8000)
const webPort = await freePort(5173)
const env = { ACCOUNTABLE_API_PORT: String(apiPort), ACCOUNTABLE_WEB_PORT: String(webPort) }

const { result } = concurrently(
  [
    {
      name: 'backend',
      command: `uv run uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port ${apiPort} --reload --reload-dir backend/app --no-access-log`,
    },
    { name: 'frontend', command: 'npm run dev --workspace frontend', env },
  ],
  { killOthersOn: ['failure', 'success'], prefixColors: ['cyan', 'green'] },
)

let running = true
const stopped = result.then(
  () => true,
  () => false,
)
stopped.then(() => (running = false))

// Asking for the health check through the frontend proves that both servers are up.
const address = `http://localhost:${webPort}`
while (running && !(await answers(`http://127.0.0.1:${webPort}/api/health`))) {
  await new Promise((resolve) => setTimeout(resolve, 300))
}
if (running) {
  console.log(`\n  Accountable is running. Open ${address}\n  Press Ctrl+C to stop it.\n`)
}

await stopped
