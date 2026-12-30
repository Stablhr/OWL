import { useState } from 'react'
import Button from './Button.jsx'
import { exportBackup } from './exportBackup.js'

// Shows the result beside the button, because a toast is hidden behind an open form.
export default function ExportButton({ children, ...props }) {
  const [result, setResult] = useState('')
  return (
    <>
      <Button {...props} onClick={async () => setResult(await exportBackup())}>{children}</Button>
      <p role="status" className="w-full font-semibold empty:hidden">{result}</p>
    </>
  )
}
