import { createRoot } from "react-dom/client";
import { useEffect, useMemo, useState } from "react";
import gsap from "gsap";
import { Icon } from "./icons";
import {
  Button,
  CashTable,
  Chart,
  dateText,
  Heading,
  isLow,
  LogTable,
  Metrics,
  Panel,
  ProductTable,
  Toast,
  useMotion,
} from "./components";
import { Forms, type Dialog } from "./forms";
import { Dashboard } from "./dashboard";
import { CoffeePOS } from "./pos";
import { browserAction, browserState } from "./browser-store";
import type { Action, Page, Period, Product, StoreState } from "./types";
import "./styles.css";
import "./theme.css";

const nav: [Page, string][] = [
  ["Dashboard", "home"],
  ["Barang", "box"],
  ["Kasir POS", "cart"],
  ["Restock", "refill"],
  ["Keuangan", "wallet"],
  ["Notifikasi", "bell"],
  ["Laporan", "file"],
];
const periods: Period[] = [
  "Hari ini",
  "7 hari terakhir",
  "Minggu ini",
  "Bulan ini",
  "Kustom",
];
const empty: StoreState = {
  products: [],
  transactions: [],
  logs: [],
  notifications: [],
};
function dates(period: Period, from: string, to: string): [Date, Date] {
  const now = new Date(),
    start = new Date(now.getFullYear(), now.getMonth(), now.getDate()),
    end = new Date(start);
  end.setDate(end.getDate() + 1);
  if (period === "7 hari terakhir") start.setDate(start.getDate() - 6);
  if (period === "Minggu ini")
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  if (period === "Bulan ini") start.setDate(1);
  if (period === "Kustom" && from && to) {
    const a = new Date(from + "T00:00:00"),
      b = new Date(to + "T00:00:00");
    b.setDate(b.getDate() + 1);
    if (a < b) return [a, b];
  }
  return [start, end];
}
function download(name: string, rows: (string | number)[][]) {
  const csv = rows
    .map((r) =>
      r.map((v) => '"' + String(v).replace(/"/g, '""') + '"').join(","),
    )
    .join("\r\n");
  const url = URL.createObjectURL(
    new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = "mycashier-" + name + ".csv";
  a.click();
  URL.revokeObjectURL(url);
}
function App() {
  const [state, setState] = useState<StoreState>(empty),
    [page, setPage] = useState<Page>("Dashboard");
  const [period, setPeriod] = useState<Period>("7 hari terakhir"),
    [from, setFrom] = useState(""),
    [to, setTo] = useState("");
  const [dialog, setDialog] = useState<Dialog | null>(null),
    [menu, setMenu] = useState(false),
    [search, setSearch] = useState(""),
    [globalSearch, setGlobalSearch] = useState("");
  const [type, setType] = useState(""),
    [category, setCategory] = useState(""),
    [payment, setPayment] = useState("");
  const [message, setMessage] = useState(""),
    [error, setError] = useState(""),
    [permission, setPermission] = useState(
      typeof Notification !== "undefined" ? Notification.permission : "denied",
    );
  const ref = useMotion<HTMLDivElement>(page, "page");
  const load = () => {
    if (__BROWSER_STORAGE__) {
      try { setState(browserState()); } catch { setError("Gagal memuat data browser"); }
      return Promise.resolve();
    }
    return fetch("/api/state")
      .then((r) => {
        if (!r.ok) throw new Error("Gagal memuat data");
        return r.json();
      })
      .then(setState)
      .catch((e) => setError(e.message));
  };
  useEffect(() => {
    void load();
  }, []);
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(""), 2800);
    return () => clearTimeout(timer);
  }, [message]);
  const act: Action = async (action, data) => {
    if (__BROWSER_STORAGE__) {
      setState(browserAction(action, data));
      setMessage("Data berhasil disimpan");
      return;
    }
    const r = await fetch("/api/action", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, data }),
    });
    const result = await r.json();
    if (!r.ok) throw new Error(result.error || "Gagal menyimpan");
    setState(result);
    setMessage("Data berhasil disimpan");
  };
  const [start, end] = dates(period, from, to);
  const rows = useMemo(
    () =>
      state.transactions.filter(
        (t) => +new Date(t.created) >= +start && +new Date(t.created) < +end,
      ),
    [state, start.getTime(), end.getTime()],
  );
  const lows = state.products.filter(isLow);
  const go = (p: Page) => {
    setPage(p);
    setMenu(false);
    setSearch("");
  };
  const open = (kind: Dialog["kind"], product?: Product) =>
    setDialog({ kind, product });
  const close = () => {
    const backdrop = document.querySelector(".modalback");
    if (
      !backdrop ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setDialog(null);
      return;
    }
    gsap.killTweensOf(backdrop);
    gsap.to(backdrop, {
      opacity: 0,
      duration: 0.24,
      ease: "power1.in",
      onComplete: () => setDialog(null),
    });
  };
  useEffect(() => {
    if (!dialog) return;
    const handle = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, [dialog]);
  const actionButton = (
    label: string,
    kind: Dialog["kind"],
    icon = "plus",
    secondary = false,
  ) => (
    <Button icon={icon} secondary={secondary} onClick={() => open(kind)}>
      {label}
    </Button>
  );
  const filters = (
    <div className="filters">
      <span className="filterlabel">Periode</span>
      {periods.map((p) => (
        <button
          key={p}
          className={"chip" + (p === period ? " active" : "")}
          onClick={() => setPeriod(p)}
        >
          {p}
        </button>
      ))}
      {period === "Kustom" && (
        <>
          <input
            className="search"
            type="date"
            aria-label="Tanggal mulai"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
          <input
            className="search"
            type="date"
            aria-label="Tanggal akhir"
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </>
      )}
    </div>
  );
  const alerts = (
    <div className="alerts">
      {lows.length ? (
        lows.map((p) => (
          <div className="alertrow" key={p.id}>
            <span className={"alerticon" + (p.stock === 0 ? " red" : "")}>
              <Icon name="alert" />
            </span>
            <div className="alerttext">
              <b>{p.name}</b>
              <small>
                {p.stock === 0
                  ? "Stok habis"
                  : "Sisa " + p.stock + " " + p.unit}
              </small>
            </div>
            <button
              className="arrowbtn"
              aria-label={"Restock " + p.name}
              onClick={() => open("restock", p)}
            >
              <Icon name="right" />
            </button>
          </div>
        ))
      ) : (
        <div className="emptymsg">Semua stok aman.</div>
      )}
    </div>
  );
  const exportCash = () =>
    download("cash", [
      ["Tanggal", "Jenis", "Kategori", "Nominal", "Metode", "Catatan"],
      ...rows.map((t) => [
        t.created,
        t.type,
        t.category,
        t.amount,
        t.payment,
        t.note,
      ]),
    ]);
  const exportStock = () =>
    download("stock", [
      [
        "Nama",
        "SKU",
        "Kategori",
        "Satuan",
        "Harga beli",
        "Harga jual",
        "Stok",
        "Minimum",
      ],
      ...state.products.map((p) => [
        p.name,
        p.sku,
        p.category,
        p.unit,
        p.buy,
        p.sell,
        p.stock,
        p.min,
      ]),
    ]);
  const exportLogs = () =>
    download("logs", [
      ["Tanggal", "Barang", "Jenis", "Perubahan", "Catatan"],
      ...state.logs.map((l) => [l.created, l.name, l.type, l.qty, l.note]),
    ]);
  const csvButton = (fn: () => void) => (
    <button className="smallbtn" onClick={fn}>
      <Icon name="download" />
      CSV
    </button>
  );
  const enableNotifications = async () => {
    if (typeof Notification === "undefined") return;
    const p = await Notification.requestPermission();
    setPermission(p);
    if (p !== "granted") setMessage("Pengingat belum diaktifkan");
  };
  useEffect(() => {
    if (permission !== "granted" || !lows.length) return;
    const today = new Date().toLocaleDateString("sv-SE");
    if (localStorage.getItem("mycashier-reminder") === today) return;
    try {
      new Notification("MyCashier · Pengingat stok", {
        body: lows.length + " barang perlu restock.",
      });
      localStorage.setItem("mycashier-reminder", today);
    } catch {}
  }, [permission, lows.length]);
  let content;
  switch (page) {
    case "Dashboard":
      content = <Dashboard state={state} rows={rows} start={start} end={end} period={period} setPeriod={setPeriod}
        customFilters={filters} alerts={alerts} go={go} sale={()=>go("Kasir POS")} />;
      break;
    case "Barang":
      content = (
        <>
          <Heading
            eyebrow=""
            title="Barang"
            description="Kelola katalog dan batas minimum persediaan."
          >
            {actionButton("Tambah barang", "product")}
          </Heading>
          <Panel
            title="Katalog barang"
            action={
              <input
                className="search"
                placeholder="Cari nama barang…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            }
          >
            <ProductTable
              products={state.products.filter((p) =>
                p.name.toLowerCase().includes(search.toLowerCase()),
              )}
              onEdit={(p) => open("product", p)}
              onAdjust={(p) => open("adjust", p)}
              onArchive={(p) => open("archive", p)}
            />
          </Panel>
        </>
      );
      break;
    case "Kasir POS":
      content = <CoffeePOS products={state.products.filter(p=>p.for_sale!==0)} act={act} />;
      break;
    case "Restock":
      content = (
        <>
          <Heading
            eyebrow=""
            title="Restock"
            description="Catat barang masuk dan pengeluaran pembelian."
          >
            {actionButton("Restock barang", "restock")}
          </Heading>
          <Panel title="Riwayat restock">
            <LogTable rows={state.logs.filter((l) => l.type === "RESTOCK")} />
          </Panel>
        </>
      );
      break;
    case "Keuangan":
      content = (
        <>
          <Heading
            eyebrow=""
            title="Keuangan"
            description="Catat dan tinjau pemasukan serta pengeluaran."
          >
            {actionButton("Catat kas", "cash")}
          </Heading>
          {filters}
          <Metrics rows={rows} />
          <Panel title="Riwayat transaksi">
            <div className="filters" style={{ padding: "0 20px" }}>
              {[
                [
                  type,
                  setType,
                  [
                    ["IN", "Masuk"],
                    ["OUT", "Keluar"],
                  ],
                  "Semua jenis",
                ],
                [
                  category,
                  setCategory,
                  [...new Set(state.transactions.map((t) => t.category))].map(
                    (c) => [c, c],
                  ),
                  "Semua kategori",
                ],
                [
                  payment,
                  setPayment,
                  [
                    ["Tunai", "Tunai"],
                    ["QRIS/Transfer", "QRIS/Transfer"],
                  ],
                  "Semua metode",
                ],
              ].map(([v, set, opts, label], i) => {
                const change = set as (s: string) => void;
                return (
                  <select
                    key={i}
                    className="search"
                    value={v as string}
                    onChange={(e) => change(e.target.value)}
                  >
                    <option value="">{label as string}</option>
                    {(opts as string[][]).map(([k, l]) => (
                      <option key={k} value={k}>
                        {l}
                      </option>
                    ))}
                  </select>
                );
              })}
            </div>
            <CashTable
              rows={rows.filter(
                (t) =>
                  (!type || t.type === type) &&
                  (!category || t.category === category) &&
                  (!payment || t.payment === payment),
              )}
            />
          </Panel>
        </>
      );
      break;
    case "Notifikasi":
      content = (
        <>
          <Heading
            eyebrow=""
            title="Notifikasi"
            description="Peringatan stok berdasarkan batas minimum barang."
          >
            {permission !== "granted" &&
              typeof Notification !== "undefined" && (
                <Button
                  icon="bell"
                  secondary
                  onClick={() => void enableNotifications()}
                >
                  Aktifkan pengingat
                </Button>
              )}
          </Heading>
          <Panel title="Stok perlu perhatian">{alerts}</Panel>
          <Panel title="Riwayat peringatan" gap>
            {state.notifications.map((n) => (
              <div
                key={n.id}
                className="alertrow"
                style={{ padding: "12px 20px" }}
              >
                <span className="alerticon">
                  <Icon name="bell" />
                </span>
                <div className="alerttext">
                  <b>{n.message}</b>
                  <small>{dateText(n.created)}</small>
                </div>
              </div>
            ))}
          </Panel>
        </>
      );
      break;
    case "Laporan":
      content = (
        <>
          <Heading
            eyebrow=""
            title="Laporan"
            description="Unduh data arus kas dan persediaan dalam format CSV."
          >
            <Button secondary icon="file" onClick={() => window.print()}>
              Cetak / PDF
            </Button>
          </Heading>
          {filters}
          <Panel
            title="Arus kas"
            subtitle="Transaksi sesuai periode terpilih"
            action={csvButton(exportCash)}
          >
            <CashTable rows={rows} />
          </Panel>
          <Panel title="Rekap stok" gap action={csvButton(exportStock)}>
            <ProductTable products={state.products} />
          </Panel>
          <Panel title="Pergerakan stok" gap action={csvButton(exportLogs)}>
            <LogTable rows={state.logs} />
          </Panel>
        </>
      );
      break;
  }
  return (
    <div className="shell">
      <aside className={"sidebar" + (menu ? " open" : "")}>
        <div className="brand">
          <div className="brandmark">
            <Icon name="store" />
          </div>
          <div>
            <div className="brandname">MyCashier</div>
            {/* <small>Coffee Shop</small> */}
          </div>
        </div>
        <div className="workspacecard"><Icon name="store" /><span>Ruang Usaha</span></div>
        <div className="navlabel"></div>
        <nav className="nav">
          {nav.map(([p, i]) => (
            <button
              key={p}
              className={page === p ? "active" : ""}
              onClick={() => go(p)}
            >
              <Icon name={i} />
              {p}
              {["Barang", "Notifikasi"].includes(p) && lows.length > 0 && (
                <span className="count">{lows.length}</span>
              )}
            </button>
          ))}
        </nav>
        <div className="sidebottom">
          <div className="avatar">PU</div>
          <div>
            <strong>Pemilik Usaha</strong>
            <small>Ruang kerja lokal</small>
          </div>
        </div>
      </aside>
      <main className="main">
        <header className="topbar">
          <div className="crumb">
            <button
              className="iconbtn mobilemenu"
              aria-label="Menu"
              onClick={() => setMenu(!menu)}
            >
              <Icon name="menu" />
            </button>
            <span>Ruang Usaha</span>
            <Icon name="right" />
            <b>{page}</b>
          </div>
          <div className="topright">
            <form className="globalsearch" onSubmit={e=>{e.preventDefault();setPage("Barang");setSearch(globalSearch);setMenu(false);}}>
              <Icon name="search" /><input aria-label="Cari barang" placeholder="Cari barang" value={globalSearch} onChange={e=>setGlobalSearch(e.target.value)} />
            </form>
            <span className="topdate">
              <Icon name="calendar" />
              {new Date().toLocaleDateString("id-ID", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </span>
            <button
              className="iconbtn"
              aria-label="Notifikasi"
              onClick={() => go("Notifikasi")}
            >
              <Icon name="bell" />
              {lows.length > 0 && <i className="dot" />}
            </button>
          </div>
        </header>
        <div className="content" ref={ref}>
          {__BROWSER_STORAGE__ && <div className="demobanner">Mode demo · Data tersimpan di browser ini.</div>}
          {error ? (
            <div className="error">
              {error}{" "}
              <button
                onClick={() => {
                  setError("");
                  void load();
                }}
              >
                Coba lagi
              </button>
            </div>
          ) : (
            content
          )}
        </div>
      </main>
      {dialog && (
        <Forms
          key={dialog.kind + String(dialog.product?.id)}
          dialog={dialog}
          products={state.products}
          act={act}
          close={close}
        />
      )}
      {message && <Toast message={message} />}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
