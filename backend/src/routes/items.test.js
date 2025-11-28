const request = require('supertest');
const express = require('express');
const fs = require('fs').promises;
const path = require('path');

const itemsRouter = require('./items');
const DATA_PATH = path.join(__dirname, '../../../data/items.json');

// Create test app
const app = express();
app.use(express.json());
app.use('/api/items', itemsRouter);

// Error handler for tests
app.use((err, req, res, next) => {
  res.status(err.status || 500).json({
    error: err.message
  });
});

describe('Items API', () => {
  let originalData;

  beforeAll(async () => {
    // Save original data for restoration after tests
    originalData = await fs.readFile(DATA_PATH, 'utf-8');
  });

  afterAll(async () => {
    // Restore original data
    await fs.writeFile(DATA_PATH, originalData);
  });

  describe('GET /api/items', () => {
    it('should return items with pagination metadata', async () => {
      const res = await request(app).get('/api/items');

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('items');
      expect(res.body).toHaveProperty('pagination');
      expect(Array.isArray(res.body.items)).toBe(true);
      expect(res.body.pagination).toHaveProperty('page');
      expect(res.body.pagination).toHaveProperty('limit');
      expect(res.body.pagination).toHaveProperty('total');
      expect(res.body.pagination).toHaveProperty('totalPages');
    });

    it('should return paginated results with custom limit', async () => {
      const res = await request(app).get('/api/items?page=1&limit=2');

      expect(res.status).toBe(200);
      expect(res.body.items.length).toBeLessThanOrEqual(2);
      expect(res.body.pagination.limit).toBe(2);
    });

    it('should return correct page of results', async () => {
      const page1 = await request(app).get('/api/items?page=1&limit=2');
      const page2 = await request(app).get('/api/items?page=2&limit=2');

      expect(page1.status).toBe(200);
      expect(page2.status).toBe(200);

      // Items on different pages should be different (if there are enough items)
      if (page1.body.pagination.total > 2) {
        expect(page1.body.items[0].id).not.toBe(page2.body.items[0].id);
      }
    });

    it('should filter items by search query', async () => {
      const res = await request(app).get('/api/items?q=Laptop');

      expect(res.status).toBe(200);
      expect(res.body.items.length).toBeGreaterThan(0);
      expect(
        res.body.items.every((item) =>
          item.name.toLowerCase().includes('laptop')
        )
      ).toBe(true);
    });

    it('should return empty array for non-matching search', async () => {
      const res = await request(app).get('/api/items?q=nonexistent123xyz');

      expect(res.status).toBe(200);
      expect(res.body.items).toHaveLength(0);
      expect(res.body.pagination.total).toBe(0);
    });

    it('should handle case-insensitive search', async () => {
      const res = await request(app).get('/api/items?q=LAPTOP');

      expect(res.status).toBe(200);
      expect(res.body.items.length).toBeGreaterThan(0);
    });
  });

  describe('GET /api/items/:id', () => {
    it('should return a single item by ID', async () => {
      const res = await request(app).get('/api/items/1');

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('id', 1);
      expect(res.body).toHaveProperty('name');
      expect(res.body).toHaveProperty('category');
      expect(res.body).toHaveProperty('price');
    });

    it('should return 404 for non-existent item', async () => {
      const res = await request(app).get('/api/items/99999');

      expect(res.status).toBe(404);
    });

    it('should handle invalid ID format', async () => {
      const res = await request(app).get('/api/items/invalid');

      expect(res.status).toBe(404);
    });
  });

  describe('POST /api/items', () => {
    it('should create a new item', async () => {
      const newItem = {
        name: 'Test Item',
        category: 'Test Category',
        price: 100
      };

      const res = await request(app).post('/api/items').send(newItem);

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('id');
      expect(res.body.name).toBe('Test Item');
      expect(res.body.category).toBe('Test Category');
      expect(res.body.price).toBe(100);
    });

    it('should return 400 for missing required fields', async () => {
      const invalidItem = { name: 'Only Name' };

      const res = await request(app).post('/api/items').send(invalidItem);

      expect(res.status).toBe(400);
    });

    it('should persist the created item', async () => {
      const newItem = {
        name: 'Persisted Item',
        category: 'Test',
        price: 50
      };

      const createRes = await request(app).post('/api/items').send(newItem);
      const createdId = createRes.body.id;

      const getRes = await request(app).get(`/api/items/${createdId}`);

      expect(getRes.status).toBe(200);
      expect(getRes.body.name).toBe('Persisted Item');
    });
  });
});
