export const previewRoles = {
  TEAM_MEMBER: { label: 'Team Member', path: '/preview/team-member', description: 'Review your work dashboard, permissions, and account.' },
  ADMIN: { label: 'Admin', path: '/preview/admin', description: 'Explore the operations workspace, categories, and system status.' },
  SUPER_ADMIN: { label: 'Super Admin', path: '/preview/super-admin', description: 'Review the platform dashboard, role inventory, and management screens.' },
} as const

export type PreviewRole = keyof typeof previewRoles
