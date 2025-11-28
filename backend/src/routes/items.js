const express = require('express');
const fs = require('fs').promises;
const path = require('path');
const router = express.Router();
const DATA_PATH = path.join(__dirname, '../../../data/items.json');

// Import cache invalidation from stats route
const { invalidateStatsCache } = require('./stats');

/**
 * Async utility to read items data from JSON file
 * Refactored from sync to non-blocking I/O
 */
async function readData() {
  const raw = await fs.readFile(DATA_PATH, 'utf-8');
  return JSON.parse(raw);
}

/**
 * GET /api/items
 * Supports pagination (page, limit) and search (q)
 * Returns: { items, pagination: { page, limit, total, totalPages } }
 */
router.get('/', async (req, res, next) => {
  try {
    const data = await readData();
    const { page = 1, limit = 10, q } = req.query;
    let results = data;

    // Filter by search query
    if (q) {
      results = results.filter(item =>
        item.name.toLowerCase().includes(q.toLowerCase())
      );
    }

    // Calculate pagination
    const total = results.length;
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10) || 10));
    const totalPages = Math.ceil(total / limitNum);
    const offset = (pageNum - 1) * limitNum;

    // Slice results for current page
    const paginatedResults = results.slice(offset, offset + limitNum);

    res.json({
      items: paginatedResults,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages
      }
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/items/:id
 * Returns a single item by ID
 */
router.get('/:id', async (req, res, next) => {
  try {
    const data = await readData();
    const item = data.find(i => i.id === parseInt(req.params.id, 10));
    if (!item) {
      const err = new Error('Item not found');
      err.status = 404;
      throw err;
    }
    res.json(item);
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/items
 * Creates a new item and invalidates stats cache
 */
router.post('/', async (req, res, next) => {
  try {
    const { name, category, price } = req.body;

    // Basic validation
    if (!name || !category || price === undefined) {
      const err = new Error('Missing required fields: name, category, price');
      err.status = 400;
      throw err;
    }

    const data = await readData();
    const item = {
      id: Date.now(),
      name,
      category,
      price: parseFloat(price)
    };
    data.push(item);

    await fs.writeFile(DATA_PATH, JSON.stringify(data, null, 2));

    // Invalidate stats cache since data changed
    invalidateStatsCache();

    res.status(201).json(item);
  } catch (err) {
    next(err);
  }
});

module.exports = router;