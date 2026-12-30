// What one action earned, from the forest before and after it. Reaching 100% is left to the celebration.
export function changesBetween(before, after) {
  if (!before || !after || before.today !== after.today) return { points: 0, fruit: null }
  const earlier = new Map(before.trees.map((tree) => [tree.id, tree.fruit]))
  const grown = after.trees.find((tree) => !tree.golden && tree.fruit > (earlier.get(tree.id) ?? Infinity))
  return {
    points: Math.max(0, after.points.today - before.points.today),
    fruit: grown ? { name: grown.name, count: grown.fruit } : null,
  }
}
