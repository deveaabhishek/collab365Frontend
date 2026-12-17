import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'

for (const withCodes of [true, false]) {
  test(`staff enrollment handles ${withCodes ? 'downloadable' : 'missing'} recovery codes`, async ({ page }) => {
    const codes = ['FIXTURE-CODE-ONE', 'FIXTURE-CODE-TWO']
    const accessToken = 'fixture-mfa-access'
    const refreshToken = 'fixture-mfa-refresh'
    const seed = 'FIXTURETOTPSEED'
    const logs: string[] = []
    let meCalls = 0
    page.on('console', message => logs.push(message.text()))
    await page.route('**/api/v1/**', async route => {
      const path = new URL(route.request().url()).pathname
      const data = path === '/api/v1/auth/login' ? { next: 'MFA_ENROLLMENT_REQUIRED', challengeToken: 'fixture-challenge' }
        : path.endsWith('/enrollment/start') ? { provisioningUri: `otpauth://totp/Fixture?secret=${seed}` }
          : path.endsWith('/enrollment/confirm') ? { accessToken, refreshToken, ...(withCodes ? { recoveryCodes: codes } : {}) }
            : path === '/api/v1/me' ? { activeRole: 'TEAM_MEMBER', roles: ['TEAM_MEMBER'] }
              : {}
      if (path === '/api/v1/me') {
        meCalls++
        expect(route.request().headers().authorization).toBe(`Bearer ${accessToken}`)
      }
      await route.fulfill({ headers: { 'access-control-allow-origin': '*' }, json: { data } })
    })

    await page.goto('/login')
    const downloadButton = page.getByRole('button', { name: 'Download Recovery Codes' })
    await page.getByLabel('Email').fill('staff@example.test')
    await page.getByLabel('Password', { exact: true }).fill('fixture-password')
    await page.getByRole('button', { name: 'Sign in' }).click()
    await page.getByRole('button', { name: 'Start enrollment' }).click()
    await expect(downloadButton).toHaveCount(0)
    await page.getByLabel('Authenticator or recovery code').fill('123456')
    await page.getByRole('button', { name: 'Verify', exact: true }).click()

    const continueButton = page.getByRole('button', { name: 'Continue to Dashboard' })
    await expect(continueButton).toBeVisible()
    expect(meCalls).toBe(0)
    if (withCodes) {
      await expect(page.getByRole('list', { name: 'Recovery codes' }).getByRole('listitem')).toHaveText(codes)
      await expect(continueButton).toBeDisabled()
      const [download] = await Promise.all([page.waitForEvent('download'), downloadButton.click()])
      expect(download.suggestedFilename()).toBe('collabs-moves-365-recovery-codes.txt')
      const file = await readFile(await download.path(), 'utf8')
      expect(file.trimEnd().split('\n').slice(-2)).toEqual(codes)
      expect(file).toContain('Collabs Moves 365 recovery codes')
      expect(file).toContain('secure password manager')
      for (const secret of [accessToken, refreshToken, seed, 'fixture-password', 'fixture-challenge']) expect(file).not.toContain(secret)
      const storage = await page.evaluate(() => JSON.stringify([localStorage, sessionStorage, history.state]))
      for (const code of codes) {
        expect(storage).not.toContain(code)
        expect(logs.join('\n')).not.toContain(code)
      }
      await page.getByRole('checkbox', { name: 'I have securely saved my recovery codes.' }).check()
    } else {
      await expect(page.getByText(/The server did not provide recovery codes/)).toBeVisible()
      await expect(downloadButton).toHaveCount(0)
    }

    await continueButton.click()
    await expect(page).toHaveURL('/team-member')
    expect(meCalls).toBe(1)
    await expect(page.getByRole('list', { name: 'Recovery codes' })).toHaveCount(0)
    await page.goBack()
    await expect(downloadButton).toHaveCount(0)
  })
}
