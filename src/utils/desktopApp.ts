import { showToast } from './toast'

// The Windows app is published as a GitHub release by the desktop project's CI.
const REPO = 'Beforth/Rajubhai-Desktop-app'
const RELEASES_PAGE = `https://github.com/${REPO}/releases/latest`

/** True on a Windows PC browser (not a phone, and not inside the desktop app itself). */
export const canDownloadDesktopApp = () =>
  typeof navigator !== 'undefined' &&
  /Windows NT/i.test(navigator.userAgent) &&
  !/Mobile/i.test(navigator.userAgent) &&
  !(window as { desktop?: unknown }).desktop

/** Starts downloading the newest installer (.exe); falls back to the releases page if it cannot be found. */
export async function downloadDesktopApp(): Promise<void> {
  try {
    const res = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, {
      headers: { Accept: 'application/vnd.github+json' },
    })
    if (!res.ok) throw new Error(String(res.status))
    const release = (await res.json()) as { tag_name?: string; assets?: { name: string; browser_download_url: string }[] }
    const exe = release.assets?.find((a) => /\.exe$/i.test(a.name))
    if (!exe) throw new Error('no installer in the release')
    // The file is served as an attachment, so this downloads without leaving the page.
    const link = document.createElement('a')
    link.href = exe.browser_download_url
    link.download = exe.name
    document.body.appendChild(link)
    link.click()
    link.remove()
    showToast('Downloading the app', `${exe.name}. Open it when it finishes to install.`, 'success')
  } catch {
    showToast('Opening the download page', 'Pick the .exe file under Assets.', 'neutral')
    window.open(RELEASES_PAGE, '_blank', 'noopener')
  }
}
