import { useState, type FormEvent } from "react";
import { Icon } from "./icons";
import { rupiah } from "./components";
import { ProductPhoto } from "./menu";
import type { Action, Product } from "./types";

export function CoffeePOS({ products, act }: { products: Product[]; act: Action }) {
  const [cart,setCart]=useState<Record<number,number>>({}), [category,setCategory]=useState("Semua");
  const [search,setSearch]=useState(""), [payment,setPayment]=useState("Tunai"), [received,setReceived]=useState("");
  const [error,setError]=useState(""), [busy,setBusy]=useState(false), [done,setDone]=useState(false);
  const categories=["Semua",...new Set(products.map(p=>p.category))];
  const lines=products.filter(p=>(cart[p.id]||0)>0);
  const total=lines.reduce((sum,p)=>sum+p.sell*cart[p.id],0);
  const change=(p:Product,delta:number)=>{
    setDone(false);setError("");
    setCart(c=>({...c,[p.id]:Math.min(p.stock,Math.max(0,(c[p.id]||0)+delta))}));
  };
  const submit=async(e:FormEvent)=>{
    e.preventDefault();setError("");
    if(!lines.length)return;
    if(payment==="Tunai" && (received==="" || Number(received)<total)){setError("Uang diterima harus mencukupi total.");return;}
    setBusy(true);
    try {
      await act("sale",{items:lines.map(p=>({id:p.id,qty:cart[p.id]})),payment});
      setCart({});setReceived("");setDone(true);
    } catch(err){setError(err instanceof Error?err.message:"Transaksi gagal");}
    finally{setBusy(false);}
  };
  return <div className="pospage">
    <div className="overviewheading"><div><h1>Kasir Coffee Shop</h1><p>Pilih menu untuk menambahkan ke pesanan.</p></div></div>
    <div className="poslayout">
      <section className="menubrowser">
        <div className="possearch"><Icon name="search" /><input placeholder="Cari menu…" aria-label="Cari menu" value={search} onChange={e=>setSearch(e.target.value)} /></div>
        <div className="menutabs">{categories.map(c=><button key={c} className={"chip"+(category===c?" active":"")} onClick={()=>setCategory(c)}>{c}</button>)}</div>
        <div className="menugrid">{products.filter(p=>(category==="Semua"||p.category===category)&&p.name.toLowerCase().includes(search.toLowerCase())).map(p=>
          <button key={p.id} className="menucard" disabled={p.stock===0 || (cart[p.id]||0)>=p.stock} onClick={()=>change(p,1)}>
            <ProductPhoto product={p} /><div className="menucardinfo"><span className="menucategory">{p.category}</span><strong>{p.name}</strong>
              <div><b>{rupiah(p.sell)}</b><span className="menuadd"><Icon name="plus" /></span></div>
              <small>{p.stock===0?"Stok habis":"Stok "+p.stock}</small>
            </div>
          </button>)}</div>
        {!products.some(p=>(category==="Semua"||p.category===category)&&p.name.toLowerCase().includes(search.toLowerCase()))&&<div className="emptymsg">Menu tidak ditemukan.</div>}
        <a className="photocredit" href="/photo-credits.html" target="_blank" rel="noreferrer">Kredit foto menu</a>
      </section>
      <aside className="panel cartpanel"><div className="panelhead"><div><h2>Pesanan</h2><p className="sub">{lines.reduce((s,p)=>s+cart[p.id],0)} item dipilih</p></div><Icon name="cart" /></div>
        <div className="cartlines">{lines.length?lines.map(p=><div className="cartline" key={p.id}>
          <div><b>{p.name}</b><small>{rupiah(p.sell)}</small></div>
          <div className="qtycontrol"><button aria-label={"Kurangi "+p.name} onClick={()=>change(p,-1)}>−</button><span>{cart[p.id]}</span><button disabled={cart[p.id]>=p.stock} aria-label={"Tambah "+p.name} onClick={()=>change(p,1)}>+</button></div>
        </div>):<div className="emptymsg">Keranjang masih kosong.</div>}</div>
        <form className="checkout" onSubmit={submit}>
          <div className="carttotal"><span>Total</span><strong>{rupiah(total)}</strong></div>
          <label className="field">Metode pembayaran<select value={payment} onChange={e=>setPayment(e.target.value)}><option>Tunai</option><option>QRIS/Transfer</option></select></label>
          {payment==="Tunai"&&<><label className="field">Uang diterima (Rp)<input type="number" min={0} step={1} required value={received} onChange={e=>setReceived(e.target.value)} /></label>
            {received!==""&&<div className="changeamount">Kembalian {rupiah(Math.max(0,Number(received)-total))}</div>}</>}
          {error&&<div className="error" role="alert">{error}</div>}
          {done&&<div className="positive" role="status">Penjualan berhasil dicatat.</div>}
          <button className="primary" disabled={!lines.length||busy}>{busy?"Menyimpan…":"Selesaikan penjualan"}</button>
          {!!lines.length&&<button className="textlink" type="button" onClick={()=>setCart({})}>Kosongkan keranjang</button>}
        </form>
      </aside>
    </div>
  </div>;
}
