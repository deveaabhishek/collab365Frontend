import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { authApi, type LoginResult } from '../../api/endpoints'
import { enrollmentHandoff } from '../../api/token-manager'
import { useAuth } from '../../features/auth/useAuth'
import { Button, Card, Input, PageTitle } from '../../components/ui'
import { errorMessage } from '../../lib/data'

const schema = z.object({ email: z.email().max(320), password: z.string().min(1).max(128) })
type Values = z.infer<typeof schema>

export default function LoginPage() {
  const { establish } = useAuth()
  const [challenge, setChallenge] = useState<LoginResult | null>(enrollmentHandoff.read)
  const [provisioningUri, setProvisioningUri] = useState('')
  const [qrImage, setQrImage] = useState('')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { enrollmentHandoff.set(null) }, [])
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema) })
  useEffect(() => {
    let active = true
    if (provisioningUri)
      QRCode.toDataURL(provisioningUri, { margin: 2, width: 220 })
        .then((image) => { if (active) setQrImage(image) })
        .catch(() => { if (active) setQrImage('') })
    return () => { active = false }
  }, [provisioningUri])

  async function login(values: Values) {
    try {
      const result = await authApi.login(values)
      if (result.next) {
        if ((result.next !== 'MFA_ENROLLMENT_REQUIRED' && result.next !== 'MFA_CHALLENGE_REQUIRED') ||
            !result.challengeToken) throw new Error('The authentication challenge is incomplete.')
        setChallenge(result)
        return
      }
      await establish(result)
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }

  async function startEnrollment() {
    if (!challenge?.challengeToken) return
    setBusy(true)
    try {
      const result = await authApi.enrollmentStart(challenge.challengeToken)
      setProvisioningUri(result.provisioningUri || '')
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  async function verify() {
    if (!challenge?.challengeToken) return
    setBusy(true)
    try {
      const result =
        challenge.next === 'MFA_ENROLLMENT_REQUIRED'
          ? await authApi.enrollmentConfirm(challenge.challengeToken, code)
          : await authApi.challengeVerify(challenge.challengeToken, code)
      if (result.next) throw new Error('Authentication was not completed.')
      if (Array.isArray(result.recoveryCodes) && result.recoveryCodes.length) {
        // Show once in this private browser session; never persist or log them.
        setChallenge({ ...result, next: undefined })
        return
      }
      await establish(result)
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  async function requestRecovery() {
    if (!challenge?.challengeToken) return
    setBusy(true)
    try {
      await authApi.recoveryRequest(challenge.challengeToken)
      toast.success('Recovery request submitted. Contact an eligible Super Admin for approval.')
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  if (challenge?.recoveryCodes?.length)
    return (
      <main className="mx-auto max-w-lg py-20">
        <Card>
          <PageTitle
            title="Save your recovery codes"
            description="These one-time codes will not be shown again. Store them securely."
          />
          <ul className="mb-6 grid grid-cols-2 gap-2 font-mono text-sm">
            {challenge.recoveryCodes.map((item) => (
              <li key={item} className="rounded bg-slate-100 p-2">
                {item}
              </li>
            ))}
          </ul>
          <Button
            onClick={() =>
              establish(challenge).catch((error) =>
                toast.error(errorMessage(error)),
              )
            }
          >
            I have saved them
          </Button>
        </Card>
      </main>
    )

  return (
    <main className="mx-auto max-w-md py-20">
      <Card>
        <PageTitle
          title={challenge ? 'Verify your identity' : 'Welcome back'}
          description={
            challenge
              ? 'Staff accounts require a second step to sign in.'
              : 'Sign in to your Collabs Moves 365 account.'
          }
        />
        {!challenge ? (
          <form onSubmit={handleSubmit(login)} className="space-y-4">
            <label className="block text-sm font-medium">
              Email
              <Input type="email" autoComplete="email" {...register('email')} />
            </label>
            {errors.email && (
              <p className="text-sm text-red-600">Enter a valid email.</p>
            )}
            <label className="block text-sm font-medium">
              Password
              <Input
                type="password"
                autoComplete="current-password"
                {...register('password')}
              />
            </label>
            <Button type="submit" disabled={isSubmitting} className="w-full">
              {isSubmitting ? 'Signing in…' : 'Sign in'}
            </Button>
          </form>
        ) : (
          <div className="space-y-4">
            {challenge.next === 'MFA_ENROLLMENT_REQUIRED' && (
              <>
                <p className="text-sm text-slate-600">
                  Set up an authenticator app for this account.
                </p>
                {!provisioningUri && (
                  <Button onClick={startEnrollment} disabled={busy}>
                    Start enrollment
                  </Button>
                )}
                {provisioningUri && qrImage && (
                  <img
                    src={qrImage}
                    alt="Authenticator enrollment QR code"
                    className="mx-auto"
                  />
                )}
                {provisioningUri && (
                  <div className="break-all rounded-xl bg-slate-100 p-3 text-xs">
                    {provisioningUri}
                  </div>
                )}
              </>
            )}
            <label className="block text-sm font-medium">
              Authenticator or recovery code
              <Input
                value={code}
                onChange={(event) => setCode(event.target.value)}
                autoComplete="one-time-code"
              />
            </label>
            <Button
              onClick={verify}
              disabled={
                busy ||
                !code ||
                (challenge.next === 'MFA_ENROLLMENT_REQUIRED' &&
                  !provisioningUri)
              }
              className="w-full"
            >
              Verify
            </Button>
            {challenge.next === 'MFA_CHALLENGE_REQUIRED' && <button type="button" disabled={busy} onClick={requestRecovery} className="block text-sm font-medium text-violet-700">Request MFA recovery</button>}
            <button
              type="button"
              disabled={busy}
              className="text-sm text-violet-700"
              onClick={() => {
                setChallenge(null)
                setCode('')
                setQrImage('')
                setProvisioningUri('')
              }}
            >
              Use another account
            </button>
          </div>
        )}
        {!challenge && (
          <p className="mt-6 text-center text-sm text-slate-600">
            New here?{' '}
            <Link to="/register" className="font-semibold text-violet-700">
              Create an account
            </Link>
          </p>
        )}
        {import.meta.env.DEV && !challenge && (
          <div className="mt-5 rounded-xl border border-violet-200 bg-violet-50 p-4 text-sm text-slate-700">
            <Link to="/preview" className="font-semibold text-violet-800 underline underline-offset-4">Open staff workspace preview</Link>
            <p className="mt-1">Preview Team Member, Admin, and Super Admin with sample data.</p>
          </div>
        )}
      </Card>
    </main>
  )
}
