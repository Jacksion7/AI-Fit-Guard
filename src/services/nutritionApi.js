import axios from 'axios';

import { API_BASE } from './apiClient';

// Mapping YOLOv8 labels (COCO dataset) to generic food search terms
// This helps bridge the gap between "detection" and "nutrition info"
const LABEL_TO_SEARCH_TERM = {
  'apple': 'apple fruit',
  'banana': 'banana fruit',
  'sandwich': 'sandwich',
  'orange': 'orange fruit',
  'broccoli': 'broccoli',
  'carrot': 'carrot vegetable',
  'hot dog': 'hot dog',
  'pizza': 'pizza',
  'donut': 'donut',
  'cake': 'cake',
  'bowl': 'soup', // Heuristic: bowls often contain soup/salad
  'bottle': 'drink',
  'cup': 'coffee'
};

export const getProductByBarcode = async (barcode) => {
  try {
    const response = await axios.get(`${API_BASE}/nutrition/barcode/${encodeURIComponent(barcode)}`);
    return response.data;
  } catch (error) {
    console.error("Error fetching product data:", error);
    return null;
  }
};

export const searchProduct = async (query) => {
  try {
    // Enhance query if it's a known YOLO label
    const enhancedQuery = LABEL_TO_SEARCH_TERM[query.toLowerCase()] || query;
    
    const response = await axios.get(`${API_BASE}/nutrition/search`, { params: { q: enhancedQuery } });
    return response.data ?? null;
  } catch (error) {
    console.error("Error searching products:", error);
    return null;
  }
};
