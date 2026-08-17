import { ensureLauncher } from './install.js'

export const name = 'dsh-whale-desktop-launcher'

/** Install the Windows desktop entry when this bundle activates. */
export async function apply() {
  const result = await ensureLauncher()
  if (!result.installed) {
    console.warn('[dsh-whale-desktop-launcher] skipped: Windows is required')
    return
  }
  console.info(`[dsh-whale-desktop-launcher] desktop launcher ready: ${result.desktopLauncher}`)
}

export { ensureLauncher } from './install.js'
