import { createServer } from 'node:http';
import { readFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, extname } from 'node:path';
import { Store } from './business.js';
import { coffeeMenu, menuPhotos, seedCoffeeMenu } from './menu-data.js';

const root = fileURLToPath(new URL('.', import.meta.url));
mkdirSync(join(root,'data'),{recursive:true});
const store = new Store(join(root,'data','mycashier.sqlite'));
const originalDemo = [
  ['Kopi Arabika','Minuman','kg',85000,125000,8,5],
  ['Susu UHT 1L','Minuman','pcs',16000,22000,3,5],
  ['Gula Pasir','Sembako','kg',14000,18000,12,5],
  ['Minyak Goreng 1L','Sembako','pcs',15500,21000,2,5],
  ['Teh Melati','Minuman','pcs',6000,9500,0,4],
  ['Roti Tawar','Makanan','pcs',12000,17000,18,5]
];
if (process.env.DEMO_DATA !== '0') {
  const products=store.db.prepare('SELECT * FROM products ORDER BY id').all();
  const transactions=store.db.prepare('SELECT * FROM transactions').all();
  const noLogs=!store.db.prepare('SELECT id FROM logs LIMIT 1').get();
  const isOriginal=products.length===originalDemo.length && noLogs &&
    transactions.every(t=>t.note==='Data contoh') &&
    products.every((p,i)=>p.active===1 && !p.sku && !p.photo &&
      [p.name,p.category,p.unit,p.buy,p.sell,p.stock,p.min].every((v,j)=>v===originalDemo[i][j]));
  if (!products.length && !transactions.length) {
    seedCoffeeMenu(store);
    for (let i=0;i<7;i++) {
      const date=new Date();date.setDate(date.getDate()-i);
      for (const [type,category,amount] of [['IN','Penjualan',[485000,390000,520000,310000,440000,365000,280000][i]],['OUT','Operasional',[125000,95000,185000,80000,140000,105000,70000][i]]])
        store.db.prepare('INSERT INTO transactions(type,category,amount,payment,note,created) VALUES(?,?,?,?,?,?)').run(type,category,amount,'Tunai','Data contoh coffee shop',date.toISOString());
    }
  } else if (isOriginal) {
    store.atomic(()=>{
      for (let i=0;i<coffeeMenu.length;i++) {
        const [name,category,photo,buy,sell,stock,min]=coffeeMenu[i];
        if (i<products.length) {
          store.db.prepare('UPDATE products SET name=?,category=?,unit=?,photo=?,sku=?,buy=?,sell=?,stock=?,min=? WHERE id=?')
            .run(name,category,'pcs',photo,'CF-'+photo.toUpperCase(),buy,sell,stock,min,products[i].id);
          store.db.prepare('UPDATE notifications SET message=? WHERE product_id=?')
            .run('Peringatan stok '+name+' (data contoh)',products[i].id);
        } else {
          store.product({name,category,photo,buy,sell,stock,min,unit:'pcs',sku:'CF-'+photo.toUpperCase()});
        }
      }
      store.db.prepare("UPDATE transactions SET note='Data contoh coffee shop' WHERE note='Data contoh'").run();
      for (const p of store.state().products) store.alert(p.id);
    });
  } else if (
    originalDemo.every(([name])=>products.some(p=>p.name===name && !p.sku && !p.photo)) &&
    !products.some(p=>p.sku?.startsWith('CF-'))
  ) {
    // Keep prior stock and transaction history for the original demo items.
    store.atomic(()=>{
      for (const [name] of originalDemo)
        store.db.prepare('UPDATE products SET for_sale=0 WHERE name=? AND sku=?').run(name,'');
      seedCoffeeMenu(store);
    });
  }
}
const files = { '/':'index.html', '/app.js':'app.js', '/style.css':'style.css' };
const mime = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8'};
const vite = process.argv.includes('--dev')
  ? await (await import('vite')).createServer({ server: { middlewareMode: true }, appType: 'spa' })
  : null;
createServer(async (req,res)=>{
  const path = new URL(req.url,'http://localhost').pathname;
  const json = (code,data)=>{res.writeHead(code,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(data));};
  if (path === '/api/state' && req.method === 'GET') return json(200,store.state());
  if (path === '/api/action' && req.method === 'POST') {
    try {
      let body='';
      for await (const chunk of req) body+=chunk;
      const {action,data:d} = JSON.parse(body);
      switch(action) {
        case 'product': store.product(d,d.id); break;
        case 'archive': store.archive(d.id); break;
        case 'restock': store.restock(d.items,d.payment,d.note); break;
        case 'sale': store.sale(d.items,d.payment); break;
        case 'adjust': store.adjust(d.id,d.stock,d.reason); break;
        case 'cash': store.cash(d.type,d.category,d.amount,d.payment,d.note,null,d.created); break;
        default: throw new Error('Aksi tidak ditemukan');
      }
      return json(200,store.state());
    } catch(e) { return json(400,{error:e.message}); }
  }
  if (vite && !path.startsWith('/api/')) {
    return vite.middlewares(req, res, () => { res.writeHead(404); res.end(); });
  }
  if (req.method==='GET' && path==='/photo-credits.html') {
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});
    return res.end(readFileSync(join(root,'dist','photo-credits.html')));
  }
  if (req.method==='GET' && path.startsWith('/menu/') && menuPhotos.includes(path.slice(6,-4)) && path.endsWith('.jpg')) {
    res.writeHead(200,{'Content-Type':'image/jpeg'});
    return res.end(readFileSync(join(root,'dist','menu',path.slice(6))));
  }
  if (req.method==='GET' && files[path]) {
    const file=files[path]; res.writeHead(200,{'Content-Type':mime[extname(file)]}); return res.end(readFileSync(join(root,'dist',file)));
  }
  json(404,{error:'Halaman tidak ditemukan'});
}).listen(Number(process.env.PORT || 3000),'127.0.0.1',()=>console.log('MyCashier tersedia di http://localhost:'+ (process.env.PORT || 3000)));
