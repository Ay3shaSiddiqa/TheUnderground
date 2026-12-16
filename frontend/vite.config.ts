import { rmSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
const proxy = { '/api': 'http://127.0.0.1:8787' }
export default defineConfig({
  plugins: [
    react(),
    {
      name: 'exclude-bunker-sources',
      apply: 'build',
      writeBundle({ dir }) {
        if (!dir || resolve(dir) !== resolve('dist')) return
        for (const file of ['bunker-original.png', 'bunker-background-exact.svg', 'bunker-background.svg'])
          rmSync(resolve(dir, 'assets/environments/bunker', file), { force: true })
      },
    },
  ],
  server: { host: '127.0.0.1', port: 5173, strictPort: true, proxy },
  preview: { proxy },
  build: { target: 'es2022' },
})
