// Fixed places, so nothing jumps when the page is drawn again. In percent.
const PLACES = [[8, 46], [22, 34], [90, 40], [76, 22], [94, 62], [5, 70], [36, 28], [62, 12], [84, 78], [16, 84], [48, 6], [70, 52], [30, 62], [97, 14]]

// Seen only while the forest is in the evening. With `edges`, dimmer ones keep to the sides of the page.
export default function Fireflies({ count = 14, edges = false, still = false }) {
  return (
    <span aria-hidden className="fireflies" data-edges={edges || undefined} data-still={still || undefined}>
      {PLACES.slice(0, count).map(([x, y], i) => (
        <i
          key={x} className="firefly"
          style={{
            ...(edges ? { [i % 2 ? 'right' : 'left']: 1, top: `${12 + i * 14}%` } : { left: `${x}%`, top: `${y}%`, scale: 0.7 + (i % 3) * 0.25 }),
            '--start': `${i * -1.7}s`,
          }}
        />
      ))}
    </span>
  )
}
