import { useState } from 'react'
import { Button, Card, PageTitle } from '../../components/ui'

export function RecoveryCodesStep({ codes, busy, onContinue }: {
  codes: readonly string[]
  busy: boolean
  onContinue: () => void
}) {
  const [saved, setSaved] = useState(false)
  const [downloadError, setDownloadError] = useState(false)

  function download() {
    setDownloadError(false)
    let url: string | undefined
    const link = document.createElement('a')
    try {
      const contents = [
        'Collabs Moves 365 recovery codes',
        '',
        'Use a recovery code to sign in if you lose access to your authenticator.',
        'Each code may be used only once. Store these codes in a secure password manager or another protected location.',
        '',
        ...codes,
        '',
      ].join('\n')
      url = URL.createObjectURL(new Blob([contents], { type: 'text/plain;charset=utf-8' }))
      link.href = url
      link.download = 'collabs-moves-365-recovery-codes.txt'
      document.body.append(link)
      link.click()
    } catch {
      setDownloadError(true)
    } finally {
      link.remove()
      if (url) {
        const downloadUrl = url
        window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 0)
      }
    }
  }

  return (
    <main className="mx-auto max-w-lg py-20">
      <Card>
        {codes.length ? <>
          <PageTitle title="Save your recovery codes" description="These codes can help you recover access if you lose your authenticator. Save them somewhere secure. You may not be able to view them again." />
          <ul aria-label="Recovery codes" className="mb-4 grid gap-2 font-mono text-sm sm:grid-cols-2">
            {codes.map((code, index) => <li key={index} className="break-all rounded-lg bg-violet-50 p-2 text-violet-950">{code}</li>)}
          </ul>
          <p className="mb-4 text-sm text-slate-600">Keep these codes private. Each code may be used only once.</p>
          <Button type="button" onClick={download}>Download Recovery Codes</Button>
          {downloadError && <p role="alert" className="mt-2 text-sm text-red-700">The download could not start. Try again or save the displayed codes securely.</p>}
          <label className="my-5 flex items-start gap-2 text-sm">
            <input type="checkbox" checked={saved} onChange={event => setSaved(event.target.checked)} className="mt-0.5 accent-violet-600" />
            I have securely saved my recovery codes.
          </label>
        </> : <PageTitle title="Authenticator set up" description="The server did not provide recovery codes. Keep access to your authenticator and contact your administrator for recovery guidance." />}
        <Button type="button" disabled={busy || (codes.length > 0 && !saved)} onClick={onContinue} className="w-full">
          Continue to Dashboard
        </Button>
      </Card>
    </main>
  )
}
