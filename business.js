import { DatabaseSync } from 'node:sqlite';
import { menuPhotos } from './menu-data.js';

const number = (value, label, positive = false) => {
  const n = Number(value);
  if (value === '' || value == null || !Number.isSafeInteger(n) || n < (positive ? 1 : 0)) throw new Error(label + ' tidak valid');
  return n;
};
const name = value => {
  const s = String(value ?? '').trim();
  if (!s) throw new Error('Nama wajib diisi');
  return s;
};
export class Store {
  constructor(path) {
    this.db = new DatabaseSync(path);
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS products(id INTEGER PRIMARY KEY, name TEXT NOT NULL, sku TEXT DEFAULT '', category TEXT, unit TEXT, buy INTEGER, sell INTEGER, stock INTEGER, min INTEGER, active INTEGER DEFAULT 1);
      CREATE TABLE IF NOT EXISTS transactions(id INTEGER PRIMARY KEY, type TEXT, category TEXT, amount INTEGER, payment TEXT, note TEXT, reference INTEGER, created TEXT);
      CREATE TABLE IF NOT EXISTS logs(id INTEGER PRIMARY KEY, product_id INTEGER, type TEXT, qty INTEGER, cost INTEGER, note TEXT, created TEXT);
      CREATE TABLE IF NOT EXISTS notifications(id INTEGER PRIMARY KEY, product_id INTEGER, type TEXT, message TEXT, is_read INTEGER DEFAULT 0, created TEXT);
    `);
    if (!this.db.prepare('PRAGMA table_info(products)').all().some(c=>c.name==='photo')) {
      this.db.exec("ALTER TABLE products ADD COLUMN photo TEXT DEFAULT ''");
    }
    if (!this.db.prepare('PRAGMA table_info(products)').all().some(c=>c.name==='for_sale')) {
      this.db.exec("ALTER TABLE products ADD COLUMN for_sale INTEGER DEFAULT 1");
    }
  }
  close() { this.db.close(); }
  now() { return new Date().toISOString(); }
  atomic(fn) {
    this.db.exec('BEGIN');
    try { const result = fn(); this.db.exec('COMMIT'); return result; }
    catch (e) { this.db.exec('ROLLBACK'); throw e; }
  }
  get(id) {
    const p = this.db.prepare('SELECT * FROM products WHERE id=? AND active=1').get(id);
    if (!p) throw new Error('Barang tidak ditemukan');
    return p;
  }
  product(p, id) {
    const photo=String(p.photo || '');
    const forSale=Number(p.for_sale ?? 1)===0?0:1;
    if (photo && !menuPhotos.includes(photo)) throw new Error('Foto tidak tersedia');
    const values = [name(p.name), String(p.sku || ''), String(p.category || 'Umum'), String(p.unit || 'pcs'), number(p.buy,'Harga beli'), number(p.sell,'Harga jual'), number(p.stock,'Stok'), number(p.min,'Batas minimum')];
    if (id) {
      const old = this.get(id);
      if (values[6] !== old.stock) throw new Error('Gunakan penyesuaian untuk mengubah stok');
      this.db.prepare('UPDATE products SET name=?,sku=?,category=?,unit=?,buy=?,sell=?,stock=?,min=?,photo=?,for_sale=? WHERE id=?').run(...values,photo,forSale,id);
      this.alert(id);
      return id;
    }
    const key = Number(this.db.prepare('INSERT INTO products(name,sku,category,unit,buy,sell,stock,min,photo,for_sale) VALUES(?,?,?,?,?,?,?,?,?,?)').run(...values,photo,forSale).lastInsertRowid);
    this.alert(key);
    return key;
  }
  archive(id) { this.get(id); this.db.prepare('UPDATE products SET active=0 WHERE id=?').run(id); }
  alert(id) {
    const p = this.get(id);
    if (p.stock > p.min) {
      this.db.prepare('UPDATE notifications SET is_read=1 WHERE product_id=?').run(id);
      return;
    }
    const type = p.stock === 0 ? 'OUT_OF_STOCK' : 'LOW_STOCK';
    const last = this.db.prepare('SELECT type,is_read FROM notifications WHERE product_id=? ORDER BY id DESC LIMIT 1').get(id);
    if (last?.type === type && !last.is_read) return;
    this.db.prepare('INSERT INTO notifications(product_id,type,message,created) VALUES(?,?,?,?)').run(id,type,'Stok '+p.name+' '+(p.stock === 0 ? 'habis' : 'menipis')+' (sisa '+p.stock+')',this.now());
  }
  log(id,type,qty,cost,note) {
    this.db.prepare('INSERT INTO logs(product_id,type,qty,cost,note,created) VALUES(?,?,?,?,?,?)').run(id,type,qty,cost,note || '',this.now());
  }
  cash(type,category,amount,payment,note='',reference=null,created=null) {
    if (!['IN','OUT'].includes(type) || !['Tunai','QRIS/Transfer'].includes(payment)) throw new Error('Jenis atau metode tidak valid');
    if (created && Number.isNaN(Date.parse(created))) throw new Error('Tanggal tidak valid');
    return Number(this.db.prepare('INSERT INTO transactions(type,category,amount,payment,note,reference,created) VALUES(?,?,?,?,?,?,?)').run(type,String(category),number(amount,'Nominal',true),payment,String(note),reference,created?new Date(created).toISOString():this.now()).lastInsertRowid);
  }
  restock(items, payment='Tunai', note='') {
    return this.atomic(()=>{
      if (!items?.length) throw new Error('Pilih barang');
      let total=0;
      for (const item of items) {
        const p=this.get(item.id), qty=number(item.qty,'Jumlah',true), cost=number(item.cost,'Harga beli');
        total += qty*cost;
        this.db.prepare('UPDATE products SET stock=stock+?,buy=? WHERE id=?').run(qty,cost,p.id);
        this.log(p.id,'RESTOCK',qty,cost,note);
        this.alert(p.id);
      }
      this.cash('OUT','Restock',total,payment,note);
      return total;
    });
  }
  sale(items,payment='Tunai') {
    return this.atomic(()=>{
      if (!items?.length) throw new Error('Keranjang kosong');
      let total=0;
      for (const item of items) {
        const p=this.get(item.id), qty=number(item.qty,'Jumlah',true);
        if (p.for_sale===0) throw new Error('Barang tidak tersedia di POS');
        if (qty>p.stock) throw new Error('Stok '+p.name+' tidak cukup');
        total += qty*p.sell;
        this.db.prepare('UPDATE products SET stock=stock-? WHERE id=?').run(qty,p.id);
        this.log(p.id,'SALE',-qty,p.buy,'Penjualan');
        this.alert(p.id);
      }
      this.cash('IN','Penjualan',total,payment);
      return total;
    });
  }
  adjust(id,stock,reason) {
    return this.atomic(()=>{
      const p=this.get(id), n=number(stock,'Stok'), note=String(reason || '').trim();
      if (!note) throw new Error('Alasan wajib diisi');
      this.db.prepare('UPDATE products SET stock=? WHERE id=?').run(n,id);
      this.log(id,'ADJUSTMENT',n-p.stock,p.buy,note);
      this.alert(id);
    });
  }
  state() {
    return {
      products:this.db.prepare('SELECT * FROM products WHERE active=1 ORDER BY id').all(),
      transactions:this.db.prepare('SELECT * FROM transactions ORDER BY id DESC').all(),
      logs:this.db.prepare('SELECT l.*,p.name FROM logs l JOIN products p ON p.id=l.product_id ORDER BY l.id DESC').all(),
      notifications:this.db.prepare('SELECT * FROM notifications ORDER BY id DESC').all()
    };
  }
}
