import { getStore } from '../lib/neon-store.js';
import { UserError } from '../lib/errors.js';

function parseBody(body) {
  try {
    if (typeof body === 'string') return JSON.parse(body);
    if (Buffer.isBuffer(body)) return JSON.parse(body.toString('utf8'));
    return body;
  } catch {
    throw new UserError('Permintaan tidak valid');
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Metode tidak diizinkan' });
  }
  try {
    const body = parseBody(req.body);
    if (!body || typeof body !== 'object') throw new UserError('Permintaan tidak valid');
    const { action } = body;
    const data =
      body.data && typeof body.data === 'object' && !Array.isArray(body.data) ? body.data : {};
    const store = getStore();

    switch (action) {
      case 'product':
        await store.product(data, data.id);
        break;
      case 'archive':
        await store.archive(data.id);
        break;
      case 'restock':
        await store.restock(data.items, data.payment, data.note);
        break;
      case 'sale':
        await store.sale(data.items, data.payment);
        break;
      case 'adjust':
        await store.adjust(data.id, data.stock, data.reason);
        break;
      case 'cash':
        await store.cash(data.type, data.category, data.amount, data.payment, data.note, null, data.created);
        break;
      default:
        throw new UserError('Aksi tidak ditemukan');
    }

    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json(await store.state());
  } catch (error) {
    if (error instanceof UserError) return res.status(400).json({ error: error.message });
    console.error('POST /api/action', error);
    return res.status(500).json({ error: 'Gagal menyimpan data' });
  }
}
