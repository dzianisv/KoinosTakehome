const { test, expect } = require('@playwright/test');

test.describe('Items Application E2E', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('displays list of items on homepage', async ({ page }) => {
    // Wait for items to load
    await expect(page.locator('.item-row')).toHaveCount(5, { timeout: 10000 });

    // Verify first item
    await expect(page.getByText('Laptop Pro')).toBeVisible();
    await expect(page.getByText('$2,499')).toBeVisible();

    // Verify pagination shows correct count
    await expect(page.getByText('Page 1 of 1 (5 items)')).toBeVisible();
  });

  test('search filters items correctly', async ({ page }) => {
    // Wait for items to load
    await expect(page.locator('.item-row')).toHaveCount(5, { timeout: 10000 });

    // Type in search
    await page.getByPlaceholder('Search items...').fill('laptop');

    // Wait for debounce and filtered results
    await expect(page.locator('.item-row')).toHaveCount(1, { timeout: 5000 });
    await expect(page.getByText('Laptop Pro')).toBeVisible();
    await expect(page.getByText('Page 1 of 1 (1 items)')).toBeVisible();
  });

  test('search with no results shows empty state', async ({ page }) => {
    await expect(page.locator('.item-row')).toHaveCount(5, { timeout: 10000 });

    // Search for non-existent item
    await page.getByPlaceholder('Search items...').fill('nonexistent12345');

    // Wait for empty state
    await expect(page.getByText('No items found for "nonexistent12345"')).toBeVisible({ timeout: 5000 });
    await expect(page.locator('.item-row')).toHaveCount(0);
  });

  test('clicking item navigates to detail page', async ({ page }) => {
    await expect(page.locator('.item-row')).toHaveCount(5, { timeout: 10000 });

    // Click on first item
    await page.getByText('Laptop Pro').click();

    // Verify navigation to detail page
    await expect(page).toHaveURL(/\/items\/1/);
    await expect(page.locator('.item-detail-card')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Laptop Pro' })).toBeVisible();
    await expect(page.getByText('Category:')).toBeVisible();
    await expect(page.getByText('Electronics')).toBeVisible();
    await expect(page.getByText('$2,499')).toBeVisible();
  });

  test('back link returns to items list', async ({ page }) => {
    // Navigate to item detail
    await page.goto('/items/1');
    await expect(page.locator('.item-detail-card')).toBeVisible({ timeout: 10000 });

    // Click back link
    await page.getByText('← Back to items').click();

    // Verify back on list page
    await expect(page).toHaveURL('/');
    await expect(page.locator('.item-row')).toHaveCount(5, { timeout: 10000 });
  });

  test('search is case-insensitive', async ({ page }) => {
    await expect(page.locator('.item-row')).toHaveCount(5, { timeout: 10000 });

    // Search with uppercase
    await page.getByPlaceholder('Search items...').fill('LAPTOP');

    // Should still find the item
    await expect(page.locator('.item-row')).toHaveCount(1, { timeout: 5000 });
    await expect(page.getByText('Laptop Pro')).toBeVisible();
  });

  test('search can be cleared', async ({ page }) => {
    await expect(page.locator('.item-row')).toHaveCount(5, { timeout: 10000 });

    // Search for something
    const searchInput = page.getByPlaceholder('Search items...');
    await searchInput.fill('laptop');
    await expect(page.locator('.item-row')).toHaveCount(1, { timeout: 5000 });

    // Clear search
    await searchInput.clear();

    // All items should be back
    await expect(page.locator('.item-row')).toHaveCount(5, { timeout: 5000 });
  });

  test('handles direct navigation to item detail', async ({ page }) => {
    // Go directly to item detail page
    await page.goto('/items/3');

    // Should show item details
    await expect(page.locator('.item-detail-card')).toBeVisible({ timeout: 10000 });
    // Match item name with regex to handle special dash characters
    await expect(page.getByText(/Ultra.Wide Monitor/)).toBeVisible();
  });

  test('shows 404 for non-existent item', async ({ page }) => {
    // Navigate to non-existent item
    await page.goto('/items/99999');

    // Should show error (Item not found)
    await expect(page.getByText(/not found/i)).toBeVisible({ timeout: 10000 });
  });
});
