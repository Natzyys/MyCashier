import test from "node:test";
import assert from "node:assert/strict";
import { Store } from "../business.js";

test("restock increases stock and records an expense; sale reverses stock and records income", () => {
  const store = new Store(":memory:");
  const p = store.product({
    name: "Kopi",
    category: "Minuman",
    unit: "pcs",
    buy: 5000,
    sell: 9000,
    stock: 2,
    min: 2,
  });
  store.restock([{ id: p, qty: 3, cost: 6000 }]);
  store.sale([{ id: p, qty: 3 }], "Tunai");
  const state = store.state();
  assert.equal(state.products[0].stock, 2);
  assert.equal(state.transactions.find((t) => t.type === "OUT").amount, 18000);
  assert.equal(state.transactions.find((t) => t.type === "IN").amount, 27000);
  assert.equal(state.logs.length, 2);
  store.close();
});

test("a sale exceeding stock leaves all records unchanged", () => {
  const store = new Store(":memory:");
  const p = store.product({
    name: "Kopi",
    category: "Minuman",
    unit: "pcs",
    buy: 5000,
    sell: 9000,
    stock: 2,
    min: 2,
  });
  assert.throws(() => store.sale([{ id: p, qty: 3 }], "Tunai"));
  assert.equal(store.state().products[0].stock, 2);
  assert.equal(store.state().transactions.length, 0);
  store.close();
});

test("multi-item restock rolls back when a later product is missing", () => {
  const store = new Store(":memory:");
  const id = store.product({
    name: "Teh",
    buy: 1000,
    sell: 2000,
    stock: 1,
    min: 2,
  });
  assert.throws(() =>
    store.restock([
      { id, qty: 4, cost: 1200 },
      { id: 999, qty: 1, cost: 1000 },
    ]),
  );
  assert.equal(store.state().products[0].stock, 1);
  assert.equal(store.state().transactions.length, 0);
  assert.equal(store.state().logs.length, 0);
  store.close();
});

test("adjustment requires a reason and records stock history", () => {
  const store = new Store(":memory:");
  const id = store.product({
    name: "Teh",
    buy: 1000,
    sell: 2000,
    stock: 8,
    min: 2,
  });
  assert.throws(() => store.adjust(id, 2, ""));
  assert.equal(store.get(id).stock, 8);
  store.adjust(id, 2, "Selisih hitung");
  assert.equal(store.get(id).stock, 2);
  assert.equal(store.state().logs[0].qty, -6);
  assert.equal(store.state().notifications[0].type, "LOW_STOCK");
  store.close();
});

test("stock reaching zero changes the alert to out of stock", () => {
  const store = new Store(":memory:");
  const id = store.product({
    name: "Teh",
    buy: 1000,
    sell: 2000,
    stock: 3,
    min: 2,
  });
  store.sale([{ id, qty: 1 }]);
  store.sale([{ id, qty: 2 }]);
  assert.equal(store.state().notifications[0].type, "OUT_OF_STOCK");
  store.close();
});

test("menu photo and POS availability are retained", () => {
  const store = new Store(":memory:");
  const id = store.product({name:"Biji kopi",buy:1000,sell:2000,stock:5,min:1,photo:"espresso",for_sale:0});
  assert.equal(store.get(id).photo,"espresso");
  assert.equal(store.get(id).for_sale,0);
  assert.throws(()=>store.sale([{id,qty:1}]));
  assert.equal(store.get(id).stock,5);
  store.close();
});
