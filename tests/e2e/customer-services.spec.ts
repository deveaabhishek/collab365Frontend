import { expect, test } from '@playwright/test'

test('customer support and verification use the signed-in account and keep unavailable writes disabled', async ({ page }) => {
  const ticketId = '203765e9-e6e0-44f0-9816-d91e8178b3cf'
  const verificationId = '203765e9-e6e0-44f0-9816-d91e8178b3ce'
  const subject = 'Unable to update my profile'
  const description = 'I need help updating my personal profile.'
  const messages: { id: string; body: string }[] = []
  let created = false
  let replies = 0
  const received: string[] = []
  await page.route('http://127.0.0.1:3000/api/v1/**', async route => {
    const request = route.request()
    const { pathname, searchParams } = new URL(request.url())
    const method = request.method()
    const headers = {
      'access-control-allow-origin': request.headers().origin ?? 'http://localhost:5183',
      'access-control-allow-methods': 'GET,POST,OPTIONS',
      'access-control-allow-headers': 'Authorization,Content-Type',
    }
    const send = (data: unknown, status = 200) => route.fulfill({ status, headers, json: { data } })
    if (method === 'OPTIONS') return route.fulfill({ status: 204, headers })
    if (pathname.endsWith('/auth/login')) return send({ accessToken: 'customer-access', refreshToken: 'customer-refresh' })
    expect(request.headers().authorization).toBe('Bearer customer-access')
    received.push(`${method} ${pathname}`)
    switch (pathname) {
      case '/api/v1/me': return send({ activeRole: 'INDIVIDUAL', roles: ['INDIVIDUAL'] })
      case '/api/v1/support/tickets':
        if (method === 'POST') {
          expect(request.postDataJSON()).toEqual({ subject, description })
          created = true
          return send({ id: ticketId, subject, description }, 201)
        }
        expect(searchParams.get('size')).toBe('20')
        return send({ items: created ? [{ id: ticketId, subject, status: 'OPEN' }] : [], total: created ? 1 : 0 })
      case `/api/v1/support/tickets/${ticketId}`: return send({ id: ticketId, subject, description, status: 'OPEN' })
      case `/api/v1/support/tickets/${ticketId}/messages`:
        if (method === 'POST') {
          if (++replies === 1) return route.fulfill({ status: 409, headers, json: { error: 'CONFLICT' } })
          messages.push({ id: 'reply', body: request.postDataJSON().body })
          return send(messages.at(-1), 201)
        }
        return send({ items: messages, total: messages.length })
      case '/api/v1/verification':
        return send({ items: searchParams.get('page') === '1' ? [{ id: verificationId, type: 'IDENTITY', status: 'PENDING' }] : [], total: 21 })
      case `/api/v1/verification/${verificationId}`: return send({ id: verificationId, type: 'IDENTITY', status: 'PENDING' })
      case '/api/v1/notifications/unread-count': return send({ count: 2 })
      case '/api/v1/notifications': return send({ items: [{ title: 'Account activity' }] })
      default: return send({})
    }
  })

  await page.goto('/login')
  await page.getByLabel('Email').fill('customer@example.test')
  await page.getByLabel('Password', { exact: true }).fill('fixture-password')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page).toHaveURL('/dashboard/individual')
  await page.getByRole('button', { name: 'Notifications, 2 unread' }).click()
  await expect(page.getByText('Account activity')).toBeVisible()
  await page.keyboard.press('Escape')
  await page.getByRole('link', { name: 'Support', exact: true }).click()
  await expect(page.getByText('No tickets on this page.')).toBeVisible()
  await page.getByLabel('Subject').fill(subject)
  await page.getByLabel('Description').fill(description)
  await page.getByRole('button', { name: 'Create ticket', exact: true }).click()
  await expect(page.getByText('Ticket created.')).toBeVisible()
  await page.getByRole('link', { name: subject }).click()
  await expect(page.getByText(description)).toBeVisible()
  const reply = 'I can reproduce this on another browser.'
  await page.getByRole('textbox', { name: 'Reply', exact: true }).fill(reply)
  await page.getByRole('button', { name: 'Send reply' }).click()
  await expect(page.getByRole('alert')).toContainText('conflicts')
  await expect(page.getByRole('textbox', { name: 'Reply', exact: true })).toHaveValue(reply)
  expect(replies).toBe(1)
  await page.getByRole('button', { name: 'Send reply' }).click()
  await expect(page.getByRole('listitem').filter({ hasText: reply })).toBeVisible()

  await page.getByRole('link', { name: 'Verification', exact: true }).click()
  await expect(page.getByText(/New submissions and resubmissions are unavailable/)).toBeVisible()
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(page.getByText('Page 2')).toBeVisible()
  await page.getByRole('button', { name: 'Previous' }).click()
  await page.getByRole('link', { name: 'IDENTITY' }).click()
  await expect(page.getByText('PENDING', { exact: true })).toBeVisible()
  expect(received.filter(request => request.startsWith('POST /api/v1/verification'))).toEqual([])
})
