export const moodFor = ({ shortfall, budgetLevel }) =>
  shortfall || budgetLevel === 'near' || budgetLevel === 'over' ? 'concerned' : 'resting'
