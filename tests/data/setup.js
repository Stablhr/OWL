import { beforeEach, vi } from 'vitest'
import { db } from '../../src/data/db.js'
import { cashBalance } from '../../src/money/ledger.js'

export const TODAY = '2027-01-10'
export const rows = () => db.transactions.toArray()
export const cash = async () => cashBalance(await rows())

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(`${TODAY}T10:00:00+08:00`) })
  await db.open()
  await Promise.all(db.tables.map((table) => table.clear()))
})
