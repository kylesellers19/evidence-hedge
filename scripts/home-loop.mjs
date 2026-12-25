// Writes the homepage's looping GIF and its still.
//
//   node scripts/home-loop.mjs            → src/assets/home-loop.gif, home-loop.png
//   node scripts/home-loop.mjs --sheet <dir>   also writes one PNG per half second, to look at
//
// The scene is scripts/home-loop/scene.html: every frame is a function of
// time, so Chromium draws each one and ffmpeg (on the PATH) packs them. The
// still is what a visitor who asks for reduced motion sees in place of the GIF.

import { chromium } from 'playwright'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const scene = pathToFileURL(join(root, 'scripts/home-loop/scene.html')).href + '#capture'
const outDir = join(root, 'src/assets')
const FPS = 20 // a GIF counts in hundredths of a second: 5 per frame
const STILL_AT = 4.8 // the argument with its evidence read
const COLORS = 96

const sheetAt = process.argv.indexOf('--sheet')
const sheetDir = sheetAt > -1 ? process.argv[sheetAt + 1] : null

const png = (dataUrl) => Buffer.from(dataUrl.split(',')[1], 'base64')

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 480, height: 340 } })
await page.goto(scene)
await page.evaluate(() => window.loop.ready)
const T = await page.evaluate(() => window.loop.T)
const frames = Math.round(T * FPS)

const work = mkdtempSync(join(tmpdir(), 'home-loop-'))
for (let i = 0; i < frames; i++) {
  const url = await page.evaluate((t) => window.loop.png(t), i / FPS)
  writeFileSync(join(work, `f${String(i).padStart(4, '0')}.png`), png(url))
}

mkdirSync(outDir, { recursive: true })
writeFileSync(join(outDir, 'home-loop.png'), png(await page.evaluate((t) => window.loop.png(t), STILL_AT)))

if (sheetDir) {
  mkdirSync(sheetDir, { recursive: true })
  for (let t = 0; t < T; t += 0.5) {
    writeFileSync(join(sheetDir, `t${t.toFixed(1)}.png`), png(await page.evaluate((x) => window.loop.png(x), t)))
  }
}
await browser.close()

const gif = join(outDir, 'home-loop.gif')
const filter = `split[a][b];[a]palettegen=max_colors=${COLORS}:stats_mode=full[p];[b][p]paletteuse=dither=none:diff_mode=rectangle`
const run = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', join(work, 'f%04d.png'), '-vf', filter, '-loop', '0', gif], { stdio: 'inherit' })
rmSync(work, { recursive: true, force: true })
if (run.status !== 0) {
  console.error('ffmpeg failed; is it installed?')
  process.exit(1)
}
console.log(`${frames} frames, ${T} s at ${FPS} a second → ${gif} (${Math.round(statSync(gif).size / 1024)} KB)`)
