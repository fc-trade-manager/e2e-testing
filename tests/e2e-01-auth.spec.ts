import { test, expect, expectNoHorizontalScroll } from '../fixtures/test'
import { uniqueUser } from '../fixtures/api'
import { AuthPage } from '../pages/auth.page'
import { Layout } from '../pages/layout.page'

test.describe('E2E-01 Registration, login and logout', () => {
  test('registers, logs out, logs in again, and protected route redirects to login', async ({ page, isMobile }) => {
    test.fixme(isMobile, 'Known issue: logout button is inaccessible at 360 px (front-end is not responsive yet)')
    const user = uniqueUser()
    const auth = new AuthPage(page)
    const layout = new Layout(page)

    await auth.gotoRegister()
    await expectNoHorizontalScroll(page)
    await auth.register(user)
    await expect(page).toHaveURL(/\/$/)
    await layout.expectSignedInAs(user.displayName)

    await layout.logout()
    await auth.expectLoginVisible()

    await page.goto('/trades')
    await auth.expectLoginVisible()

    await auth.login(user.email, user.password)
    await expect(page).toHaveURL(/\/$/)
    await layout.expectSignedInAs(user.displayName)
    await expectNoHorizontalScroll(page)
  })

  test('login with wrong password shows error and stays on login', async ({ page, freshUser }) => {
    const auth = new AuthPage(page)
    await auth.gotoLogin()
    await auth.login(freshUser.creds.email, 'wrong-password-123')
    await expect(page.getByTestId('form-error')).toBeVisible()
    await expect(page).toHaveURL(/\/login$/)
  })
})
