import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { authApi, type Credentials, type LoginResult } from '../../api/endpoints'
import { enrollmentHandoff } from '../../api/token-manager'
import { useAuth } from '../../features/auth/useAuth'
import { setMfaPending } from '../../features/auth/session-lifecycle'
import { RecoveryCodesStep } from '../../features/auth/RecoveryCodesStep'
import { Button, Card, Input, PageTitle } from '../../components/ui'
import { PasswordInput } from '../../components/PasswordInput'
import { errorMessage } from '../../lib/data'

const schema = z.object({ email: z.email().max(320), password: z.string().min(1).max(128) })
type Values = z.infer<typeof schema>

let authRequestPending = false

function beginAuthRequest() {
  if (authRequestPending) return false
  authRequestPending = true
  return true
}

export default function LoginPage() {
  const { establish, phase, retrySignIn, clear } = useAuth()
  const [challenge, setChallenge] = useState<LoginResult | null>(enrollmentHandoff.read)
  const [enrollment, setEnrollment] = useState<{ credentials: Credentials; codes: string[] } | null>(null)
  const [provisioningUri, setProvisioningUri] = useState('')
  const [qrImage, setQrImage] = useState('')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { enrollmentHandoff.set(null) }, [])
  useEffect(() => { setMfaPending(Boolean(challenge || enrollment)) }, [challenge, enrollment])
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
    if (!beginAuthRequest()) return
    setBusy(true)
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
    } finally {
      authRequestPending = false
      setBusy(false)
    }
  }

  async function startEnrollment() {
    if (!challenge?.challengeToken || !beginAuthRequest()) return
    setBusy(true)
    try {
      const result = await authApi.enrollmentStart(challenge.challengeToken)
      setProvisioningUri(result.provisioningUri || '')
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      authRequestPending = false
      setBusy(false)
    }
  }

  async function verify() {
    if (!challenge?.challengeToken || !beginAuthRequest()) return
    setBusy(true)
    try {
      const result =
        challenge.next === 'MFA_ENROLLMENT_REQUIRED'
          ? await authApi.enrollmentConfirm(challenge.challengeToken, code)
          : await authApi.challengeVerify(challenge.challengeToken, code)
      if (result.next || !result.accessToken || !result.refreshToken) throw new Error('Authentication was not completed.')
      if (challenge.next === 'MFA_ENROLLMENT_REQUIRED') {
        const suppliedCodes = 'recoveryCodes' in result ? result.recoveryCodes : undefined
        const codes = Array.isArray(suppliedCodes) && suppliedCodes.every((item): item is string => typeof item === 'string' && item.trim().length > 0)
          ? suppliedCodes : []
        setEnrollment({ credentials: { accessToken: result.accessToken, refreshToken: result.refreshToken }, codes })
        setChallenge(null)
        setCode('')
        setQrImage('')
        setProvisioningUri('')
        return
      }
      await establish(result)
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      authRequestPending = false
      setBusy(false)
    }
  }

  async function requestRecovery() {
    if (!challenge?.challengeToken || !beginAuthRequest()) return
    setBusy(true)
    try {
      await authApi.recoveryRequest(challenge.challengeToken)
      toast.success('Recovery request submitted. Contact an eligible Super Admin for approval.')
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      authRequestPending = false
      setBusy(false)
    }
  }

  async function continueAfterEnrollment() {
    if (!enrollment || !beginAuthRequest()) return
    setBusy(true)
    try {
      await establish(enrollment.credentials)
      setEnrollment(null)
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      authRequestPending = false
      setBusy(false)
    }
  }

  if (phase === 'session-error') return (
    <main className="mx-auto max-w-md py-20">
      <Card>
        <PageTitle title="Session check unavailable" description="Try again to check your session, or sign in again." />
        <div className="flex flex-wrap gap-4">
          <Button disabled={busy} onClick={async () => {
            if (!beginAuthRequest()) return
            setBusy(true)
            try { await retrySignIn() } catch (error) { toast.error(errorMessage(error)) }
            finally { authRequestPending = false; setBusy(false) }
          }}>Retry session check</Button>
          <button type="button" disabled={busy} className="font-semibold text-violet-700" onClick={() => {
            setChallenge(null)
            setEnrollment(null)
            setCode('')
            setQrImage('')
            setProvisioningUri('')
            clear()
          }}>Sign in again</button>
        </div>
      </Card>
    </main>
  )

  if (phase === 'signing-out' || phase === 'initializing') {
    return <main className="mx-auto max-w-md py-20" role="status">
      {phase === 'signing-out' ? 'Signing out…' : 'Checking your session…'}
    </main>
  }
  if (enrollment) return <RecoveryCodesStep codes={enrollment.codes} busy={busy} onContinue={continueAfterEnrollment} />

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
              <Input type="email" autoComplete="email" aria-invalid={!!errors.email}
                aria-describedby={errors.email ? 'login-email-error' : undefined} {...register('email')} />
            </label>
            {errors.email && (
              <p id="login-email-error" className="auth-field-error text-sm text-red-600">Enter a valid email.</p>
            )}
            <PasswordInput
              label="Password"
              autoComplete="current-password"
              {...register('password')}
            />
            <Button type="submit" disabled={isSubmitting || busy} className="w-full">
              {isSubmitting || busy ? 'Signing in…' : 'Sign in'}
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
      </Card>
    </main>
  )
}
