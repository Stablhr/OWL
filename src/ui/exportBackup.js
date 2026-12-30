import { createBackup, markExported } from '../data/backup.js'
import { isApple } from '../pwa/device.js'
import { showToast } from './Toast.jsx'

export async function exportBackup() {
  try {
    const { filename, text } = await createBackup()
    const file = new File([text], filename, { type: 'application/json' })
    if (isApple() && navigator.canShare?.({ files: [file] })) {
      // Installed iPhone apps save files through the share sheet.
      await navigator.share({ files: [file] })
    } else {
      const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: filename })
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 60_000)
    }
    await markExported()
    showToast({ text: `Exported ${filename}. Keep it somewhere other than this device.` })
  } catch (e) {
    if (e.name === 'AbortError') return // the user closed the share sheet
    console.error(e)
    showToast({ text: "OWL couldn't create the backup file. Your records are unchanged, so you can try again." })
  }
}
