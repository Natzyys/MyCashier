import type { ReactNode } from "react";
import { Chart, isLow, Panel, ProductTable, rupiah } from "./components";
import { Icon } from "./icons";
import type { Page, Period, Product, StoreState, Transaction } from "./types";

const periods: Period[] = [
  "Hari ini",
  "7 hari terakhir",
  "Minggu ini",
  "Bulan ini",
  "Kustom",
];
function Gauge({ products }: { products: Product[] }) {
  const total = products.length,
    safe = products.filter((p) => !isLow(p)).length;
  const low = products.filter((p) => p.stock > 0 && isLow(p)).length,
    out = products.filter((p) => p.stock === 0).length;
  const point = (fraction: number) => {
    const a = Math.PI + fraction * Math.PI;
    return [120 + 90 * Math.cos(a), 108 + 90 * Math.sin(a)];
  };
  const arc = (a: number, b: number) => {
    const [x, y] = point(a),
      [u, v] = point(b);
    return `M ${x} ${y} A 90 90 0 0 1 ${u} ${v}`;
  };
  const segments = [
    { label: "Aman", n: safe, color: "#29c96b" },
    { label: "Menipis", n: low, color: "#344bff" },
    { label: "Habis", n: out, color: "#f32636" },
  ];
  let cursor = 0;
  return (
    <div className="gauge">
      <svg viewBox="0 0 240 122" role="img" aria-label="Distribusi status stok">
        <path
          d={arc(0, 1)}
          stroke="#e5e3e8"
          strokeWidth="24"
          strokeLinecap="round"
          fill="none"
        />
        {segments.map((s) => {
          const a = cursor;
          cursor += total ? s.n / total : 0;
          return (
            s.n > 0 && (
              <path
                key={s.label}
                d={arc(a + 0.012, Math.max(a + 0.013, cursor - 0.012))}
                stroke={s.color}
                strokeWidth="24"
                strokeLinecap="round"
                fill="none"
              />
            )
          );
        })}
        <text
          x="120"
          y="99"
          textAnchor="middle"
          fill="#171620"
          fontSize="22"
          fontWeight="700"
        >
          {total}
        </text>
        <text x="120" y="115" textAnchor="middle" fill="#73717b" fontSize="10">
          barang
        </text>
      </svg>
      <div className="gaugelegend">
        {segments.map((s) => (
          <div key={s.label}>
            <span>
              <i style={{ background: s.color }} />
              {s.label}
            </span>
            <b>{total ? Math.round((s.n / total) * 100) : 0}%</b>
          </div>
        ))}
      </div>
    </div>
  );
}
export function Dashboard({
  state,
  rows,
  start,
  end,
  period,
  setPeriod,
  customFilters,
  alerts,
  go,
  sale,
}: {
  state: StoreState;
  rows: Transaction[];
  start: Date;
  end: Date;
  period: Period;
  setPeriod: (p: Period) => void;
  customFilters: ReactNode;
  alerts: ReactNode;
  go: (p: Page) => void;
  sale: () => void;
}) {
  const income = rows
    .filter((t) => t.type === "IN")
    .reduce((s, t) => s + t.amount, 0);
  const out = rows
    .filter((t) => t.type === "OUT")
    .reduce((s, t) => s + t.amount, 0);
  const total = state.products.length,
    safe = state.products.filter((p) => !isLow(p)).length,
    low = total - safe;
  const stats = [
    {
      label: "Pemasukan",
      value: rupiah(income),
      icon: "down",
      color: "purple",
    },
    { label: "Pengeluaran", value: rupiah(out), icon: "up", color: "mint" },
    {
      label: "Saldo bersih",
      value: rupiah(income - out),
      icon: "wallet",
      color: "blue",
    },
    {
      label: "Barang terdaftar",
      value: String(total),
      icon: "box",
      color: "rose",
    },
  ];
  return (
    <div className="dashboard">
      <div className="overviewstats">
        {stats.map((s) => (
          <div className="overviewstat" key={s.label}>
            <span className={"staticon " + s.color}>
              <Icon name={s.icon} />
            </span>
            <div>
              <strong>{s.value}</strong>
              <small>{s.label}</small>
            </div>
          </div>
        ))}
      </div>
      <div className="overviewheading">
        <div>
          <h1>Ringkasan usaha</h1>
          <p>Pantau keuangan dan persediaan usaha Anda.</p>
        </div>
        <button className="primary" onClick={sale}>
          <Icon name="plus" />
          Transaksi baru
        </button>
      </div>
      {period === "Kustom" && customFilters}
      <div className="overviewgrid">
        <Panel
          title="Arus kas dari waktu ke waktu"
          action={
            <select
              className="periodselect"
              aria-label="Periode arus kas"
              value={period}
              onChange={(e) => setPeriod(e.target.value as Period)}
            >
              {periods.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          }
        >
          <div className="legend">
            <span>
              <i />
              Pemasukan
            </span>
            <span>
              <i />
              Pengeluaran
            </span>
          </div>
          <Chart rows={rows} start={start} end={end} />
        </Panel>
        <Panel title="Kondisi stok">
          <Gauge products={state.products} />
          <button className="panelwide" onClick={() => go("Barang")}>
            Lihat barang <Icon name="right" />
          </button>
        </Panel>
      </div>
      <div className="overviewbottom">
        <Panel
          title="Ringkasan persediaan"
          action={<span className="attentionbadge">{low} perlu restock</span>}
        >
          <div className="stocksummary">
            <div className="stocktotal">
              <strong>{total ? Math.round((safe / total) * 100) : 0}%</strong>
              <span>Barang dengan stok aman</span>
            </div>
            {[
              { label: "Barang aman", n: safe, color: "green" },
              { label: "Perlu restock", n: low, color: "blue" },
            ].map((s) => (
              <div className="progressrow" key={s.label}>
                <div>
                  <b>{s.label}</b>
                  <span>
                    {s.n} / {total} barang
                  </span>
                </div>
                <div className="progress">
                  <i
                    className={s.color}
                    style={{ width: (total ? (s.n / total) * 100 : 0) + "%" }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Panel>
        <Panel
          title="Perlu perhatian"
          action={
            <button className="textlink" onClick={() => go("Notifikasi")}>
              Semua <Icon name="right" />
            </button>
          }
        >
          {alerts}
        </Panel>
      </div>
      <Panel
        title="Ringkasan barang"
        gap
        action={
          <button className="smallbtn" onClick={() => go("Barang")}>
            Lihat semua <Icon name="right" />
          </button>
        }
      >
        <ProductTable products={state.products.slice(0, 5)} />
      </Panel>
    </div>
  );
}
