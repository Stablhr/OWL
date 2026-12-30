import { useState } from 'react'
import { readBackup, restoreBackup } from '../data/backup.js'
import { localDate } from '../money/dates.js'
import Button from '../ui/Button.jsx'
import { exportBackup } from '../ui/exportBackup.js'
import Field from '../ui/Field.jsx'
import { formatFullDay } from '../ui/format.js'
import { messageFor } from '../ui/messages.js'
import { useOwl } from '../ui/owlData.js'
import Sheet from '../ui/Sheet.jsx'
import { showToast } from '../ui/Toast.jsx'
import { useSubmit } from '../ui/useSubmit.js'

const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`

export default function RestoreSheet({ onClose }) {
  const hasRecords = useOwl().settings.onboarded
  const [backup, setBackup] = useState(null)
  const { submit, saving, error, setError } = useSubmit()

  async function choose(e) {
    const [file] = e.target.files
    e.target.value = '' // so the same file can be chosen again
    if (!file) return
    const result = readBackup(await file.text().catch(() => ''))
    setBackup(result.ok ? result : null)
    setError(result.ok ? null : messageFor(result.reason))
  }
  async function restore() {
    if (!(await submit(() => restoreBackup(backup.data)))) return
    showToast({ text: 'Your records are restored.' })
    onClose()
  }

  return (
    <Sheet title="Restore a backup" onClose={onClose}>
      <div className="space-y-4">
        <Field type="file" label="Choose a backup file" accept=".json,application/json" error={error} onChange={choose} />
        {backup && (
          <>
            <p>
              This backup{backup.data.exportedAt ? ` from ${formatFullDay(localDate(new Date(backup.data.exportedAt)))}` : ''} has{' '}
              {count(backup.counts.transactions, 'record')}, {count(backup.counts.goals, 'goal')}, {count(backup.counts.bills, 'bill')} and{' '}
              {count(backup.counts.budgets, 'budget')}.
            </p>
            {hasRecords && (
              <>
                <p className="font-semibold">It replaces everything in OWL now.</p>
                <Button look="secondary" className="w-full" onClick={exportBackup}>Export what I have now</Button>
              </>
            )}
            <Button className="w-full" disabled={saving} onClick={restore}>Restore this backup</Button>
          </>
        )}
      </div>
    </Sheet>
  )
}
