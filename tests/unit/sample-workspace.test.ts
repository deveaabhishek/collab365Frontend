import { describe, expect, it } from 'vitest'
import { getPreviewView } from '../../src/features/sample-workspace/availability'
import { activityFor, campaigns, isOverdue, money, periods, scopedData, summarize, tasks } from '../../src/features/sample-workspace/data'

describe('sample workspace data', () => {
  it('uses stable identities and dates across deterministic scopes', () => {
    expect(scopedData('ADMIN')).toEqual(scopedData('ADMIN'))
    expect(new Set(campaigns.map(campaign => campaign.id)).size).toBe(campaigns.length)
    expect(new Set(tasks.map(task => task.id)).size).toBe(tasks.length)
    for (const campaign of campaigns) {
      expect(campaign.start < campaign.end).toBe(true)
      expect(campaign.start <= campaign.milestone && campaign.milestone <= campaign.end).toBe(true)
      expect(campaign.applications).toBeGreaterThanOrEqual(campaign.collaborations)
    }
    for (const task of tasks) {
      expect(task.due >= task.campaign.start && task.due <= task.campaign.end).toBe(true)
    }
    const member = scopedData('TEAM_MEMBER')
    const manager = scopedData('TEAM_MANAGER')
    expect(member.tasks.length).toBeLessThan(manager.tasks.length)
    expect(member.tasks.every(task => manager.tasks.some(managerTask => managerTask.id === task.id))).toBe(true)
  })

  it('reconciles monthly results, operational counts and illustrative finances', () => {
    const { campaigns, tasks } = scopedData('SUPER_ADMIN')
    const overall = summarize(campaigns, tasks)
    const monthly = periods.map(period => summarize(campaigns.filter(row => row.month === period), tasks.filter(row => row.due.startsWith(period))))
    for (const metric of ['campaigns', 'active', 'tasks', 'completed', 'reviews', 'overdue', 'revenue', 'expenses', 'net', 'applications', 'collaborations'] as const) {
      expect(monthly.reduce((sum, row) => sum + row[metric], 0)).toBe(overall[metric])
    }
    expect(overall.net).toBe(overall.revenue - overall.expenses)
    expect(overall.completion).toBe(Math.round(overall.completed * 100 / overall.tasks))
    expect(overall.conversion).toBe(Math.round(overall.collaborations * 100 / overall.applications))
    expect(money.format(184000)).toBe('₹1,84,000')
    expect(summarize(campaigns.filter(campaign => campaign.stage === 'Cancelled'), []).net).toBeLessThan(0)
    expect(summarize([], [])).toMatchObject({ tasks: 0, revenue: 0, completion: 0, conversion: 0 })
  })

  it('derives activity and status summaries from isolated task overrides', () => {
    const { campaigns, tasks } = scopedData('TEAM_MEMBER')
    const sample = tasks.find(task => task.status !== 'Completed' && isOverdue(task))!
    const changed = scopedData('TEAM_MEMBER', { [sample.id]: 'Completed' })
    expect(summarize(campaigns, changed.tasks).completed).toBe(summarize(campaigns, tasks).completed + 1)
    expect(activityFor(campaigns, changed.tasks).some(event => event.id === sample.id + '-activity' && event.status === 'Completed')).toBe(true)
    expect(scopedData('TEAM_MEMBER').tasks.find(task => task.id === sample.id)?.status).toBe(sample.status)
  })

  it('keeps all identity and security destinations outside the sample allowlist', () => {
    expect(__CM365_PREVIEW_DATA__).toBe(false)
    for (const route of ['admin.users', 'super-admin.users', 'super-admin.audit-logs', 'super-admin.security-events',
      'super-admin.transactions', 'super-admin.payouts', 'super-admin.verification', 'admin.support-tickets',
      'team-member.team-directory', 'team-manager.team-members', 'team-member.notifications', 'team-manager.permissions']) {
      expect(getPreviewView(route)).toBeUndefined()
    }
  })
})
