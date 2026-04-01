import axios from 'axios';

// Create a generic axios instance (Mock for now since no backend exists yet)
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

export const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
