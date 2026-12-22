import { useState, type FormEvent, type ReactNode } from "react";
import { Icon } from "./icons";
import { menuPhotoOptions } from "./menu";
import { rupiah, useMotion } from "./components";
import type { Action, Product } from "./types";

export type Dialog = {
  kind: "product" | "adjust" | "archive" | "sale" | "restock" | "cash";
  product?: Product;
};
function Field({
  label,
  name,
  value = "",
  type = "text",
  full = false,
  readOnly = false,
}: {
  label: string;
  name: string;
  value?: string | number;
  type?: string;
  full?: boolean;
  readOnly?: boolean;
}) {
  return (
    <label className={"field" + (full ? " full" : "")}>
      {label}
      <input
        name={name}
        type={type}
        defaultValue={value}
        readOnly={readOnly}
        {...(type === "number" ? { min: 0, step: 1, required: true } : {})}
      />
    </label>
  );
}
function Payment() {
  return (
    <label className="field">
      Metode pembayaran
      <select name="payment">
        <option>Tunai</option>
        <option>QRIS/Transfer</option>
      </select>
    </label>
  );
}
type Item = { key: number; id: number; qty: number; cost: number };
function Basket({
  kind,
  product,
  products,
  act,
  close,
}: {
  kind: "sale" | "restock";
  product?: Product;
  products: Product[];
  act: Action;
  close: () => void;
}) {
  const rest = kind === "restock";
  const [items, setItems] = useState<Item[]>([
    { key: 0, id: product?.id || 0, qty: 1, cost: product?.buy || 0 },
  ]);
  const [received, setReceived] = useState("");
  const [payment, setPayment] = useState("Tunai");
  const update = (key: number, changes: Partial<Item>) =>
    setItems(items.map((i) => (i.key === key ? { ...i, ...changes } : i)));
  const total = items.reduce(
    (s, i) =>
      s +
      i.qty * (rest ? i.cost : products.find((p) => p.id === i.id)?.sell || 0),
    0,
  );
  const submit = async (data: FormData) => {
    if (!products.length || items.some((i) => !i.id))
      throw new Error("Pilih barang");
    if (
      !rest &&
      payment === "Tunai" &&
      received !== "" &&
      Number(received) < total
    )
      throw new Error("Uang diterima kurang dari total");
    await act(kind, { items, payment, note: data.get("note") || "" });
    close();
  };
  return (
    <DialogForm
      title={rest ? "Restock barang" : "Transaksi penjualan"}
      submit="Konfirmasi"
      close={close}
      onSubmit={submit}
    >
      <div className="sub" style={{ marginBottom: 12 }}>
        Barang · Jumlah{rest ? " · Harga beli" : ""}
      </div>
      {items.map((i) => (
        <div key={i.key} className={"lineitem " + (rest ? "" : "sale")}>
          <select
            aria-label="Barang"
            required
            value={i.id || ""}
            onChange={(e) => {
              const id = Number(e.target.value);
              update(i.key, {
                id,
                cost: products.find((p) => p.id === id)?.buy || 0,
              });
            }}
          >
            <option value="">Pilih barang</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} · {p.stock} {p.unit}
              </option>
            ))}
          </select>
          <input
            aria-label="Jumlah"
            type="number"
            required
            min={1}
            step={1}
            value={i.qty}
            onChange={(e) => update(i.key, { qty: Number(e.target.value) })}
          />
          {rest && (
            <input
              aria-label="Harga beli"
              type="number"
              min={0}
              step={1}
              required
              value={i.cost}
              onChange={(e) => update(i.key, { cost: Number(e.target.value) })}
            />
          )}
          <button
            type="button"
            className="arrowbtn"
            aria-label="Hapus baris"
            onClick={() => setItems(items.filter((x) => x.key !== i.key))}
            disabled={items.length === 1}
          >
            <Icon name="close" />
          </button>
        </div>
      ))}
      <button
        type="button"
        className="smallbtn"
        onClick={() =>
          setItems([
            ...items,
            {
              key: Math.max(...items.map((i) => i.key)) + 1,
              id: 0,
              qty: 1,
              cost: 0,
            },
          ])
        }
      >
        <Icon name="plus" />
        Tambah barang
      </button>
      <div className="sectiongap formgrid">
        <label className="field">
          Metode pembayaran
          <select value={payment} onChange={(e) => setPayment(e.target.value)}>
            <option>Tunai</option>
            <option>QRIS/Transfer</option>
          </select>
        </label>
        {rest ? (
          <Field label="Supplier / catatan" name="note" />
        ) : (
          payment === "Tunai" && (
            <label className="field">
              Uang diterima (Rp)
              <input
                type="number"
                min={0}
                step={1}
                value={received}
                onChange={(e) => setReceived(e.target.value)}
              />
            </label>
          )
        )}
      </div>
      <p style={{ fontWeight: 700 }}>
        Total {rupiah(total)}
        {!rest &&
          payment === "Tunai" &&
          received !== "" &&
          " · Kembalian " + rupiah(Math.max(0, Number(received) - total))}
      </p>
    </DialogForm>
  );
}
function DialogForm({
  title,
  submit,
  close,
  onSubmit,
  children,
}: {
  title: string;
  submit: string;
  close: () => void;
  onSubmit: (d: FormData) => Promise<void>;
  children: ReactNode;
}) {
  const ref = useMotion<HTMLElement>(title, "modal");
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const handle = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    try {
      await onSubmit(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan");
      setBusy(false);
    }
  };
  return (
    <div className="modalback">
      <section
        ref={ref}
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="panelhead">
          <h2>{title}</h2>
          <button
            className="iconbtn"
            type="button"
            onClick={close}
            aria-label="Tutup"
          >
            <Icon name="close" />
          </button>
        </div>
        <form onSubmit={handle}>
          <div>{children}</div>
          <div className="error" role="alert">
            {error}
          </div>
          <div className="modalfooter">
            <button type="button" className="secondary" onClick={close}>
              Batal
            </button>
            <button className="primary" disabled={busy}>
              {submit}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
export function Forms({
  dialog,
  products,
  act,
  close,
}: {
  dialog: Dialog;
  products: Product[];
  act: Action;
  close: () => void;
}) {
  const { kind, product: p } = dialog;
  if (kind === "sale" || kind === "restock")
    return (
      <Basket
        kind={kind}
        product={p}
        products={products}
        act={act}
        close={close}
      />
    );
  const save =
    (action: string, extra: Record<string, unknown> = {}) =>
    async (d: FormData) => {
      await act(action, { ...Object.fromEntries(d), ...extra });
      close();
    };
  if (kind === "product")
    return (
      <DialogForm
        title={p ? "Ubah barang" : "Tambah barang"}
        submit="Simpan"
        close={close}
        onSubmit={save("product", { id: p?.id })}
      >
        <div className="formgrid">
          <Field label="Nama barang" name="name" value={p?.name} full />
          <Field label="SKU / barcode" name="sku" value={p?.sku} />
          <label className="field full">Foto menu
            <select name="photo" defaultValue={p?.photo || ""}>
              <option value="">Tanpa foto</option>
              {menuPhotoOptions.map(([id,label])=><option key={id} value={id}>{label}</option>)}
            </select>
          </label>
          <label className="field full">Tampilkan di POS
            <select name="for_sale" defaultValue={String(p?.for_sale ?? 1)}>
              <option value="1">Ya</option><option value="0">Tidak, bahan persediaan</option>
            </select>
          </label>
          <Field label="Kategori" name="category" value={p?.category} />
          <Field label="Satuan" name="unit" value={p?.unit || "pcs"} />
          <Field
            label="Batas minimum"
            name="min"
            value={p?.min ?? 5}
            type="number"
          />
          <Field
            label="Harga beli (Rp)"
            name="buy"
            value={p?.buy ?? 0}
            type="number"
          />
          <Field
            label="Harga jual (Rp)"
            name="sell"
            value={p?.sell ?? 0}
            type="number"
          />
          <Field
            label="Stok awal"
            name="stock"
            value={p?.stock ?? 0}
            type="number"
            readOnly={!!p}
          />
        </div>
      </DialogForm>
    );
  if (kind === "adjust")
    return (
      <DialogForm
        title={"Koreksi stok · " + p?.name}
        submit="Simpan"
        close={close}
        onSubmit={save("adjust", { id: p?.id })}
      >
        <div className="formgrid">
          <Field
            label="Stok hasil hitung"
            name="stock"
            value={p?.stock}
            type="number"
            full
          />
          <Field label="Alasan penyesuaian" name="reason" full />
        </div>
      </DialogForm>
    );
  if (kind === "archive")
    return (
      <DialogForm
        title="Arsipkan barang"
        submit="Arsipkan"
        close={close}
        onSubmit={save("archive", { id: p?.id })}
      >
        <p>Barang akan dihapus dari katalog aktif. Riwayat tetap tersimpan.</p>
      </DialogForm>
    );
  return <CashForm close={close} save={save("cash")} />;
}
function CashForm({
  close,
  save,
}: {
  close: () => void;
  save: (d: FormData) => Promise<void>;
}) {
  const [type, setType] = useState("IN");
  const now = new Date(),
    local = new Date(+now - now.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 16);
  return (
    <DialogForm
      title="Catat arus kas"
      submit="Simpan"
      close={close}
      onSubmit={save}
    >
      <div className="formgrid">
        <label className="field">
          Jenis
          <select
            name="type"
            value={type}
            onChange={(e) => setType(e.target.value)}
          >
            <option value="IN">Masuk</option>
            <option value="OUT">Keluar</option>
          </select>
        </label>
        <label className="field">
          Kategori
          <select name="category">
            <option>{type === "IN" ? "Modal" : "Operasional"}</option>
            <option>Lainnya</option>
          </select>
        </label>
        <Field label="Nominal (Rp)" name="amount" type="number" />
        <Payment />
        <Field
          label="Tanggal dan waktu"
          name="created"
          type="datetime-local"
          value={local}
          full
        />
        <Field label="Catatan" name="note" full />
      </div>
    </DialogForm>
  );
}
