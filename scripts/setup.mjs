// Runs after `npm install`: installs the backend's packages with uv.
import { spawnSync } from 'node:child_process'

if (spawnSync('uv', ['--version']).status !== 0) {
  console.error(
    '\nAccountable needs uv, which runs its backend, and it is not installed.\n' +
      'Install it from https://docs.astral.sh/uv/getting-started/installation/\n' +
      'then open a new terminal and run "npm install" again.\n',
  )
  process.exit(1)
}

process.exit(spawnSync('uv', ['sync'], { stdio: 'inherit' }).status ?? 1)
