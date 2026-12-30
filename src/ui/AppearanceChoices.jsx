import Fireflies from '../forest/Fireflies.jsx'
import { OwlPicture } from '../owl/Owl.jsx'
import JungleScene from './JungleScene.jsx'

const OPTIONS = [
  { id: 'time', label: 'Time of day', skies: ['morning', 'evening'] },
  { id: 'light', label: 'Light', skies: ['afternoon'] },
  { id: 'dark', label: 'Dark', skies: ['evening'] },
  { id: 'system', label: 'Same as device', skies: ['afternoon', 'evening'] },
]

export default function AppearanceChoices({ value, onChange }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold">How should Owllet look?</legend>
      <div className="grid grid-cols-2 gap-3">
        {OPTIONS.map(({ id, label, skies }) => (
          <label key={id} className="relative min-w-0 cursor-pointer rounded-2xl border border-line p-2 text-center font-semibold has-checked:border-action has-checked:ring-2 has-checked:ring-action has-focus-visible:outline-3 has-focus-visible:outline-offset-4 has-focus-visible:outline-(--action)">
            <input type="radio" name="theme" value={id} checked={value === id} onChange={() => onChange(id)} className="absolute inset-0 z-1 size-full cursor-pointer opacity-0" />
            <span aria-hidden className="mb-1.5 flex h-20 overflow-hidden rounded-xl">
              {skies.map((sky) => (
                <span key={sky} data-sky={sky} className="relative flex-1">
                  <JungleScene className="absolute inset-0 size-full" />
                  {sky === 'evening' && <Fireflies count={6} still />}
                  <OwlPicture data-still size={40} className="absolute bottom-1 left-1/2 -translate-x-1/2" />
                </span>
              ))}
            </span>
            {label}
          </label>
        ))}
      </div>
      {value === 'time' && (
        <p className="mt-3 text-sm text-quiet">Morning is 5 am to noon, afternoon is noon to 6 pm, and evening is 6 pm to 5 am, with fireflies.</p>
      )}
    </fieldset>
  )
}
