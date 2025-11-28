const express = require('express');
const fs = require('fs').promises;
const path = require('path');
const router = express.Router();

// Fixed path (was incorrect - needed 3 levels up, not 2)
const DATA_PATH = path.join(__dirname, '../../../data/items.json');

// In-memory cache for stats
let statsCache = null;

/**
 * Invalidate the stats cache
 * Called when items are added/modified
 */
function invalidateStatsCache() {
  statsCache = null;
}

/**
 * GET /api/stats
 * Returns total count and average price with caching
 */
router.get('/', async (req, res, next) => {
  try {
    // Return cached stats if available
    if (statsCache) {
      return res.json(statsCache);
    }

    // Read and calculate stats
    const raw = await fs.readFile(DATA_PATH, 'utf-8');
    const items = JSON.parse(raw);

    statsCache = {
      total: items.length,
      averagePrice: items.length > 0
        ? items.reduce((acc, cur) => acc + cur.price, 0) / items.length
        : 0
    };

    res.json(statsCache);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
module.exports.invalidateStatsCache = invalidateStatsCache;