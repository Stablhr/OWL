import { Link } from 'react-router'
import Tree from './Tree.jsx'

export const sign = 'max-w-full truncate rounded-full bg-[#fff8e4] px-2 text-[0.8125rem] font-bold text-[#173b2a]'

const treeName = ({ name, percent, balance, target }, money) =>
  `${name} tree, ${target ? `${percent} percent, ${money(balance)} of ${money(target)}` : `${money(balance)} saved`}`

// A goal's tree in the clearing. It opens that goal.
export default function TreeLink({ tree, money, className = '' }) {
  return (
    <Link to={`/goals#goal-${tree.id}`} aria-label={treeName(tree, money)} className={`flex flex-col items-center rounded-lg ${className}`}>
      <Tree {...tree} size="100%" className="-mb-1 h-auto w-[90%]" />
      <span className={sign}>{tree.name}</span>
    </Link>
  )
}
