const DARK = 'var(--tree-dark, #4c7a35)'
const MID = 'var(--tree-mid, #6e963d)'
const LIGHT = 'var(--tree-light, #a3bd4a)'
const BARK = '#8a5a44'

// [trunk height, crown radius, fruits] from a small tree to a full one.
const SIZES = [null, [30, 17, 0], [40, 24, 1], [48, 30, 2], [54, 36, 3], [56, 43, 4]]
const SPOTS = [[-0.5, 0.2], [0.52, 0.1], [0.02, -0.42], [0.08, 0.42]]

const Fruit = ({ x, y, golden }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M0 -6 q1 -5 5 -6" stroke={BARK} strokeWidth="2" fill="none" strokeLinecap="round" />
    <circle r="7.5" fill={golden ? '#ffc94d' : '#e87832'} stroke={golden ? '#b5652a' : '#9c4418'} strokeWidth="1.5" />
    <circle cx="-2.5" cy="-2.5" r="2.2" fill="#fff" opacity=".75" />
  </g>
)
const Blossom = ({ x, y }) => (
  <g transform={`translate(${x} ${y})`} fill="#fff4da">
    {[0, 72, 144, 216, 288].map((r) => <circle key={r} r="3.6" cy="-4.4" transform={`rotate(${r})`} />)}
    <circle r="2.8" fill="#e7a83e" />
  </g>
)

// A goal's tree. `stage` goes from 0, a sprout, to 5, a full tree.
export default function Tree({ stage, golden = false, flowers = false, size = 84, className = '' }) {
  const [trunk, r, count] = SIZES[stage] ?? []
  const y = 136 - trunk - r * 0.4
  const Growth = flowers ? Blossom : Fruit
  return (
    <svg aria-hidden data-stage={stage} viewBox="0 0 120 140" width={size} height={typeof size === 'number' ? (size * 140) / 120 : undefined} overflow="visible" className={className}>
      <ellipse cx="60" cy="136" rx={stage ? 10 + r * 0.5 : 16} ry="5" fill="#173b2a" opacity=".22" />
      {stage === 0 ? (
        <g transform="translate(60 137) scale(1.35) translate(-60 -137)"><g className="sway">
          <path d="M44 137 q16 -13 32 0z" fill={BARK} />
          <path d="M60 131 C59 122 60 116 60 108" stroke="#b7c94a" strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M60 114 C44 114 37 104 37 95 C51 94 60 102 60 114z" fill="#b7c94a" stroke="#4c7a35" strokeWidth="1.5" />
          <path d="M60 110 C60 97 70 89 84 90 C84 102 75 110 60 110z" fill="#d3e07a" stroke="#4c7a35" strokeWidth="1.5" />
        </g></g>
      ) : (
        <>
          <path d={`M${60 - r * 0.24} 137 Q${60 - r * 0.1} ${136 - trunk * 0.5} ${60 - r * 0.12} ${y} H${60 + r * 0.12} Q${60 + r * 0.1} ${136 - trunk * 0.5} ${60 + r * 0.24} 137z`} fill={BARK} />
          <g className="sway">
            <g fill={DARK}>
              <circle cx={60 - r * 0.6} cy={y + r * 0.2} r={r * 0.6} />
              <circle cx={60 + r * 0.6} cy={y + r * 0.2} r={r * 0.6} />
              <circle cx="60" cy={y + r * 0.32} r={r * 0.66} />
            </g>
            <g fill={MID}>
              <circle cx={60 - r * 0.52} cy={y + r * 0.04} r={r * 0.56} />
              <circle cx={60 + r * 0.54} cy={y + r * 0.02} r={r * 0.56} />
              <circle cx="60" cy={y - r * 0.32} r={r * 0.7} />
              <circle cx="60" cy={y + r * 0.12} r={r * 0.6} />
            </g>
            <g fill={LIGHT} opacity=".75">
              <circle cx={60 - r * 0.2} cy={y - r * 0.6} r={r * 0.3} />
              <circle cx={60 - r * 0.66} cy={y - r * 0.12} r={r * 0.2} />
              <circle cx={60 + r * 0.56} cy={y - r * 0.24} r={r * 0.17} />
            </g>
            {SPOTS.slice(0, count).map(([sx, sy]) => (
              <Growth key={sx} x={60 + sx * r} y={y + sy * r} golden={golden} />
            ))}
          </g>
        </>
      )}
    </svg>
  )
}
