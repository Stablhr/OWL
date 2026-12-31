import { Link } from 'react-router'
import { formatDay } from './format.js'
import { useMoney } from './owlData.js'

// One leaf for each day the money has to last. The words beside it say the same thing.
function DayBranch({ days }) {
  const gap = 300 / Math.max(days, 8)
  return (
    <svg aria-hidden viewBox="0 0 320 44" className="h-11 w-full" preserveAspectRatio="xMinYMid meet">
      <path d="M2 26 C70 16 130 32 200 22 S290 20 318 24" fill="none" stroke="#a9745f" strokeWidth="4" strokeLinecap="round" />
      {Array.from({ length: days }, (_, i) => {
        const up = i % 2 === 0
        const x = 8 + i * gap
        return (
          <path key={i} transform={`translate(${x} ${up ? 23 : 25}) rotate(${up ? -52 : 40}) scale(${days > 16 ? 0.72 : 1})`}
            d="M0 0 C5 -9 15 -9 21 0 C15 7 5 7 0 0z" fill={i === 0 ? '#e7a83e' : up ? '#b7c94a' : '#8fb04a'} />
        )
      })}
    </svg>
  )
}

const Row = ({ label, children, total }) => (
  <tr className={total ? 'border-t border-[#6f8f7c] font-bold' : ''}>
    <th scope="row" className="py-1.5 pr-3 text-left font-[inherit]">{label}</th>
    <td className="tabular py-1.5 text-right">{children}</td>
  </tr>
)

const linkLook = 'inline-flex min-h-11 items-center rounded-xl border border-[#c5d1b8] px-4 font-semibold active:bg-[#244e35]'

export default function SafeToSpend({ result, onEnterBalance }) {
  const money = useMoney()
  const panel = 'rounded-3xl lg:flex lg:flex-1 lg:flex-col lg:justify-center bg-(--safe) p-5 text-[#f7f0d9] [&_:focus-visible]:outline-[#b7c94a]'

  if (!result) {
    return (
      <section aria-label="Safe to spend" className={panel}>
        <h2 className="text-lg font-semibold">What is safe to spend?</h2>
        <p className="mt-1 mb-4 text-[#c5d1b8]">Diggy needs to know how much money you have before he can say.</p>
        <button type="button" onClick={onEnterBalance} className="min-h-12 w-full rounded-xl bg-lime px-4 font-bold text-[#173b2a]">
          Add how much you have now
        </button>
      </section>
    )
  }

  const { amount, perDay, days, end, basis, cash, setAside, bills } = result
  const period = basis === 'payday' ? 'until payday' : 'for the next 30 days'
  const short = amount < 0

  return (
    <section aria-label="Safe to spend" className={panel}>
      {short ? (
        <h2 className="font-display text-3xl font-medium wrap-anywhere">{money(-amount)} short {period}</h2>
      ) : (
        <>
          <h2 className="font-semibold">Safe to spend {period}</h2>
          <p data-testid="safe-to-spend" className="tabular font-display text-6xl leading-tight font-medium break-words">{money(amount)}</p>
        </>
      )}
      <p className="text-[#c5d1b8]">
        {perDay ? `About ${money(perDay)} a day for ${days} ${days === 1 ? 'day' : 'days'}` : `Through ${formatDay(end)}`}
      </p>
      <DayBranch days={days} />
      {short && (
        <div className="mb-3 flex flex-wrap gap-2">
          <Link to="/plan?tab=bills" className={linkLook}>Review bills</Link>
          <Link to="/goals" className={linkLook}>Move money from a goal</Link>
        </div>
      )}
      <details>
        <summary className="flex min-h-11 cursor-pointer items-center font-semibold underline underline-offset-4">How is this calculated?</summary>
        <table aria-label="How this is calculated" className="w-full wrap-anywhere">
          <tbody>
            <Row label="Money you have">{money(cash)}</Row>
            {setAside > 0 && <Row label="Set aside for goals">-{money(setAside)}</Row>}
            {bills.map((bill) => (
              <Row key={bill.billId + bill.dueDate} label={`${bill.name}, due ${formatDay(bill.dueDate)}`}>-{money(bill.amount)}</Row>
            ))}
            <Row total label={short ? 'Short by' : 'Safe to spend'}>{money(Math.abs(amount))}</Row>
          </tbody>
        </table>
        <p className="mt-2 text-sm text-[#c5d1b8]">
          Covers today through {formatDay(end)}. Pay you haven't received yet is not included.
        </p>
      </details>
    </section>
  )
}
