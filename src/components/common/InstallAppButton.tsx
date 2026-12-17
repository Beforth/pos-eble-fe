import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Download, Globe, Monitor, X } from 'lucide-react'
import { useInstallApp } from '../../hooks/useInstallApp'
import { canDownloadDesktopApp, downloadDesktopApp } from '../../utils/desktopApp'
import { showToast } from '../../utils/toast'
import { IconButton } from './IconButton'

/**
 * "Download app". On a Windows PC it offers a choice in a popup: the desktop app (.exe) or the POS as a
 * web app (PWA). Elsewhere it installs the PWA straight away; hidden when that is unsupported or already done.
 */
export function InstallAppButton({ variant = 'menu' }: { variant?: 'icon' | 'menu' }) {
  const { canInstall, ios, install } = useInstallApp()
  const [chooseOpen, setChooseOpen] = useState(false)
  const windowsPc = canDownloadDesktopApp()
  if (!windowsPc && !canInstall) return null
  // On Windows the popup always offers both; the PWA option explains the manual way when the browser has no prompt.
  const both = windowsPc

  // No native prompt (iPhone, or the browser has not offered one): explain the manual way.
  const installPwa = async () => {
    if (await install()) return
    showToast(
      'Install app',
      ios
        ? 'Tap the Share button, then "Add to Home Screen".'
        : 'Open the browser menu (⋮) and choose "Install app" or "Add to Home screen". It may already be installed.',
      'neutral',
    )
  }
  const onClick = () => {
    if (both) setChooseOpen(true)
    else void installPwa()
  }

  const label = both ? 'Download app / PWA' : 'Download app'
  const choose = chooseOpen ? (
    <ChooseDialog
      onClose={() => setChooseOpen(false)}
      onExe={() => {
        setChooseOpen(false)
        void downloadDesktopApp()
      }}
      onPwa={() => {
        setChooseOpen(false)
        void installPwa()
      }}
    />
  ) : null

  if (variant === 'icon') {
    return (
      <>
        <IconButton label={label} onClick={onClick}>
          <Download size={18} />
        </IconButton>
        {choose}
      </>
    )
  }
  return (
    <>
      <button
        type="button"
        onClick={onClick}
        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-ink hover:bg-page"
      >
        <Download size={18} className="text-muted" />
        {label}
      </button>
      {choose}
    </>
  )
}

function ChooseDialog({ onClose, onExe, onPwa }: { onClose: () => void; onExe: () => void; onPwa: () => void }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const option = 'flex w-full items-start gap-3 rounded-xl border border-line bg-card p-3 text-left hover:border-primary hover:bg-primary/5'
  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
      <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 bg-black/45" />
      <div role="dialog" aria-modal="true" aria-label="Download app" className="relative w-full max-w-sm rounded-2xl border border-line bg-card p-5 shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-ink">Download app</h2>
          <button type="button" aria-label="Close" onClick={onClose} className="rounded-lg p-1 text-muted hover:bg-page">
            <X size={18} />
          </button>
        </div>
        <p className="mt-1 text-xs text-muted">Pick how you want to use Rajubhai Billing on this computer.</p>
        <div className="mt-4 space-y-2.5">
          <button type="button" autoFocus onClick={onExe} className={option}>
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Monitor size={18} />
            </span>
            <span>
              <span className="block text-sm font-bold text-ink">Windows app (.exe)</span>
              <span className="mt-0.5 block text-xs text-muted">Downloads the installer. Prints silently, works offline, updates itself.</span>
            </span>
          </button>
          <button type="button" onClick={onPwa} className={option}>
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Globe size={18} />
            </span>
            <span>
              <span className="block text-sm font-bold text-ink">Web app (PWA)</span>
              <span className="mt-0.5 block text-xs text-muted">Adds the POS to this browser as an app. Small, no installer.</span>
            </span>
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
