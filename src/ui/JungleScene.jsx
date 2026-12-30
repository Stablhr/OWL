const Leaf = ({ x, y, r, s = 1, fill }) => (
  <path transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`} fill={fill} d="M0 0 C18 -26 58 -34 96 -14 C70 10 28 20 0 0z" />
)
const Fern = ({ x, y, r, s = 1, fill }) => (
  <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`} fill={fill}>
    {[0, 1, 2, 3, 4, 5].map((i) => (
      <g key={i}>
        <path d={`M${i * 17} 0 q14 -${30 - i * 4} 30 -${32 - i * 4} q-2 20 -20 ${32 - i * 4}z`} />
        <path d={`M${i * 17} 0 q14 ${30 - i * 4} 30 ${32 - i * 4} q-2 -20 -20 -${32 - i * 4}z`} />
      </g>
    ))}
  </g>
)

// A sunlit clearing with a path. Decorative, so it is hidden from screen readers.
// `children` are drawn on the ground, and take the place of the plants in front.
export default function JungleScene({ className = '', children }) {
  return (
    <svg aria-hidden viewBox="0 0 480 260" preserveAspectRatio="xMidYMax slice" className={className}>
      <rect width="480" height="260" fill="var(--scene-sky, #e9cf63)" />
      <circle cx="240" cy="96" r="150" fill="var(--scene-glow, #f3e08a)" />
      <circle cx="240" cy="92" r="88" fill="var(--scene-sun, #fbf1bd)" />
      <g fill="var(--scene-far, #c3cd62)"><path d="M70 0h26l10 200H58z M150 0h16l4 190h-26z M330 0h18l8 190h-28z M396 0h28l12 200h-50z" /></g>
      <path d="M0 150 C80 120 150 170 240 158 C330 170 400 118 480 150 V260 H0z" fill="var(--scene-hill, #8fb04a)" />
      <path d="M0 184 C100 160 170 196 240 188 C320 196 390 160 480 184 V260 H0z" fill="var(--scene-ground, #5f8c3c)" />
      <path d="M232 186 C214 204 268 214 226 232 C196 246 180 254 170 260 H330 C322 244 300 236 296 222 C290 206 254 200 250 186z" fill="var(--scene-path, #e8cf8e)" />
      <Fern x={-8} y={150} r={-28} s={1.25} fill="var(--scene-fern, #3f7440)" /><Fern x={488} y={150} r={208} s={1.25} fill="var(--scene-fern, #3f7440)" />
      <Leaf x={-10} y={40} r={28} s={1.5} fill="var(--scene-leaf, #35683b)" /><Leaf x={490} y={40} r={152} s={1.5} fill="var(--scene-leaf, #35683b)" />
      <Leaf x={-14} y={6} r={8} s={1.7} fill="var(--scene-leaf-dark, #244e35)" /><Leaf x={494} y={6} r={172} s={1.7} fill="var(--scene-leaf-dark, #244e35)" />
      {children ?? (
        <>
          <g>{[[70, 214], [412, 210]].map(([x, y]) => (
            <g key={x} transform={`translate(${x} ${y})`} fill="#e87832">
              <path d="M0 0 C-20 -14 -26 -30 -24 -44 C-10 -34 -2 -20 0 0z M0 0 C-4 -22 2 -40 10 -52 C16 -34 12 -16 0 0z M0 0 C14 -16 28 -24 42 -26 C34 -10 18 -2 0 0z" />
              <path d="M-3 0 h6 l2 40 h-6z" fill="var(--scene-leaf-dark, #244e35)" />
            </g>
          ))}</g>
          <Leaf x={-20} y={262} r={-38} s={1.7} fill="var(--scene-leaf-dark, #244e35)" /><Leaf x={60} y={280} r={-60} s={1.4} fill="var(--scene-leaf-deep, #173b2a)" />
          <Leaf x={500} y={262} r={218} s={1.7} fill="var(--scene-leaf-dark, #244e35)" /><Leaf x={420} y={280} r={240} s={1.4} fill="var(--scene-leaf-deep, #173b2a)" />
        </>
      )}
    </svg>
  )
}
