import { useLayoutEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";
import { Icon } from "./icons";
import type { Product, Transaction, StockLog } from "./types";

export const rupiah = (n: number) => "Rp " + n.toLocaleString("id-ID");
export const dateText = (d: string) =>
  new Date(d).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
export const isLow = (p: Product) => p.stock <= p.min;
export function Toast({ message }: { message: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (
      !ref.current ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const tween = gsap.fromTo(
      ref.current,
      { opacity: 0, y: 6 },
      {
        opacity: 1,
        y: 0,
        duration: 0.24,
        ease: "power2.out",
        clearProps: "opacity,transform",
      },
    );
    return () => {
      tween.revert();
    };
  }, [message]);
  return (
    <div ref={ref} id="toast" role="status" style={{ display: "block" }}>
      {message}
    </div>
  );
}
export function useMotion<T extends HTMLElement>(
  key: unknown,
  kind: "page" | "modal",
) {
  const ref = useRef<T>(null);
  useLayoutEffect(() => {
    if (
      !ref.current ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const context = gsap.context(() => {
      gsap.fromTo(
        ref.current,
        { opacity: 0, y: kind === "page" ? 8 : 10 },
        {
          opacity: 1,
          y: 0,
          duration: kind === "page" ? 0.36 : 0.30,
          ease: "power2.out",
          clearProps: "opacity,transform",
        },
      );
    }, ref);
    return () => context.revert();
  }, [key, kind]);
  return ref;
}
export function Heading({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <div className="heading">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {children}
    </div>
  );
}
export function Button({
  children,
  icon = "plus",
  onClick,
  secondary = false,
}: {
  children: ReactNode;
  icon?: string;
  onClick: () => void;
  secondary?: boolean;
}) {
  return (
    <button className={secondary ? "secondary" : "primary"} onClick={onClick}>
      <Icon name={icon} />
      {children}
    </button>
  );
}
export function Pill({ product: p }: { product: Product }) {
  return (
    <span
      className={"pill " + (p.stock === 0 ? "empty" : isLow(p) ? "low" : "")}
    >
      {p.stock === 0 ? "Habis" : isLow(p) ? "Menipis" : "Aman"}
    </span>
  );
}
export function ProductTable({
  products,
  onEdit,
  onAdjust,
  onArchive,
}: {
  products: Product[];
  onEdit?: (p: Product) => void;
  onAdjust?: (p: Product) => void;
  onArchive?: (p: Product) => void;
}) {
  const full = !!onEdit;
  return (
    <div className="tablewrap">
      <table>
        <thead>
          <tr>
            <th>Nama barang</th>
            <th>Kategori</th>
            <th>Stok</th>
            <th>Status</th>
            {full && (
              <>
                <th>Harga jual</th>
                <th>Aksi</th>
              </>
            )}
          </tr>
        </thead>
        <tbody>
          {products.map((p) => (
            <tr key={p.id}>
              <td>
                <div className="productcell">
                  <span className="producticon">
                    <Icon name={p.category === "Minuman" ? "coffee" : "box"} />
                  </span>
                  {p.name}
                </div>
              </td>
              <td className="muted">{p.category}</td>
              <td>
                {p.stock} {p.unit}
              </td>
              <td>
                <Pill product={p} />
              </td>
              {full && (
                <>
                  <td>{rupiah(p.sell)}</td>
                  <td>
                    <div className="actions">
                      <button className="smallbtn" onClick={() => onEdit?.(p)}>
                        Ubah
                      </button>
                      <button
                        className="smallbtn"
                        onClick={() => onAdjust?.(p)}
                      >
                        Koreksi
                      </button>
                      <button
                        className="smallbtn"
                        onClick={() => onArchive?.(p)}
                      >
                        Arsip
                      </button>
                    </div>
                  </td>
                </>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      {!products.length && <div className="emptymsg">Belum ada barang.</div>}
    </div>
  );
}
export function CashTable({ rows }: { rows: Transaction[] }) {
  return (
    <div className="tablewrap">
      <table>
        <thead>
          <tr>
            <th>Tanggal</th>
            <th>Kategori</th>
            <th>Metode</th>
            <th>Catatan</th>
            <th>Nominal</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((t) => (
            <tr key={t.id}>
              <td>{dateText(t.created)}</td>
              <td>{t.category}</td>
              <td>{t.payment}</td>
              <td>{t.note || "—"}</td>
              <td className={t.type === "IN" ? "positive" : "negative"}>
                {t.type === "IN" ? "+ " : "− "}
                {rupiah(t.amount)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && <div className="emptymsg">Belum ada transaksi.</div>}
    </div>
  );
}
export function LogTable({ rows }: { rows: StockLog[] }) {
  return (
    <div className="tablewrap">
      <table>
        <thead>
          <tr>
            <th>Waktu</th>
            <th>Barang</th>
            <th>Jenis</th>
            <th>Perubahan</th>
            <th>Catatan</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((l) => (
            <tr key={l.id}>
              <td>{dateText(l.created)}</td>
              <td>{l.name}</td>
              <td>{l.type}</td>
              <td>{l.qty}</td>
              <td>{l.note}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && (
        <div className="emptymsg">Belum ada pergerakan stok.</div>
      )}
    </div>
  );
}
export function Panel({
  title,
  subtitle,
  action,
  children,
  gap = false,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children?: ReactNode;
  gap?: boolean;
}) {
  return (
    <section className={"panel" + (gap ? " sectiongap" : "")}>
      <div className="panelhead">
        <div>
          <h2>{title}</h2>
          {subtitle && <p className="sub">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
export function Metrics({ rows }: { rows: Transaction[] }) {
  const income = rows
    .filter((t) => t.type === "IN")
    .reduce((s, t) => s + t.amount, 0);
  const out = rows
    .filter((t) => t.type === "OUT")
    .reduce((s, t) => s + t.amount, 0);
  return (
    <div className="metrics">
      {[
        ["Pemasukan", income, "Total uang masuk", "down", ""],
        ["Pengeluaran", out, "Total uang keluar", "up", "out"],
        [
          "Saldo Bersih",
          income - out,
          "Selisih pemasukan dan pengeluaran",
          "wallet",
          "",
        ],
      ].map(([label, value, foot, icon, cls]) => (
        <div key={label} className={"metric " + cls}>
          <div className="metrichead">
            {label}
            <span className="metricicon">
              <Icon name={String(icon)} />
            </span>
          </div>
          <div className="metricvalue">{rupiah(Number(value))}</div>
          <div className="metricfoot">{foot}</div>
        </div>
      ))}
    </div>
  );
}
export function Chart({
  rows,
  start,
  end,
}: {
  rows: Transaction[];
  start: Date;
  end: Date;
}) {
  const span = Math.max(1, Math.ceil((+end - +start) / 86400000)),
    count = Math.min(span, 7);
  const data = Array.from({ length: count }, (_, i) => {
    const a = +start + ((+end - +start) * i) / count,
      b = +start + ((+end - +start) * (i + 1)) / count;
    const r = rows.filter(
      (t) => +new Date(t.created) >= a && +new Date(t.created) < b,
    );
    return {
      label:
        span === 1
          ? "Hari ini"
          : new Date(a).toLocaleDateString("id-ID", {
              day: "numeric",
              month: "short",
            }),
      income: r
        .filter((t) => t.type === "IN")
        .reduce((s, t) => s + t.amount, 0),
      out: r.filter((t) => t.type === "OUT").reduce((s, t) => s + t.amount, 0),
    };
  });
  const ceiling =
    Math.ceil(
      Math.max(100000, ...data.flatMap((d) => [d.income, d.out])) / 100000,
    ) * 100000;
  const y = (v: number) => 165 - (v / ceiling) * 145,
    w = Math.min(22, 110 / count);
  return (
    <div className="chart">
      <svg
        viewBox="0 0 480 200"
        role="img"
        aria-label="Grafik pemasukan dan pengeluaran"
      >
        {Array.from({ length: 5 }, (_, j) => {
          const v = (ceiling * j) / 4;
          return (
            <g key={j}>
              <line
                x1="55"
                x2="475"
                y1={y(v)}
                y2={y(v)}
                stroke="#e5ebe3"
                strokeDasharray="3 4"
              />
              <text
                x="46"
                y={y(v) + 4}
                textAnchor="end"
                fill="#75857b"
                fontSize="10"
              >
                {v === 0 ? "0" : Math.round(v / 1000) + " rb"}
              </text>
            </g>
          );
        })}
        {data.map((d, i) => {
          const x = 55 + ((i + 0.5) * 425) / count;
          return (
            <g key={i}>
              <rect
                x={x - w - 2}
                y={y(d.income)}
                width={w}
                height={165 - y(d.income)}
                rx="4"
                fill="#344bff"
              />
              <rect
                x={x + 2}
                y={y(d.out)}
                width={w}
                height={165 - y(d.out)}
                rx="4"
                fill="#f32636"
              />
              <text
                x={x}
                y="186"
                textAnchor="middle"
                fill="#687b70"
                fontSize="10"
              >
                {d.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
