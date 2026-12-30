export const NOW = '2027-01-06T10:00:00+08:00' // a Wednesday

export const settings = {
  id: 'app', nickname: 'Ana', currency: 'PHP', usualPay: 1500000, theme: 'system',
  paySchedules: [{ kind: 'twice_monthly', anchor: '2027-01-15', days: [15, 30], until: null }],
  budgetPeriod: 'monthly', noticeAt: 80, paydaySnoozedOn: null, lastChangeAt: null, lastExportAt: null,
  backupSnoozedUntil: null, firstUsedOn: '2027-01-01', onboarded: true, forestIntroSeen: true, createdAt: 1, updatedAt: 1,
}
const stamp = { createdAt: 1, updatedAt: 1 }
let n = 0
export const tx = (type, amount, extra = {}) => ({
  id: `t${++n}`, type, amount, date: '2027-01-05', category: null, description: '', note: '', paymentMethod: null,
  checkId: null, goalId: null, billId: null, billDueDate: null, paydayDate: null, pairId: null, ...stamp, ...extra,
})

// The design's example: P12,000 cash, P3,000 in a goal, a P4,500 bill, so P4,500 is safe to spend.
export const example = () => ({
  transactions: [
    tx('balance_check', 1200000, { id: 'c1', seq: 1, previousCash: null, date: '2027-01-04' }),
    tx('goal_in', 300000, { goalId: 'g1', date: '2027-01-04' }),
  ],
  goals: [{ id: 'g1', name: 'Laptop', target: 1000000, targetDate: '2027-06-30', priority: 'high', category: 'gadget', status: 'active', ...stamp }],
  bills: [{
    id: 'b1', name: 'Internet', amount: 450000, category: 'bills', skipped: [], stoppedOn: null, ...stamp,
    schedules: [{ kind: 'monthly', anchor: '2027-01-10', days: [10], until: null }],
  }],
})

// Tests that are not about celebrations start past them.
const alreadyCelebrated = ({ goals = [] }) => ({ celebratedLevel: 99, celebratedGoals: goals.map((goal) => goal.id) })

// Fills the app's own database, then opens `path` with the clock at `now`.
export async function open(page, { path = '/', now = NOW, settings: changes, ...tables } = {}) {
  await page.clock.install({ time: new Date(now) })
  await page.goto('/')
  await page.waitForURL('**/welcome') // the app has created its database by now
  await page.evaluate(async (rows) => {
    const request = indexedDB.open('owl')
    const db = await new Promise((resolve, reject) => {
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
    const done = db.transaction(Object.keys(rows), 'readwrite')
    for (const [name, list] of Object.entries(rows)) for (const row of list) done.objectStore(name).put(row)
    await new Promise((resolve, reject) => {
      done.oncomplete = resolve
      done.onerror = () => reject(done.error)
    })
    db.close()
  }, { ...tables, settings: [{ ...settings, ...alreadyCelebrated(tables), ...changes }] })
  await page.goto(path)
}
