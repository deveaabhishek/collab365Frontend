import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery } from '@tanstack/react-query'
import { z } from 'zod'
import { toast } from 'sonner'
import { authApi, catalogApi } from '../../api/endpoints'
import { PUBLIC_ROLES, type PublicRole } from '../../constants/roles'
import { Button, Card, Input, PageTitle } from '../../components/ui'
import { PasswordInput } from '../../components/PasswordInput'
import { items, label, errorMessage } from '../../lib/data'

const schema = z.object({
  email: z.email().max(320),
  password: z.string().min(12).max(128),
  displayName: z.string().trim().min(1).max(120),
})
type Values = z.infer<typeof schema>

const combinedRoleLabel = 'Brand, Brand Manager, Influencer, Influencer Manager, Company, Individual'

export default function RegisterPage() {
  const [searchParams] = useSearchParams()
  const requestedRole = searchParams.get('role')
  const [roleChoice, setRoleChoice] = useState<PublicRole | 'combined' | undefined>(
    () => PUBLIC_ROLES.find(role => role === requestedRole),
  )
  const navigate = useNavigate()
  const available = useQuery({
    queryKey: ['public-roles'],
    queryFn: catalogApi.roles,
  })
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema) })
  const serverRoles = items(available.data)
    .map((item) => label(item.code ?? item.name ?? item.role))
    .filter((code): code is PublicRole =>
      PUBLIC_ROLES.some((role) => role === code),
    )
  const combinedAvailable = PUBLIC_ROLES.every(role => serverRoles.includes(role))

  async function submit(values: Values) {
    const selectedRoles = roleChoice === 'combined'
      ? (combinedAvailable ? [...PUBLIC_ROLES] : [])
      : roleChoice && serverRoles.includes(roleChoice) ? [roleChoice] : []
    if (!selectedRoles.length) {
      toast.error('Choose a role option')
      return
    }
    try {
      await authApi.register({ ...values, roles: selectedRoles })
      toast.success('Registration submitted. Sign in to continue.')
      navigate('/login', { replace: true })
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }
  return (
    <main className="mx-auto max-w-lg py-16">
      <Card>
        <PageTitle
          title="Create your account"
          description="Choose one role or select the combined option."
        />
        <form onSubmit={handleSubmit(submit)} className="space-y-4">
          <label className="block text-sm font-medium">
            Display name
            <Input aria-invalid={!!errors.displayName} aria-describedby={errors.displayName ? 'register-name-error' : undefined}
              {...register('displayName')} />
          </label>
          {errors.displayName && (
            <p id="register-name-error" className="auth-field-error text-sm text-red-600">Enter a display name.</p>
          )}
          <label className="block text-sm font-medium">
            Email
            <Input type="email" aria-invalid={!!errors.email} aria-describedby={errors.email ? 'register-email-error' : undefined}
              {...register('email')} />
          </label>
          {errors.email && (
            <p id="register-email-error" className="auth-field-error text-sm text-red-600">Enter a valid email.</p>
          )}
          <PasswordInput
            label="Password"
            autoComplete="new-password"
            aria-invalid={!!errors.password}
            aria-describedby={errors.password ? 'register-password-error' : undefined}
            {...register('password')}
          />
          {errors.password && (
            <p id="register-password-error" className="auth-field-error text-sm text-red-600">
              Use at least 12 characters.
            </p>
          )}
          <fieldset>
            <legend className="mb-2 text-sm font-medium">Role options</legend>
            {available.isLoading ? (
              <p>Loading roles…</p>
            ) : available.isError ? (
              <p className="text-red-600">
                Roles are unavailable. Try again shortly.
              </p>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                {serverRoles.map((role) => (
                  <label
                    key={role}
                    className="auth-role-option flex items-center gap-2 rounded-xl border p-3 text-sm"
                  >
                    <input
                      type="radio"
                      name="registration-role"
                      value={role}
                      className="accent-[#592e9d]"
                      checked={roleChoice === role}
                      onChange={() => setRoleChoice(role)}
                    />
                    {role.replaceAll('_', ' ')}
                  </label>
                ))}
                {combinedAvailable && (
                  <label className="auth-role-option flex items-center gap-2 rounded-xl border p-3 text-sm sm:col-span-2">
                    <input
                      type="checkbox"
                      checked={roleChoice === 'combined'}
                      onChange={(event) => setRoleChoice(event.target.checked ? 'combined' : undefined)}
                    />
                    {combinedRoleLabel}
                  </label>
                )}
              </div>
            )}
          </fieldset>
          <Button
            type="submit"
            disabled={isSubmitting || !serverRoles.length}
            className="w-full"
          >
            Create account
          </Button>
        </form>
        <p className="mt-6 text-center text-sm">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-violet-700">
            Sign in
          </Link>
        </p>
      </Card>
    </main>
  )
}
