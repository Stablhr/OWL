export function moodFor({ onboarding, justSaved, shortfall, budgetLevel }) {
  if (onboarding) return 'thinking'
  if (justSaved) return 'happy'
  if (shortfall || budgetLevel === 'near' || budgetLevel === 'over') return 'concerned'
  return 'resting'
}
