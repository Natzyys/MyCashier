import { coffeeMenu, menuPhotos } from "../menu-data.js";
import type { Product, StoreState } from "./types";

const key="mycashier-browser-demo-v1";
type Data = Record<string, unknown>;
function initial(): StoreState {
  const products: Product[]=coffeeMenu.map(([name,category,photo,buy,sell,stock,min],i)=>({
    id:i+1,name,category,photo,buy,sell,stock,min,sku:"CF-"+photo.toUpperCase(),unit:"pcs",active:1,for_sale:1,
  }));
  const transactions: StoreState["transactions"]=[];
  for(let i=0;i<7;i++){
    const date=new Date();date.setDate(date.getDate()-i);
    for(const [type,category,amount] of [
      ["IN","Penjualan",[485000,390000,520000,310000,440000,365000,280000][i]],
      ["OUT","Operasional",[125000,95000,185000,80000,140000,105000,70000][i]],
    ] as const) transactions.push({id:transactions.length+1,type,category,amount,payment:"Tunai",note:"Data contoh coffee shop",created:date.toISOString()});
  }
  const notifications=products.filter(p=>p.stock<=p.min).map((p,i)=>({
    id:i+1,product_id:p.id,type:p.stock===0?"OUT_OF_STOCK":"LOW_STOCK",
    message:"Stok "+p.name+" menipis (sisa "+p.stock+")",created:new Date().toISOString(),
  }));
  return {products,transactions,logs:[],notifications};
}
export function browserState(): StoreState {
  const stored=localStorage.getItem(key);
  if(stored)return JSON.parse(stored) as StoreState;
  const state=initial();localStorage.setItem(key,JSON.stringify(state));return state;
}
function number(v:unknown,positive=false) {
  const n=Number(v);
  if(v==null || v==="" || !Number.isSafeInteger(n) || n<(positive?1:0))throw new Error("Nominal atau jumlah tidak valid");
  return n;
}
export function browserAction(action:string,d:Data): StoreState {
  const s=browserState(), now=new Date().toISOString();
  const next=(rows:{id:number}[])=>Math.max(0,...rows.map(r=>r.id))+1;
  const product=(id:unknown)=>{
    const p=s.products.find(p=>p.id===Number(id));
    if(!p)throw new Error("Barang tidak ditemukan");return p;
  };
  const alert=(p:Product)=>{
    if(p.stock>p.min)return;
    const type=p.stock===0?"OUT_OF_STOCK":"LOW_STOCK";
    const last=s.notifications.find(n=>n.product_id===p.id);
    if(last?.type===type)return;
    s.notifications.unshift({id:next(s.notifications),product_id:p.id,type,message:"Stok "+p.name+(p.stock===0?" habis":" menipis")+" (sisa "+p.stock+")",created:now});
  };
  const cash=(type:"IN"|"OUT",category:string,amount:number,payment:string,note="",created=now)=>{
    if(!["Tunai","QRIS/Transfer"].includes(payment))throw new Error("Metode tidak valid");
    s.transactions.unshift({id:next(s.transactions),type,category,amount:number(amount,true),payment,note,created});
  };
  const log=(p:Product,type:string,qty:number,note:string,cost=p.buy)=>{
    s.logs.unshift({id:next(s.logs),product_id:p.id,name:p.name,type,qty,cost,note,created:now});
  };
  switch(action) {
    case "product": {
      const name=String(d.name||"").trim(),photo=String(d.photo||"");
      if(!name || (photo && !menuPhotos.includes(photo)))throw new Error("Nama atau foto tidak valid");
      const p:Product={id:d.id?Number(d.id):next(s.products),name,photo,sku:String(d.sku||""),category:String(d.category||"Umum"),unit:String(d.unit||"pcs"),
        buy:number(d.buy),sell:number(d.sell),stock:number(d.stock),min:number(d.min),active:1,for_sale:Number(d.for_sale??1)===0?0:1};
      if(d.id){const old=product(d.id);if(old.stock!==p.stock)throw new Error("Gunakan koreksi stok");Object.assign(old,p);}
      else s.products.push(p);
      alert(p);break;
    }
    case "archive": product(d.id);s.products=s.products.filter(p=>p.id!==Number(d.id));break;
    case "adjust": {
      const p=product(d.id),stock=number(d.stock),reason=String(d.reason||"").trim();
      if(!reason)throw new Error("Alasan wajib diisi");
      log(p,"ADJUSTMENT",stock-p.stock,reason);p.stock=stock;alert(p);break;
    }
    case "sale": case "restock": {
      const items=d.items as Data[];
      if(!Array.isArray(items)||!items.length)throw new Error("Pilih barang");
      let total=0;
      for(const item of items){
        const p=product(item.id),qty=number(item.qty,true);
        if(action==="sale"){
          if(p.for_sale===0||qty>p.stock)throw new Error("Stok tidak cukup atau barang tidak tersedia");
          total+=qty*p.sell;p.stock-=qty;log(p,"SALE",-qty,"Penjualan");alert(p);
        } else {
          const cost=number(item.cost);total+=qty*cost;p.stock+=qty;p.buy=cost;log(p,"RESTOCK",qty,String(d.note||""),cost);alert(p);
        }
      }
      cash(action==="sale"?"IN":"OUT",action==="sale"?"Penjualan":"Restock",total,String(d.payment||"Tunai"),String(d.note||""));break;
    }
    case "cash": {
      if(d.type!=="IN"&&d.type!=="OUT")throw new Error("Jenis tidak valid");
      const date=d.created?new Date(String(d.created)).toISOString():now;
      cash(d.type,String(d.category),number(d.amount,true),String(d.payment),String(d.note||""),date);break;
    }
    default: throw new Error("Aksi tidak ditemukan");
  }
  localStorage.setItem(key,JSON.stringify(s));return s;
}
