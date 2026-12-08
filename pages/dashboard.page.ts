import { Page } from '@playwright/test'

export class DashboardPage {
  constructor(private page: Page) {}
  async goto() { await this.page.goto('/') }
  get totalProfit() { return this.page.getByTestId('metric-total-profit') }
  get openPositions() { return this.page.getByTestId('metric-open-positions') }
  position(name: string) { return this.page.locator(`[data-testid="dashboard-position-row"][data-card-name="${name}"]`) }
}
