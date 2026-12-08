import { test, expect } from '../fixtures/test'
import { AuthPage } from '../pages/auth.page'

test.describe('E2E-05 Session and Token Refresh', () => {
  test('Invalid token is renewed; revoked refresh leads to login', async ({ page, user, api }) => {
    const auth = new AuthPage(page)

    await page.goto('/trades')
    await expect(page.getByTestId('trades-new-button')).toBeVisible()

    // 1) replaces the access token with an invalid one and navigate: the front renews (401 -> refresh) without logging out
    const refreshCall = page.waitForResponse((r) => r.url().includes('/api/auth/refresh') && r.request().method() === 'POST')
    await page.evaluate(() => {
      const s = JSON.parse(localStorage.getItem('fc.session')!)
      s.token = 'token.invalido.e2e'
      localStorage.setItem('fc.session', JSON.stringify(s))
    })
    await page.getByTestId('nav-watchlist').click()
    expect((await refreshCall).ok()).toBeTruthy()
    await expect(page).toHaveURL(/\/watchlist$/)
    await expect(page.getByTestId('watchlist-add-button')).toBeVisible()

    // the new token was saved and is different from the invalid one
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('fc.session')!))
    expect(stored.token).not.toBe('token.invalido.e2e')

    // 2) revokes the current refresh token via API, invalidate the access token and navigate: goes to login
    await api.logout(stored.refreshToken)
    await page.evaluate(() => {
      const s = JSON.parse(localStorage.getItem('fc.session')!)
      s.token = 'token.invalido.e2e'
      localStorage.setItem('fc.session', JSON.stringify(s))
    })
    await page.getByTestId('nav-trades').click()
    await auth.expectLoginVisible()
    expect(await page.evaluate(() => localStorage.getItem('fc.session'))).toBeNull()
  })
})
