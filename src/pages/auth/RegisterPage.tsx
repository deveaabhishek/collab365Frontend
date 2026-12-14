import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery } from '@tanstack/react-query'
import { z } from 'zod'
import { toast } from 'sonner'
import { authApi, catalogApi } from '../../api/endpoints'
import { PUBLIC_ROLES, type PublicRole } from '../../constants/roles'
import { Button, Card, Input, PageTitle } from '../../components/ui'
import { items, label, errorMessage } from '../../lib/data'

const schema = z.object({
  email: z.email().max(320),
  password: z.string().min(12).max(128),
  displayName: z.string().trim().min(1).max(120),
})
type Values = z.infer<typeof schema>

export default function RegisterPage() {
  const [searchParams] = useSearchParams()
  const requestedRole = searchParams.get('role')
  const [roles, setRoles] = useState<PublicRole[]>(() => PUBLIC_ROLES.filter(role => role === requestedRole))
  const [done, setDone] = useState(false)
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
  async function submit(values: Values) {
    const selectedRoles = roles.filter(role => serverRoles.includes(role))
    if (!selectedRoles.length) {
      toast.error('Choose at least one role')
      return
    }
    try {
      await authApi.register({ ...values, roles: selectedRoles })
      setDone(true)
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }
  return (
    <main className="mx-auto max-w-lg py-16">
      <Card>
        <PageTitle
          title="Create your account"
          description="Choose the roles that match how you will use the platform."
        />
        {done ? (
          <p>
            Registration submitted.{' '}
            <Link to="/login" className="font-semibold text-violet-700">
              Sign in
            </Link>{' '}
            to continue.
          </p>
        ) : (
          <form onSubmit={handleSubmit(submit)} className="space-y-4">
            <label className="block text-sm font-medium">
              Display name
              <Input {...register('displayName')} />
            </label>
            {errors.displayName && (
              <p className="text-sm text-red-600">Enter a display name.</p>
            )}
            <label className="block text-sm font-medium">
              Email
              <Input type="email" {...register('email')} />
            </label>
            {errors.email && (
              <p className="text-sm text-red-600">Enter a valid email.</p>
            )}
            <label className="block text-sm font-medium">
              Password
              <Input
                type="password"
                autoComplete="new-password"
                {...register('password')}
              />
            </label>
            {errors.password && (
              <p className="text-sm text-red-600">
                Use at least 12 characters.
              </p>
            )}
            <fieldset>
              <legend className="mb-2 text-sm font-medium">Your roles</legend>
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
                      className="flex gap-2 rounded-xl border p-3 text-sm"
                    >
                      <input
                        type="checkbox"
                        checked={roles.includes(role)}
                        onChange={(event) =>
                          setRoles(
                            event.target.checked
                              ? [...roles, role]
                              : roles.filter((item) => item !== role),
                          )
                        }
                      />
                      {role.replaceAll('_', ' ')}
                    </label>
                  ))}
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
        )}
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
