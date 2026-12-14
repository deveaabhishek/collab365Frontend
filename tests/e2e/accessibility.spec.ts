import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

for (const route of ['/', '/login', '/register', '/categories']) {
  test(`${route} has no detectable accessibility violations`, async ({ page }) => {
    await page.goto(route)
    await page.locator('h1').waitFor()
    const results = await new AxeBuilder({ page }).analyze()
    expect(results.violations.map((violation) => ({ id: violation.id, nodes: violation.nodes.map((node) => node.target) }))).toEqual([])
  })
}
