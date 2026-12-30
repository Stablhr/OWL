import Button from '../ui/Button.jsx'

const isApple = () => /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
const isInstalled = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches
export const shouldSuggestInstall = () => isApple() && !isInstalled()

export default function InstallStep({ onSkip }) {
  return (
    <div className="space-y-4">
      <h1 className="font-display text-3xl font-medium">Add OWL to your Home Screen first</h1>
      <p>
        Your records stay on this phone. Safari can clear them if you don't open OWL for about a week, and an installed
        app keeps its own separate records. So it is best to install before you enter anything.
      </p>
      <ol className="list-decimal space-y-2 pl-6 font-semibold">
        <li>Tap the Share button in your browser.</li>
        <li>Choose Add to Home Screen.</li>
        <li>Open OWL from your Home Screen.</li>
      </ol>
      <Button look="secondary" className="w-full" onClick={onSkip}>Continue without installing</Button>
    </div>
  )
}
