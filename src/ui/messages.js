const MESSAGES = {
  // Reading an amount
  empty: 'Enter an amount.',
  not_a_number: 'Use numbers only, like 1,250.50.',
  too_many_decimals: 'That has too many decimal places.',
  zero: 'Enter an amount above zero.',
  too_large: 'That amount is too large for Owllet to record.',
  // Saving
  invalid_amount: 'Enter an amount above zero.',
  invalid_date: 'Choose a date.',
  needs_name: 'Give it a name.',
  changed_since: 'You made another change after this, so it can no longer be undone.',
  future_date: 'Choose today or an earlier date.',
  past_date: 'Choose today or a later date.',
  date_already_settled: 'That date is already settled. Choose a later one.',
  not_found: 'This was deleted somewhere else, so there is nothing to change.',
  goal_below_zero: 'Part of this money was already used from the goal. Change that first.',
  not_latest_check: 'Only your most recent balance can be deleted.',
  currency_locked: 'The currency is fixed once you have amounts saved, because Owllet does not convert money.',
  payday_closed: 'This payday is already recorded.',
  bill_already_paid: 'This bill is already marked as paid.',
  more_than_unassigned: 'That is more than the money you have outside your goals.',
  more_than_goal: 'That is more than this goal holds, or more than the price.',
  goal_has_money: 'Move the money out of this goal first.',
  goal_has_history: 'This goal has history, so it can be archived but not deleted.',
  needs_balance: 'Add how much money you have now first.',
  edit_as_purchase: 'This was bought with goal money. Edit it as one purchase.',
  // Restoring
  not_owl: 'This is not an Owllet backup file.',
  newer_version: 'This backup is from a newer version of Owllet. Update Owllet, then try again.',
  damaged: 'This backup is damaged, so nothing was changed.',
}

export const messageFor = (code) =>
  MESSAGES[code] ?? "Owllet couldn't save this on your device. Nothing was lost from the form, so you can try again."
