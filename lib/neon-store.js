import { Pool, neonConfig } from '@neondatabase/serverless';
import ws from 'ws';
import { coffeeMenu, menuPhotos } from '../menu-data.js';
import { UserError } from './errors.js';

neonConfig.webSocketConstructor = ws;

const number = (value, label, positive = false) => {
  const n = Number(value);
  if (value === '' || value == null || !Number.isSafeInteger(n) || n < (positive ? 1 : 0)) {
    throw new UserError(label + ' tidak valid');
  }
  return n;
};

const requiredName = (value) => {
  const s = String(value ?? '').trim();
  if (!s) throw new UserError('Nama wajib diisi');
  return s;
};

const productId = (value) => {
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id < 1) throw new UserError('Barang tidak ditemukan');
  return id;
};

const schema = `
  CREATE TABLE IF NOT EXISTS products (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    sku TEXT DEFAULT '',
    category TEXT,
    unit TEXT,
    buy INTEGER,
    sell INTEGER,
    stock INTEGER,
    min INTEGER,
    active INTEGER DEFAULT 1,
    photo TEXT DEFAULT '',
    for_sale INTEGER DEFAULT 1
  );
  CREATE TABLE IF NOT EXISTS transactions (
    id SERIAL PRIMARY KEY,
    type TEXT,
    category TEXT,
    amount INTEGER,
    payment TEXT,
    note TEXT,
    reference INTEGER,
    created TEXT
  );
  CREATE TABLE IF NOT EXISTS logs (
    id SERIAL PRIMARY KEY,
    product_id INTEGER,
    type TEXT,
    qty INTEGER,
    cost INTEGER,
    note TEXT,
    created TEXT
  );
  CREATE TABLE IF NOT EXISTS notifications (
    id SERIAL PRIMARY KEY,
    product_id INTEGER,
    type TEXT,
    message TEXT,
    is_read INTEGER DEFAULT 0,
    created TEXT
  );
`;

export class NeonStore {
  constructor(connectionString) {
    if (!connectionString) throw new Error('DATABASE_URL belum diatur');
    this.pool = new Pool({ connectionString, max: 3 });
    this.ready = null;
  }

  now() {
    return new Date().toISOString();
  }

  ensureReady() {
    if (!this.ready) {
      this.ready = this.initialize().catch((error) => {
        this.ready = null;
        throw error;
      });
    }
    return this.ready;
  }

