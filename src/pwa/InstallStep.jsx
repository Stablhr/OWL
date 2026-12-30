import Button from '../ui/Button.jsx'
import { isApple, isInstalled } from './device.js'

export const shouldSuggestInstall = () => isApple() && !isInstalled()

export default function InstallStep({ heading, onSkip }) {
  return (
    <div className="flex flex-1 flex-col gap-4">
      <h1 ref={heading} tabIndex={-1} className="font-display text-3xl font-medium outline-none">Add Owllet to your Home Screen first</h1>
      <p>
        Your records stay on this phone. Safari can clear them if you don't open Owllet for about a week, and an installed
        app keeps its own separate records. So it is best to install before you enter anything.
      </p>
      <ol className="list-decimal space-y-2 pl-6 font-semibold">
        <li>Tap the Share button in your browser.</li>
        <li>Choose Add to Home Screen.</li>
        <li>Open Owllet from your Home Screen.</li>
      </ol>
      <Button look="secondary" className="mt-auto w-full" onClick={onSkip}>Continue without installing</Button>
    </div>
  )
}
