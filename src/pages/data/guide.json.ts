import type { APIRoute } from 'astro';
import guide from '../../data/fitness-guide.json';

export const GET: APIRoute = () =>
  new Response(JSON.stringify(guide), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
