import { Router } from 'express';
import axios from 'axios';

export const nutritionRouter = Router();

const BASE_URL = 'https://world.openfoodfacts.org';

nutritionRouter.get('/nutrition/search', async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  if (!q) {
    res.status(400).json({ error: 'missing_query' });
    return;
  }

  const url = `${BASE_URL}/cgi/search.pl?search_terms=${encodeURIComponent(
    q,
  )}&search_simple=1&action=process&json=1&page_size=1&sort_by=unique_scans_n`;

  const response = await axios.get(url, { timeout: 15000 });
  const products = response.data?.products || [];
  if (!Array.isArray(products) || products.length === 0) {
    res.json(null);
    return;
  }
  const product = products[0];
  res.json({
    name: product.product_name || q,
    calories: product.nutriments?.['energy-kcal_100g'] || 0,
    proteins: product.nutriments?.['proteins_100g'] || 0,
    carbs: product.nutriments?.['carbohydrates_100g'] || 0,
    fats: product.nutriments?.['fat_100g'] || 0,
    image: product.image_small_url || null,
    unit: 'per 100g',
  });
});

nutritionRouter.get('/nutrition/barcode/:barcode', async (req, res) => {
  const { barcode } = req.params;
  if (!barcode) {
    res.status(400).json({ error: 'missing_barcode' });
    return;
  }
  const url = `${BASE_URL}/api/v0/product/${encodeURIComponent(barcode)}.json`;
  const response = await axios.get(url, { timeout: 15000 });
  res.json(response.data ?? null);
});

