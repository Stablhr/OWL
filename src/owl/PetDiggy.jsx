import { TRICKS } from './acts.js'
import { react } from './diggy.js'
import Owl from './Owl.jsx'

let trick = 0

// Diggy as a button: he does a different trick each time.
export default function PetDiggy({ className = '', ...props }) {
  return (
    <button type="button" aria-label="Say hi to Diggy" onClick={() => react(TRICKS[trick++ % TRICKS.length])} className={`z-1 rounded-2xl ${className}`}>
      <Owl {...props} />
    </button>
  )
}
