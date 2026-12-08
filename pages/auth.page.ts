import { Page, expect } from '@playwright/test'
import { TestUser } from '../fixtures/api'

export class AuthPage {
  constructor(private page: Page) {}

  async gotoLogin() { await this.page.goto('/login') }
  async gotoRegister() { await this.page.goto('/register') }

  async register(u: TestUser) {
    await this.page.getByTestId('register-display-name').fill(u.displayName)
    await this.page.getByTestId('register-username').fill(u.username)
    await this.page.getByTestId('register-email').fill(u.email)
    await this.page.getByTestId('register-password').fill(u.password)
    await this.page.getByTestId('register-submit').click()
  }

  async login(email: string, password: string) {
    await this.page.getByTestId('login-email').fill(email)
    await this.page.getByTestId('login-password').fill(password)
    await this.page.getByTestId('login-submit').click()
  }

  async expectLoginVisible() {
    await expect(this.page).toHaveURL(/\/login$/)
    await expect(this.page.getByTestId('login-form')).toBeVisible()
  }
}
