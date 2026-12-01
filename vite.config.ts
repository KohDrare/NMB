import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

/* Numéro de version unique à chaque build : l'app le compare avec /version.json pour se mettre à jour toute seule. */
const BUILD_ID = Date.now().toString(36)
const versionFile = (): Plugin => ({
  name: 'nmb-version',
  generateBundle() { this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ v: BUILD_ID }) }) },
})

export default defineConfig(({ mode }) => ({
  plugins: mode === 'single' ? [react(), viteSingleFile()] : [react(), versionFile()],
  base: './',
  define: { __BUILD_ID__: JSON.stringify(BUILD_ID) },
  build: mode === 'single' ? { outDir: 'dist-single' } : {},
}))
