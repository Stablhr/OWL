const NAMES = [[20, 'Forest Guardian'], [15, 'Canopy Guide'], [10, 'Tree Keeper'], [6, 'Path Finder'], [3, 'Forest Friend'], [1, 'New Sprout']]

// What each level adds to the scene, drawn in SceneFrame.jsx.
export const LEVEL_ADDS = {
  2: 'flowers', 3: 'mushrooms', 4: 'butterflies', 5: 'a stone path', 6: 'a pond', 7: 'a family of ducks', 8: 'a wooden bench', 9: 'a treehouse',
}

const pointsForLevel = (n) => 25 * n * (n - 1)

export function levelFor(total) {
  let number = 1
  while (total >= pointsForLevel(number + 1)) number++
  return {
    number,
    name: NAMES.find(([from]) => number >= from)[1],
    into: total - pointsForLevel(number),
    needed: pointsForLevel(number + 1) - pointsForLevel(number),
  }
}
