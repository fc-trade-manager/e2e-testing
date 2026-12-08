import { test, expect, expectNoHorizontalScroll, cardsFor } from '../fixtures/test'
import { MarketPage } from '../pages/market.page'
import { WatchlistPage } from '../pages/watchlist.page'

test.describe('E2E-02 Catalog and watchlist', () => {
  test('search, filters, pagination, watchlist with targets, sorting and duplicates', async ({ page, user, api, cards }) => {
    const market = new MarketPage(page)
    const watch = new WatchlistPage(page)

    // guarantees price on the cards used (the watchlist shows last price / change)
    const [a, b] = cardsFor(cards, 0, 2)
    await api.addPrice(user.auth, a.id, 50_000)
    await api.addPrice(user.auth, b.id, 30_000)

    // CATALOG
    await market.goto()
    await expect(market.rows.first()).toBeVisible()
    await expectNoHorizontalScroll(page)

    // search with no results => empty state (RNF07)
    await market.search('zzzzzz-nao-existe')
    await market.expectEmpty()

    // search with valid result 
    await market.search(a.name)
    await expect(market.row(a.name)).toBeVisible()

    // filter by rarity and position (the UI does not have an overall filter)
    await market.search('')
    await market.filterRarity(a.rarity)
    await expect(market.rows.first()).toBeVisible()
    for (const r of await market.rows.all()) {
      await expect(r).toContainText(new RegExp(a.rarity, 'i'))
    }
    await market.filterRarity('')
    await market.filterPosition(a.position)
    await expect(market.rows.first()).toBeVisible()

    // pagination (10 per page; only validate when there is more than one page)
    await market.filterPosition('')
    const next = page.getByTestId('pagination-next')
    if (await next.isEnabled()) {
      const first = await market.rows.first().getAttribute('data-card-name')
      await next.click()
      await expect(market.rows.first()).not.toHaveAttribute('data-card-name', first ?? '')
      await expect(page.getByTestId('pagination-info')).toContainText('2')
    }

    // WATCHLIST
    await watch.goto()
    await expect(watch.empty).toBeVisible() // estado vazio inicial

    await watch.add(a.name, 40_000, 60_000)
    await expect(watch.row(a.name)).toBeVisible()
    await watch.add(b.name, 20_000, 35_000)
    await expect(watch.row(b.name)).toBeVisible()

    const row = watch.row(a.name)
    await expect(row.getByTestId('watchlist-last-price')).toHaveText('50,000')
    await expect(row.getByTestId('watchlist-buy-target')).toHaveText('40,000')
    await expect(row.getByTestId('watchlist-sell-target')).toHaveText('60,000')
    await expect(row.getByTestId('watchlist-to-buy')).not.toHaveText('—')
    await expect(row.getByTestId('watchlist-to-sell')).not.toHaveText('—')
    await expect(row.getByTestId('watchlist-change-24h')).toBeVisible()
    await expect(row.locator('svg')).not.toHaveCount(0) // sparkline (HU05; sem testid próprio)

    // sort by name (A→Z) and by price
    await watch.sortBy('name')
    const byName = await watch.names()
    expect(byName).toEqual([...byName].sort((x, y) => x.localeCompare(y)))
    await watch.sortBy('price')
    await expect.poll(async () => (await watch.names()).length).toBe(2)

    // second attempt of the same card => error of repeated card
    await watch.add(a.name, 40_000, 60_000)
    await expect(watch.formError).toBeVisible()
    await expect(watch.rows).toHaveCount(2)
    await expectNoHorizontalScroll(page)
  })
})
