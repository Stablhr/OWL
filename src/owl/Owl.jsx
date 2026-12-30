import { useOwl } from '../ui/owlData.js'
import { ACTS } from './acts.js'
import { useActor } from './useActor.js'

const C = {
  red: '#c22f4d', deep: '#96233f', plum: '#5a2440', gold: '#f0a544', pale: '#f8d9a0', cream: '#fff4da',
  dark: '#2a1626', amber: '#e98f2c',
}

const Eyes = ({ face }) => {
  const line = { fill: 'none', stroke: C.dark, strokeWidth: 6, strokeLinecap: 'round' }
  if (face === 'happy') return [70, 130].map((x) => <path key={x} d={`M${x - 17} 88 q17 -20 34 0`} {...line} />)
  if (face === 'asleep') return [70, 130].map((x) => <path key={x} d={`M${x - 17} 82 q17 16 34 0`} {...line} />)
  const wide = face === 'surprised'
  return (
    <>
      {[70, 130].map((x) => <circle key={x} cx={x} cy="84" r={wide ? 24 : 21} fill={C.amber} />)}
      {/* These follow what the person does. */}
      <g data-pupils className="diggy-pupils">
        {[70, 130].map((x) => (
          <g key={x}>
            <circle cx={x} cy="84" r={wide ? 13 : 16} fill={C.dark} />
            <circle cx={x - 5} cy="78" r="5" fill="#fff" />
            <circle cx={x + 6} cy="90" r="2.2" fill="#fff" opacity=".8" />
          </g>
        ))}
      </g>
    </>
  )
}

const BROWS = {
  thinking: ['M50 54 q14 -9 28 -3', 'M122 44 q14 -7 28 3'],
  surprised: ['M52 42 q12 -9 26 -5', 'M122 37 q14 -4 26 5'],
  concerned: ['M52 60 q12 -3 25 -13', 'M123 47 q13 10 25 13'],
}

// Each wing is drawn on the left; the right one is its mirror image.
const Wing = ({ name, raised }) => (
  <g data-part={name} className="diggy-wing" style={{ transform: raised ? 'rotate(34deg)' : 'rotate(0deg)' }}>
    <path d="M52 116 C22 124 14 160 24 194 C30 202 40 198 44 192 C60 176 66 142 52 116z" fill={C.plum} />
    <path d="M52 116 C26 124 18 152 24 176 C31 184 39 180 43 176 C50 178 58 166 60 150 C62 136 58 124 52 116z" fill={C.deep} />
    <path d="M52 116 C31 122 23 142 27 158 C33 165 40 162 43 158 C50 160 57 150 57 138 C58 128 56 121 52 116z" fill={C.red} />
  </g>
)

const Tuft = () => (
  <>
    <path d="M62 38 C42 22 22 22 6 30 C18 34 22 38 26 46 C36 54 50 54 62 50z" fill={C.deep} />
    <path d="M66 34 C48 20 32 18 16 24 C28 28 34 34 38 42 C48 48 58 48 66 46z" fill={C.red} />
  </>
)

const mirror = 'matrix(-1 0 0 1 200 0)'

// Diggy. `mood` is his face between reactions; `greets` makes him wave when he appears.
export default function Owl({ mood = 'resting', greets = true, ...props }) {
  const still = !useOwl().settings.diggyMoves
  const { svg, act } = useActor({ still, greets })
  return <OwlPicture {...props} ref={svg} face={ACTS[act]?.face ?? mood} data-act={act ?? 'idle'} data-still={still || undefined} />
}

// Only the drawing, for pictures of him that do not react.
export function OwlPicture({ face = 'resting', size = 120, className = '', ...props }) {
  const raised = face === 'happy'

  return (
    <svg {...props} aria-hidden overflow="visible" viewBox="0 0 200 224" width={size} height={size * 1.12}
      className={`diggy ${className}`} data-mood={face}>
      <g data-part="body" className="diggy-body">
        <g stroke="#b5652a" strokeWidth="7" strokeLinecap="round" fill="none">
          <path d="M82 200 v12 M82 212 l-11 6 M82 212 v8 M82 212 l11 6" />
          <path d="M118 200 v12 M118 212 l-11 6 M118 212 v8 M118 212 l11 6" />
        </g>
        <path d="M100 96 C150 96 162 132 158 160 C154 192 130 208 100 208 C70 208 46 192 42 160 C38 132 50 96 100 96z" fill={C.deep} />
        <path d="M100 112 C134 112 142 140 139 162 C136 188 120 202 100 202 C80 202 64 188 61 162 C58 140 66 112 100 112z" fill={C.pale} />
        <path d="M100 106 C130 106 140 124 138 140 C128 152 118 142 112 150 C106 158 94 158 88 150 C82 142 72 152 62 140 C60 124 70 106 100 106z" fill={C.gold} />
        <g fill={C.deep} opacity=".85">
          {[[80, 166], [100, 170], [120, 166], [88, 184], [112, 184]].map(([x, y]) => (
            <ellipse key={`${x}-${y}`} cx={x} cy={y} rx="4" ry="6" />
          ))}
        </g>
        <Wing name="leftWing" raised={raised} /><g transform={mirror}><Wing name="rightWing" raised={raised} /></g>
        <g data-part="head" className="diggy-head">
          <Tuft /><g transform={mirror}><Tuft /></g>
          <path d="M100 18 C146 18 172 48 172 82 C172 112 146 130 100 130 C54 130 28 112 28 82 C28 48 54 18 100 18z" fill={C.red} />
          <path d="M100 18 C108 30 106 40 100 52 C94 40 92 30 100 18z M84 22 C92 32 92 38 90 46 C82 40 80 30 84 22z M116 22 C120 30 118 40 110 46 C108 38 108 32 116 22z" fill={C.gold} opacity=".9" />
          <path d="M40 92 C52 126 76 134 100 134 C124 134 148 126 160 92 C140 112 60 112 40 92z" fill={C.gold} />
          <circle cx="68" cy="84" r="34" fill={C.cream} />
          <circle cx="132" cy="84" r="34" fill={C.cream} />
          <path d="M78 104 Q100 88 122 104 Q112 124 100 124 Q88 124 78 104z" fill={C.gold} />
          <g data-part="eyes" className="diggy-eyes"><Eyes face={face} /></g>
          {BROWS[face]?.map((d) => (
            <path key={d} d={d} fill="none" stroke={C.plum} strokeWidth="5.5" strokeLinecap="round" />
          ))}
          <path d="M100 90 C110 90 114 98 110 104 C107 110 103 115 100 118 C97 115 93 110 90 104 C86 98 90 90 100 90z" fill={C.dark} />
          <path d="M96 94 q4 -2 7 0" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" opacity=".45" fill="none" />
        </g>
      </g>
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i} data-part={`coin${i}`} opacity="0">
          <circle cx="100" cy="60" r="13" fill={C.gold} stroke="#b5652a" strokeWidth="3" />
          <path d="M100 53 v14" stroke="#b5652a" strokeWidth="3" strokeLinecap="round" />
        </g>
      ))}
    </svg>
  )
}
