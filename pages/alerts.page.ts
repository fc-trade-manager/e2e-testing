import { Page } from '@playwright/test'

export class AlertsPage {
  constructor(private page: Page) {}
  async goto() { await this.page.goto('/alerts') }
  get items() { return this.page.getByTestId('alert-item') }
  get empty() { return this.page.getByTestId('empty-state') }
  forCard(name: string) { return this.page.locator(`[data-testid="alert-item"][data-card-name="${name}"]`) }
  async tab(id: 'all' | 'unread') { await this.page.getByTestId(`alerts-tab-${id}`).click() }
}
