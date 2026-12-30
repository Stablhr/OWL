import { localDate } from '../money/dates.js'
import { saveBill } from './bills.js'
import { addToGoal, saveGoal } from './goals.js'
import { changePaySchedule, markPaydayIncluded } from './paydays.js'
import { act, saveSettings } from './settings.js'
import { addBalanceCheck } from './transactions.js'

// Saves the whole setup at once, so closing the app halfway leaves a clean start.
export const completeOnboarding = ({ nickname, currency, cash, savings, pay, bills }) =>
  act(async () => {
    const today = localDate()
    await saveSettings({ nickname, currency })
    if (cash !== null) await addBalanceCheck({ amount: cash })
    if (savings) {
      const goalId = await saveGoal({ name: 'My savings', category: 'emergency' })
      await addToGoal({ goalId, amount: savings, date: today })
    }
    if (pay) {
      await changePaySchedule(pay.schedule, today)
      if (pay.includedToday) await markPaydayIncluded(today)
      await saveSettings({ usualPay: pay.usualPay })
    }
    for (const bill of bills) await saveBill(bill)
    await saveSettings({ onboarded: true, theme: 'time', firstUsedOn: today, setupDoneAt: Date.now(), forestIntroSeen: true })
  })
