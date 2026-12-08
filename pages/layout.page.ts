import { Page, expect } from '@playwright/test'

export class Layout {
  constructor(private page: Page) {}

  async expectSignedInAs(displayName: string) {
    // the name is in the account menu (on mobile the text may be hidden by CSS; the menu shows the name)
    const name = this.page.getByTestId('account-name')
    if (await name.isVisible().catch(() => false)) {
      await expect(name).toHaveText(displayName)
    } else {
      await this.page.getByTestId('account-menu-button').click()
      await expect(this.page.getByTestId('account-menu')).toContainText(displayName)
    }
  }

  async logout() {
    await this.page.getByTestId('account-menu-button').click()
    await this.page.getByTestId('logout-button').click()
  }

  async goTo(item: 'dashboard' | 'watchlist' | 'trades' | 'alerts' | 'market') {
    await this.page.getByTestId(`nav-${item}`).click()
  }

  get unreadBadge() { return this.page.getByTestId('alerts-unread-badge') }
}