  async initialize() {
    await this.pool.query(schema);
    await this.pool.query('UPDATE products SET for_sale=1 WHERE for_sale IS NULL');
    if (process.env.DEMO_DATA === '0') return;

    await this.transaction(async (client) => {
      await client.query('SELECT pg_advisory_xact_lock($1)', [742381]);
      const existingProducts = await client.query('SELECT 1 FROM products LIMIT 1');
      if (existingProducts.rowCount) return;
      const existingTransactions = await client.query('SELECT 1 FROM transactions LIMIT 1');
      if (existingTransactions.rowCount) return;

      for (const [name, category, photo, buy, sell, stock, min] of coffeeMenu) {
        await this.insertProduct(client, {
          name,
          category,
          photo,
          buy,
          sell,
          stock,
          min,
          unit: 'pcs',
          sku: 'CF-' + photo.toUpperCase(),
        });
      }

      for (let i = 0; i < 7; i++) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        for (const [type, category, amount] of [
          ['IN', 'Penjualan', [485000, 390000, 520000, 310000, 440000, 365000, 280000][i]],
          ['OUT', 'Operasional', [125000, 95000, 185000, 80000, 140000, 105000, 70000][i]],
        ]) {
          await client.query(
            'INSERT INTO transactions(type,category,amount,payment,note,created) VALUES($1,$2,$3,$4,$5,$6)',
            [type, category, amount, 'Tunai', 'Data contoh coffee shop', date.toISOString()],
          );
        }
      }
    });
  }

  async transaction(fn) {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const result = await fn(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      try {
        await client.query('ROLLBACK');
      } catch {}
      throw error;
    } finally {
      client.release();
    }
  }

  async close() {
    await this.pool.end();
  }

  async get(id, client = this.pool, lock = false) {
    const result = await client.query(
      'SELECT * FROM products WHERE id=$1 AND active=1' + (lock ? ' FOR UPDATE' : ''),
      [productId(id)],
    );
    const product = result.rows[0];
    if (!product) throw new UserError('Barang tidak ditemukan');
    return product;
  }

  async alert(id, client = this.pool) {
    const product = await this.get(id, client);
    if (product.stock > product.min) {
      await client.query('UPDATE notifications SET is_read=1 WHERE product_id=$1', [id]);
      return;
    }
    const type = product.stock === 0 ? 'OUT_OF_STOCK' : 'LOW_STOCK';
    const last = await client.query(
      'SELECT type,is_read FROM notifications WHERE product_id=$1 ORDER BY id DESC LIMIT 1',
      [id],
    );
    if (last.rows[0]?.type === type && !last.rows[0].is_read) return;
    await client.query(
      'INSERT INTO notifications(product_id,type,message,created) VALUES($1,$2,$3,$4)',
      [id, type, 'Stok ' + product.name + ' ' + (product.stock === 0 ? 'habis' : 'menipis') + ' (sisa ' + product.stock + ')', this.now()],
    );
  }

  async insertProduct(client, p) {
    const result = await client.query(
      'INSERT INTO products(name,sku,category,unit,buy,sell,stock,min,photo,for_sale) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id',
      [
        p.name,
        p.sku ?? '',
        p.category ?? 'Umum',
        p.unit ?? 'pcs',
        p.buy,
        p.sell,
        p.stock,
        p.min,
        p.photo ?? '',
        p.for_sale ?? 1,
      ],
    );
    const id = result.rows[0].id;
    await this.alert(id, client);
    return id;
  }

  async product(p, id) {
    await this.ensureReady();
    const photo = String(p.photo || '');
    const forSale = Number(p.for_sale ?? 1) === 0 ? 0 : 1;
    if (photo && !menuPhotos.includes(photo)) throw new UserError('Foto tidak tersedia');
    const values = [
      requiredName(p.name),
      String(p.sku || ''),
      String(p.category || 'Umum'),
      String(p.unit || 'pcs'),
      number(p.buy, 'Harga beli'),
      number(p.sell, 'Harga jual'),
      number(p.stock, 'Stok'),
      number(p.min, 'Batas minimum'),
    ];

    return this.transaction(async (client) => {
      if (id) {
        const old = await this.get(id, client, true);
        if (values[6] !== old.stock) throw new UserError('Gunakan penyesuaian untuk mengubah stok');
        await client.query(
          'UPDATE products SET name=$1,sku=$2,category=$3,unit=$4,buy=$5,sell=$6,stock=$7,min=$8,photo=$9,for_sale=$10 WHERE id=$11',
          [...values, photo, forSale, old.id],
        );
        await this.alert(old.id, client);
        return old.id;
      }
      return this.insertProduct(client, {
        name: values[0],
        sku: values[1],
        category: values[2],
        unit: values[3],
        buy: values[4],
        sell: values[5],
        stock: values[6],
        min: values[7],
        photo,
        for_sale: forSale,
      });
    });
  }

  async archive(id) {
    await this.ensureReady();
    await this.transaction(async (client) => {
      const product = await this.get(id, client, true);
      await client.query('UPDATE products SET active=0 WHERE id=$1', [product.id]);
    });
  }

  async log(id, type, qty, cost, note, client = this.pool) {
    await client.query(
      'INSERT INTO logs(product_id,type,qty,cost,note,created) VALUES($1,$2,$3,$4,$5,$6)',
      [id, type, qty, cost, note || '', this.now()],
    );
  }

  async cash(type, category, amount, payment, note = '', reference = null, created = null) {
    await this.ensureReady();
    return this.insertCash(this.pool, type, category, amount, payment, note, reference, created);
  }

  async insertCash(client, type, category, amount, payment, note = '', reference = null, created = null) {
    if (!['IN', 'OUT'].includes(type) || !['Tunai', 'QRIS/Transfer'].includes(payment)) {
      throw new UserError('Jenis atau metode tidak valid');
    }
    if (created && Number.isNaN(Date.parse(created))) throw new UserError('Tanggal tidak valid');
    const result = await client.query(
      'INSERT INTO transactions(type,category,amount,payment,note,reference,created) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING id',
      [
        type,
        String(category),
        number(amount, 'Nominal', true),
        payment,
        String(note),
        reference,
        created ? new Date(created).toISOString() : this.now(),
      ],
    );
    return result.rows[0].id;
  }

  async restock(items, payment = 'Tunai', note = '') {
    await this.ensureReady();
    return this.transaction(async (client) => {
      if (!Array.isArray(items) || !items.length) throw new UserError('Pilih barang');
      let total = 0;
      for (const item of items) {
        const product = await this.get(item.id, client, true);
        const qty = number(item.qty, 'Jumlah', true);
        const cost = number(item.cost, 'Harga beli');
        total += qty * cost;
        await client.query('UPDATE products SET stock=stock+$1,buy=$2 WHERE id=$3', [qty, cost, product.id]);
        await this.log(product.id, 'RESTOCK', qty, cost, note, client);
        await this.alert(product.id, client);
      }
      await this.insertCash(client, 'OUT', 'Restock', total, payment, note);
      return total;
    });
  }

  async sale(items, payment = 'Tunai') {
    await this.ensureReady();
    return this.transaction(async (client) => {
      if (!Array.isArray(items) || !items.length) throw new UserError('Keranjang kosong');
      let total = 0;
      for (const item of items) {
        const product = await this.get(item.id, client, true);
        const qty = number(item.qty, 'Jumlah', true);
        if (product.for_sale === 0) throw new UserError('Barang tidak tersedia di POS');
        if (qty > product.stock) throw new UserError('Stok ' + product.name + ' tidak cukup');
        total += qty * product.sell;
        await client.query('UPDATE products SET stock=stock-$1 WHERE id=$2', [qty, product.id]);
        await this.log(product.id, 'SALE', -qty, product.buy, 'Penjualan', client);
        await this.alert(product.id, client);
      }
      await this.insertCash(client, 'IN', 'Penjualan', total, payment);
      return total;
    });
  }

  async adjust(id, stock, reason) {
    await this.ensureReady();
    return this.transaction(async (client) => {
      const product = await this.get(id, client, true);
      const nextStock = number(stock, 'Stok');
      const note = String(reason || '').trim();
      if (!note) throw new UserError('Alasan wajib diisi');
      await client.query('UPDATE products SET stock=$1 WHERE id=$2', [nextStock, product.id]);
      await this.log(product.id, 'ADJUSTMENT', nextStock - product.stock, product.buy, note, client);
      await this.alert(product.id, client);
    });
  }

  async state() {
    await this.ensureReady();
    const [products, transactions, logs, notifications] = await Promise.all([
      this.pool.query('SELECT * FROM products WHERE active=1 ORDER BY id'),
      this.pool.query('SELECT * FROM transactions ORDER BY id DESC'),
      this.pool.query('SELECT l.*,p.name FROM logs l JOIN products p ON p.id=l.product_id ORDER BY l.id DESC'),
      this.pool.query('SELECT * FROM notifications ORDER BY id DESC'),
    ]);
    return {
      products: products.rows,
      transactions: transactions.rows,
      logs: logs.rows,
      notifications: notifications.rows,
    };
  }
}

const storeKey = Symbol.for('mycashier.neonStore');

export function getStore() {
  const connectionString =
    process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.NEON_DATABASE_URL;
  if (!connectionString) throw new Error('DATABASE_URL belum diatur');
  if (!globalThis[storeKey]) globalThis[storeKey] = new NeonStore(connectionString);
  return globalThis[storeKey];
}
