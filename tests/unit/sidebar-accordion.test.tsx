import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { expect, it } from 'vitest'
import { activeNavigationPath, resolveNavigation } from '../../src/features/staff-shared/navigation'
import SidebarNavigation from '../../src/features/staff-shared/SidebarNavigation'

const pathname = '/staff/super-admin/modules/influencers'

function sidebar(metadata?: unknown) {
  const nodes = resolveNavigation('SUPER_ADMIN', metadata)
  return <MemoryRouter initialEntries={[pathname]}>
    <SidebarNavigation
      base="/staff/super-admin" nodes={nodes} activePath={activeNavigationPath(nodes, 'super-admin.influencers')}
      pathname={pathname} collapsed={false} mobileOpen={false} openCategory={() => {}} badges={{}}
    />
  </MemoryRouter>
}

it('preserves selection through metadata renames and drops disabled branches without reopening them', () => {
  const { rerender } = render(sidebar())
  const users = () => screen.getByRole('button', { name: 'Accounts' })
  const creators = () => screen.getByRole('button', { name: 'Creators & Influencers' })
  expect(screen.getByRole('button', { name: 'User Management' })).toHaveAttribute('aria-expanded', 'true')
  expect(creators()).toHaveAttribute('aria-expanded', 'true')
  expect(screen.getByRole('link', { name: 'Influencers' })).toHaveAttribute('aria-current', 'page')

  const metadata = (enabled: boolean) => ({
    version: 1, role: 'SUPER_ADMIN',
    navigation: [{ id: 'user-management', label: 'Accounts', order: 1, children: [
      { id: 'creators-influencers', enabled },
    ] }],
  })
  rerender(sidebar(metadata(true)))
  expect(users()).toHaveAttribute('aria-expanded', 'true')
  expect(creators()).toHaveAttribute('aria-expanded', 'true')

  rerender(sidebar(metadata(false)))
  expect(users()).toHaveAttribute('aria-expanded', 'true')
  expect(screen.queryByRole('button', { name: 'Creators & Influencers' })).toBeNull()
  rerender(sidebar(metadata(true)))
  expect(creators()).toHaveAttribute('aria-expanded', 'false')

  fireEvent.click(users())
  expect(users()).toHaveAttribute('aria-expanded', 'false')
  rerender(sidebar())
  expect(screen.getByRole('button', { name: 'User Management' })).toHaveAttribute('aria-expanded', 'false')

  fireEvent.click(screen.getByRole('button', { name: 'Staff Management' }))
  rerender(sidebar({ version: 1, navigation: [{ id: 'staff-management', enabled: false }] }))
  expect(screen.getByRole('button', { name: 'User Management' })).toHaveAttribute('aria-expanded', 'false')
  rerender(sidebar())
  expect(screen.getByRole('button', { name: 'Staff Management' })).toHaveAttribute('aria-expanded', 'false')
})
