import { formatDay } from '../ui/format.js'

const Lantern = ({ paid }) => (
  <svg viewBox="0 0 30 46" width="24" height="37" overflow="visible">
    {paid && <circle cx="15" cy="26" r="21" fill="#ffd97a" opacity=".45" />}
    <path d="M15 0 V9" stroke="#6b4438" strokeWidth="2" />
    <path d="M9 9 h12 l3 5 H6z M7 38 h16 l-2 5 H9z" fill="#6b4438" />
    <rect x="6" y="14" width="18" height="24" rx="5" fill={paid ? '#ffd05a' : '#dcd6c0'} stroke="#6b4438" strokeWidth="2" />
    {paid && <path d="M15 20 c6 7 4 13 0 13 c-4 0 -6 -6 0 -13z" fill="#e87832" />}
  </svg>
)

const SHOWN = 6

// One for each bill due this month. All of them are read out, and the first six are drawn.
export default function Lanterns({ lanterns, className = '' }) {
  if (!lanterns.length) return null
  return (
    <div className={className}>
      <div aria-hidden className="flex gap-1.5 border-t-3 border-[#6b4438] px-2">
        {lanterns.slice(0, SHOWN).map((lantern) => <Lantern key={lantern.billId + lantern.dueDate} paid={lantern.paid} />)}
      </div>
      <ul aria-label="Bills this month" className="sr-only">
        {lanterns.map(({ billId, name, dueDate, paid }) => <li key={billId + dueDate}>{name}, due {formatDay(dueDate)}, {paid ? 'paid' : 'not paid yet'}</li>)}
      </ul>
    </div>
  )
}
