const paths = {
  store: "M3 9l2-6h14l2 6M4 9v12h16V9M2 9h20M9 21v-7h6v7",
  home: "M3 10l9-7 9 7v10H3zM9 20v-7h6v7",
  box: "M12 3l9 5-9 5-9-5zM3 8v9l9 5 9-5V8M12 13v9",
  wallet:
    "M20 8V5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h15V9H5a2 2 0 0 1 0-4M20 13h-5v4h5",
  cart: "M3 4h2l3 12h11l3-9H6M9 20h.01M18 20h.01",
  refill: "M20 7v5h-5M4 17v-5h5M5 9a8 8 0 0 1 14-3l1 3M4 15l1 3a8 8 0 0 0 14-3",
  bell: "M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4",
  file: "M6 3h8l5 5v13H6zM14 3v6h5M9 13h7M9 17h7",
  down: "M12 4v15m-6-6 6 6 6-6",
  up: "M12 20V5m-6 6 6-6 6 6",
  trend: "M3 17l6-6 4 4 8-10M15 5h6v6",
  calendar: "M4 6h16v15H4zM8 3v6M16 3v6M4 11h16",
  alert: "M12 3 2 21h20zM12 9v5m0 3h.01",
  right: "M9 6l6 6-6 6",
  plus: "M12 5v14M5 12h14",
  menu: "M3 6h18M3 12h18M3 18h18",
  close: "M6 6l12 12M18 6 6 18",
  download: "M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4",
  coffee:
    "M4 8h13v8a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4zM17 9h2a3 3 0 0 1 0 6h-2M7 3v2m5-2v2",
  edit: "M4 20l4-1L20 7l-4-4L4 15zM13 6l4 4",
};
const icon = (key) =>
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' +
  (paths[key] || paths.box) +
  '"/></svg>';
const esc = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const rupiah = (n) => "Rp " + Number(n || 0).toLocaleString("id-ID");
const dateText = (d) =>
  new Date(d).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
const navs = [
  ["Dashboard", "home"],
  ["Barang", "box"],
  ["Kasir POS", "cart"],
  ["Restock", "refill"],
  ["Keuangan", "wallet"],
  ["Notifikasi", "bell"],
  ["Laporan", "file"],
];
let state = { products: [], transactions: [], logs: [], notifications: [] },
  page = "Dashboard",
  period = "7 hari terakhir",
  customStart = "",
  customEnd = "",
  menu = false,
  search = "",
  filterType = "",
  filterCategory = "",
  filterPayment = "";
const app = document.querySelector("#app"),
  overlay = document.querySelector("#overlay");
const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
const motion = () => (motionPreference.matches ? null : window.gsap);
let displayedPage = null;
function enterContent() {
  const gsap = motion();
  if (!gsap) return;
  gsap.fromTo(
    app.querySelectorAll(".content > *"),
    { opacity: 0, y: 8 },
    { opacity: 1, y: 0, duration: 0.24, ease: "power2.out", clearProps: "opacity,transform" },
  );
}
function enterModal() {
  const gsap = motion();
  if (!gsap) return;
  gsap.fromTo(overlay.querySelector(".modalback"), { opacity: 0 }, {
    opacity: 1, duration: 0.2, ease: "power1.out", clearProps: "opacity",
  });
  gsap.fromTo(overlay.querySelector(".modal"), { y: 10, scale: 0.98 }, {
    y: 0, scale: 1, duration: 0.22, ease: "power2.out", clearProps: "transform",
  });
}
function closeModal() {
  const backdrop = overlay.querySelector(".modalback");
  const gsap = motion();
  if (!backdrop || !gsap) {
    overlay.innerHTML = "";
    return;
  }
  gsap.killTweensOf(backdrop);
  gsap.to(backdrop, {
    opacity: 0, duration: 0.16, ease: "power1.in",
    onComplete: () => { if (backdrop.isConnected) overlay.innerHTML = ""; },
  });
}
const lowProducts = () => state.products.filter((p) => p.stock <= p.min);
const status = (p) => (p.stock === 0 ? "empty" : p.stock <= p.min ? "low" : "");
const statusLabel = (p) =>
  p.stock === 0 ? "Habis" : p.stock <= p.min ? "Menipis" : "Aman";
const pill = (p) =>
  '<span class="pill ' + status(p) + '">' + statusLabel(p) + "</span>";
function startOf(d) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}
function range() {
  const now = new Date(),
    end = startOf(now);
  end.setDate(end.getDate() + 1);
  let start = startOf(now);
  if (period === "7 hari terakhir") start.setDate(start.getDate() - 6);
  if (period === "Minggu ini")
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  if (period === "Bulan ini")
    start = new Date(now.getFullYear(), now.getMonth(), 1);
  if (period === "Kustom" && customStart && customEnd)
    return [
      new Date(customStart + "T00:00:00"),
      new Date(
        new Date(customEnd + "T00:00:00").setDate(
          new Date(customEnd + "T00:00:00").getDate() + 1,
        ),
      ),
    ];
  return [start, end];
}
function records() {
  const [a, b] = range();
  return state.transactions.filter(
    (t) => new Date(t.created) >= a && new Date(t.created) < b,
  );
}
function render() {
  const count = lowProducts().length;
  app.innerHTML =
    '<div class="shell"><aside class="sidebar ' +
    (menu ? "open" : "") +
    '"><div class="brand"><div class="brandmark">' +
    icon("store") +
    '</div><div><div class="brandname">MyCashier</div><small></small></div></div><div class="navlabel"></div><nav class="nav">' +
    navs
      .map(
        ([n, i]) =>
          '<button data-nav="' +
          n +
          '" class="' +
          (page === n ? "active" : "") +
          '">' +
          icon(i) +
          n +
          (["Notifikasi", "Barang"].includes(n) && count
            ? '<span class="count">' + count + "</span>"
            : "") +
          "</button>",
      )
      .join("") +
    '</nav><div class="sidebottom"><div class="avatar">PU</div><div><strong>Pemilik Usaha</strong><small>Ruang kerja lokal</small></div></div></aside><main class="main"><header class="topbar"><div class="crumb"><button class="iconbtn mobilemenu" data-action="menu" aria-label="Menu">' +
    icon("menu") +
    "</button><span>Ruang Usaha</span>" +
    icon("right") +
    "<b>" +
    page +
    '</b></div><div class="topright"><span class="topdate">' +
    icon("calendar") +
    new Date().toLocaleDateString("id-ID", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }) +
    '</span><button class="iconbtn" data-nav="Notifikasi" aria-label="Notifikasi">' +
    icon("bell") +
    (count ? '<i class="dot"></i>' : "") +
    '</button></div></header><div class="content">' +
    content() +
    "</div></main></div>";
  if (displayedPage !== page) {
    displayedPage = page;
    enterContent();
  }
}
function heading(k, title, desc, button = "") {
  return (
    '<div class="heading"><div><div class="eyebrow">' +
    k +
    "</div><h1>" +
    title +
    "</h1><p>" +
    desc +
    "</p></div>" +
    button +
    "</div>"
  );
}
function btn(label, action, i = "plus", cls = "primary") {
  return (
    '<button class="' +
    cls +
    '" data-action="' +
    action +
    '">' +
    icon(i) +
    label +
    "</button>"
  );
}
function filters() {
  return (
    '<div class="filters"><span class="filterlabel">Periode</span>' +
    ["Hari ini", "Minggu ini", "Bulan ini", "Kustom"]
      .map(
        (p) =>
          '<button class="chip ' +
          (period === p ? "active" : "") +
          '" data-period="' +
          p +
          '">' +
          p +
          "</button>",
      )
      .join("") +
    (period === "Kustom"
      ? '<input aria-label="Tanggal mulai" class="search" type="date" id="from" value="' +
        esc(customStart) +
        '"><input aria-label="Tanggal akhir" class="search" type="date" id="to" value="' +
        esc(customEnd) +
        '">'
      : "") +
    "</div>"
  );
}
function metric(label, value, foot, ic, cls = "") {
  return (
    '<div class="metric ' +
    cls +
    '"><div class="metrichead">' +
    label +
    '<span class="metricicon">' +
    icon(ic) +
    '</span></div><div class="metricvalue">' +
    rupiah(value) +
    '</div><div class="metricfoot">' +
    foot +
    "</div></div>"
  );
}
function metrics() {
  const r = records(),
    income = r.filter((t) => t.type === "IN").reduce((s, t) => s + t.amount, 0),
    out = r.filter((t) => t.type === "OUT").reduce((s, t) => s + t.amount, 0);
  return (
    '<div class="metrics">' +
    metric("Pemasukan", income, "Total uang masuk", "down") +
    metric("Pengeluaran", out, "Total uang keluar", "up", "out") +
    metric(
      "Saldo Bersih",
      income - out,
      "Selisih pemasukan dan pengeluaran",
      "wallet",
    ) +
    "</div>"
  );
}
function chart() {
  const [a, b] = range(),
    span = Math.max(1, Math.ceil((b - a) / 86400000)),
    buckets = Math.min(span, 7),
    rows = records();
  const data = Array.from({ length: buckets }, (_, i) => {
    const start = new Date(+a + ((b - a) * i) / buckets),
      end = +a + ((b - a) * (i + 1)) / buckets;
    const rs = rows.filter(
      (t) => +new Date(t.created) >= +start && +new Date(t.created) < end,
    );
    return {
      label:
        span === 1
          ? "Hari ini"
          : start.toLocaleDateString("id-ID", {
              day: "numeric",
              month: "short",
            }),
      in: rs.filter((t) => t.type === "IN").reduce((s, t) => s + t.amount, 0),
      out: rs.filter((t) => t.type === "OUT").reduce((s, t) => s + t.amount, 0),
    };
  });
  const max = Math.max(100000, ...data.flatMap((d) => [d.in, d.out])),
    ceiling = Math.ceil(max / 100000) * 100000;
  const x = (i) => 55 + (i + 0.5) * ((480 - 55) / buckets),
    y = (v) => 165 - (v / ceiling) * 145;
  let s =
    '<svg viewBox="0 0 480 200" role="img" aria-label="Grafik pemasukan dan pengeluaran">';
  for (let j = 0; j <= 4; j++) {
    const v = (ceiling * j) / 4,
      yy = y(v);
    s +=
      '<line x1="55" x2="475" y1="' +
      yy +
      '" y2="' +
      yy +
      '" stroke="#e5ebe3" stroke-dasharray="3 4"/><text x="46" y="' +
      (yy + 4) +
      '" text-anchor="end" fill="#75857b" font-size="10">' +
      (v === 0 ? "0" : Math.round(v / 1000) + " rb") +
      "</text>";
  }
  const w = Math.min(22, 110 / buckets);
  data.forEach((d, i) => {
    s +=
      '<rect x="' +
      (x(i) - w - 2) +
      '" y="' +
      y(d.in) +
      '" width="' +
      w +
      '" height="' +
      (165 - y(d.in)) +
      '" rx="4" fill="#278365"/><rect x="' +
      (x(i) + 2) +
      '" y="' +
      y(d.out) +
      '" width="' +
      w +
      '" height="' +
      (165 - y(d.out)) +
      '" rx="4" fill="#e4a574"/><text x="' +
      x(i) +
      '" y="186" text-anchor="middle" fill="#687b70" font-size="10">' +
      esc(d.label) +
      "</text>";
  });
  return s + "</svg>";
}
function productTable(products, full = false) {
  return (
    '<div class="tablewrap"><table><thead><tr><th>Nama barang</th><th>Kategori</th><th>Stok</th><th>Status</th>' +
    (full ? "<th>Harga jual</th><th>Aksi</th>" : "") +
    "</tr></thead><tbody>" +
    products
      .map(
        (p) =>
          '<tr><td><div class="productcell"><span class="producticon">' +
          icon(p.category === "Minuman" ? "coffee" : "box") +
          "</span>" +
          esc(p.name) +
          '</div></td><td class="muted">' +
          esc(p.category) +
          "</td><td>" +
          p.stock +
          " " +
          esc(p.unit) +
          "</td><td>" +
          pill(p) +
          "</td>" +
          (full
            ? "<td>" +
              rupiah(p.sell) +
              '</td><td><div class="actions"><button class="smallbtn" data-edit="' +
              p.id +
              '">Ubah</button><button class="smallbtn" data-adjust="' +
              p.id +
              '">Koreksi</button><button class="smallbtn" data-archive="' +
              p.id +
              '">Arsip</button></div></td>'
            : "") +
          "</tr>",
      )
      .join("") +
    "</tbody></table></div>" +
    (products.length ? "" : '<div class="emptymsg">Belum ada barang.</div>')
  );
}
function dashboard() {
  const lows = lowProducts();
  return (
    heading(
      "Ringkasan usaha",
      "Dashboard",
      "Pantau keuangan dan persediaan usaha Anda.",
      btn("Transaksi baru", "sale", "plus"),
    ) +
    filters() +
    metrics() +
    '<div class="grid"><section class="panel"><div class="panelhead"><div><h2>Arus Kas</h2><p class="sub">Perbandingan uang masuk dan keluar</p></div></div><div class="legend"><span><i></i>Pemasukan</span><span><i></i>Pengeluaran</span></div><div class="chart">' +
    chart() +
    '</div></section><section class="panel"><div class="panelhead"><div><h2>Stok Perlu Perhatian</h2><p class="sub">' +
    lows.length +
    ' barang perlu restock</p></div></div><div class="alerts">' +
    (lows.length
      ? lows
          .slice(0, 4)
          .map(
            (p) =>
              '<div class="alertrow"><span class="alerticon ' +
              (p.stock === 0 ? "red" : "") +
              '">' +
              icon("alert") +
              '</span><div class="alerttext"><b>' +
              esc(p.name) +
              "</b><small>" +
              (p.stock === 0
                ? "Stok habis"
                : "Sisa " + p.stock + " " + esc(p.unit)) +
              '</small></div><button class="arrowbtn" data-restock="' +
              p.id +
              '" aria-label="Restock ' +
              esc(p.name) +
              '">' +
              icon("right") +
              "</button></div>",
          )
          .join("")
      : '<div class="emptymsg">Semua stok aman.</div>') +
    "</div></section></div>" +
    '<section class="panel"><div class="panelhead"><div><h2>Ringkasan Barang</h2><p class="sub">Kondisi persediaan saat ini</p></div><button class="smallbtn" data-nav="Barang">Lihat semua ' +
    icon("right") +
    "</button></div>" +
    productTable(state.products.slice(0, 5)) +
    "</section>"
  );
}
function transactionTable(rows) {
  return (
    '<div class="tablewrap"><table><thead><tr><th>Tanggal</th><th>Kategori</th><th>Metode</th><th>Catatan</th><th>Nominal</th></tr></thead><tbody>' +
    rows
      .map(
        (t) =>
          "<tr><td>" +
          dateText(t.created) +
          "</td><td>" +
          esc(t.category) +
          "</td><td>" +
          esc(t.payment) +
          "</td><td>" +
          esc(t.note || "—") +
          '</td><td class="' +
          (t.type === "IN" ? "positive" : "negative") +
          '">' +
          (t.type === "IN" ? "+ " : "− ") +
          rupiah(t.amount) +
          "</td></tr>",
      )
      .join("") +
    "</tbody></table></div>" +
    (rows.length ? "" : '<div class="emptymsg">Belum ada transaksi.</div>')
  );
}
function content() {
  if (page === "Dashboard") return dashboard();
  if (page === "Barang")
    return (
      heading(
        "Inventaris",
        "Barang",
        "Kelola katalog dan batas minimum persediaan.",
        btn("Tambah barang", "product"),
      ) +
      '<section class="panel"><div class="panelhead"><h2>Katalog barang</h2><input id="search" class="search" placeholder="Cari nama barang…" value="' +
      esc(search) +
      '"></div><div id="products-table">' +
      productTable(
        state.products.filter((p) =>
          p.name.toLowerCase().includes(search.toLowerCase()),
        ),
        true,
      ) +
      "</div></section>"
    );
  if (page === "Kasir POS")
    return (
      heading(
        "Penjualan",
        "Kasir POS",
        "Pilih barang dan selesaikan penjualan.",
        btn("Penjualan baru", "sale"),
      ) +
      '<section class="panel"><div class="panelhead"><div><h2>Barang tersedia</h2><p class="sub">Pilih transaksi baru untuk mulai menjual</p></div></div>' +
      productTable(state.products.filter((p) => p.stock > 0)) +
      "</section>"
    );
  if (page === "Restock")
    return (
      heading(
        "Inventaris",
        "Restock",
        "Catat barang masuk dan pengeluaran pembelian.",
        btn("Restock barang", "restock"),
      ) +
      '<section class="panel"><div class="panelhead"><h2>Riwayat restock</h2></div>' +
      logTable(state.logs.filter((l) => l.type === "RESTOCK")) +
      "</section>"
    );
  if (page === "Keuangan") {
    const cats = [...new Set(state.transactions.map((t) => t.category))];
    const rows = records().filter(
      (t) =>
        (!filterType || t.type === filterType) &&
        (!filterCategory || t.category === filterCategory) &&
        (!filterPayment || t.payment === filterPayment),
    );
    return (
      heading(
        "Arus kas",
        "Keuangan",
        "Catat dan tinjau pemasukan serta pengeluaran.",
        btn("Catat kas", "cash"),
      ) +
      filters() +
      metrics() +
      '<section class="panel"><div class="panelhead"><h2>Riwayat transaksi</h2></div><div class="filters" style="padding:0 20px">' +
      selectFilter(
        "type",
        filterType,
        [
          ["IN", "Masuk"],
          ["OUT", "Keluar"],
        ],
        "Semua jenis",
      ) +
      selectFilter(
        "category",
        filterCategory,
        cats.map((c) => [c, c]),
        "Semua kategori",
      ) +
      selectFilter(
        "payment",
        filterPayment,
        [
          ["Tunai", "Tunai"],
          ["QRIS/Transfer", "QRIS/Transfer"],
        ],
        "Semua metode",
      ) +
      "</div>" +
      transactionTable(rows) +
      "</section>"
    );
  }
  if (page === "Notifikasi") {
    const lows = lowProducts();
    return (
      heading(
        "Persediaan",
        "Notifikasi",
        "Peringatan stok berdasarkan batas minimum barang.",
        "Notification" in window && Notification.permission !== "granted"
          ? btn("Aktifkan pengingat", "notify", "bell", "secondary")
          : "",
      ) +
      '<section class="panel"><div class="panelhead"><h2>Stok perlu perhatian</h2></div><div class="alerts">' +
      (lows
        .map(
          (p) =>
            '<div class="alertrow"><span class="alerticon ' +
            (p.stock === 0 ? "red" : "") +
            '">' +
            icon("alert") +
            '</span><div class="alerttext"><b>' +
            esc(p.name) +
            "</b><small>Sisa " +
            p.stock +
            " " +
            esc(p.unit) +
            " · Minimum " +
            p.min +
            '</small></div><button class="smallbtn" data-restock="' +
            p.id +
            '">Restock Sekarang</button></div>',
        )
        .join("") || '<div class="emptymsg">Semua stok aman.</div>') +
      "</div></section>" +
      '<section class="panel sectiongap"><div class="panelhead"><h2>Riwayat peringatan</h2></div>' +
      state.notifications
        .map(
          (n) =>
            '<div class="alertrow" style="padding:12px 20px"><span class="alerticon">' +
            icon("bell") +
            '</span><div class="alerttext"><b>' +
            esc(n.message) +
            "</b><small>" +
            dateText(n.created) +
            "</small></div></div>",
        )
        .join("") +
      "</section>"
    );
  }
  return (
    heading(
      "Unduhan",
      "Laporan",
      "Unduh data arus kas dan persediaan dalam format CSV.",
      btn("Cetak / PDF", "print", "file", "secondary"),
    ) +
    filters() +
    '<section class="panel"><div class="panelhead"><div><h2>Arus kas</h2><p class="sub">Transaksi sesuai periode terpilih</p></div><button class="smallbtn" data-export="cash">' +
    icon("download") +
    "CSV</button></div>" +
    transactionTable(records()) +
    "</section>" +
    '<section class="panel sectiongap"><div class="panelhead"><div><h2>Rekap stok</h2><p class="sub">Daftar persediaan saat ini</p></div><button class="smallbtn" data-export="stock">' +
    icon("download") +
    "CSV</button></div>" +
    productTable(state.products) +
    "</section>" +
    '<section class="panel sectiongap"><div class="panelhead"><div><h2>Pergerakan stok</h2></div><button class="smallbtn" data-export="logs">' +
    icon("download") +
    "CSV</button></div>" +
    logTable(state.logs) +
    "</section>"
  );
}
function selectFilter(key, value, options, label) {
  return (
    '<select class="search" data-filter="' +
    key +
    '"><option value="">' +
    label +
    "</option>" +
    options
      .map(
        ([v, l]) =>
          '<option value="' +
          esc(v) +
          '" ' +
          (value === v ? "selected" : "") +
          ">" +
          esc(l) +
          "</option>",
      )
      .join("") +
    "</select>"
  );
}
function logTable(rows) {
  return (
    '<div class="tablewrap"><table><thead><tr><th>Waktu</th><th>Barang</th><th>Jenis</th><th>Perubahan</th><th>Catatan</th></tr></thead><tbody>' +
    rows
      .map(
        (l) =>
          "<tr><td>" +
          dateText(l.created) +
          "</td><td>" +
          esc(l.name) +
          "</td><td>" +
          esc(l.type) +
          "</td><td>" +
          l.qty +
          "</td><td>" +
          esc(l.note) +
          "</td></tr>",
      )
      .join("") +
    "</tbody></table></div>" +
    (rows.length
      ? ""
      : '<div class="emptymsg">Belum ada pergerakan stok.</div>')
  );
}
async function load() {
  try {
    const r = await fetch("/api/state");
    if (!r.ok) throw new Error("Gagal memuat data");
    state = await r.json();
    render();
    remind();
  } catch (e) {
    app.innerHTML = '<div class="emptymsg">' + esc(e.message) + "</div>";
  }
}
function toast(msg) {
  const t = document.querySelector("#toast");
  t.textContent = msg;
  t.style.display = "block";
  const gsap = motion();
  if (gsap) {
    gsap.killTweensOf(t);
    gsap.fromTo(t, { opacity: 0, y: 6 }, {
      opacity: 1, y: 0, duration: 0.18, ease: "power2.out", clearProps: "opacity,transform",
    });
  }
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => (t.style.display = "none"), 2800);
}
function remind() {
  if (
    !("Notification" in window) ||
    Notification.permission !== "granted" ||
    !lowProducts().length
  )
    return;
  const today = new Date().toLocaleDateString("sv-SE");
  if (localStorage.getItem("mycashier-reminder") === today) return;
  try {
    new Notification("MyCashier · Pengingat stok", {
      body: lowProducts().length + " barang perlu restock.",
    });
    localStorage.setItem("mycashier-reminder", today);
  } catch {}
}
async function act(action, data) {
  const r = await fetch("/api/action", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, data }),
  });
  const result = await r.json();
  if (!r.ok) throw new Error(result.error || "Gagal menyimpan");
  state = result;
  overlay.innerHTML = "";
  render();
  remind();
  toast("Data berhasil disimpan");
}
function field(label, name, value = "", type = "text", extra = "") {
  return (
    '<label class="field ' +
    (extra === "full" ? "full" : "") +
    '">' +
    label +
    '<input name="' +
    name +
    '" type="' +
    type +
    '" value="' +
    esc(value) +
    '" ' +
    (type === "number" ? 'min="0" step="1" required' : "") +
    "></label>"
  );
}
function payment() {
  return '<label class="field">Metode pembayaran<select name="payment"><option>Tunai</option><option>QRIS/Transfer</option></select></label>';
}
function modal(title, body, submit, handler) {
  overlay.innerHTML =
    '<div class="modalback"><section class="modal" role="dialog" aria-modal="true" aria-label="' +
    esc(title) +
    '"><div class="panelhead"><h2>' +
    esc(title) +
    '</h2><button class="iconbtn" type="button" data-action="close" aria-label="Tutup">' +
    icon("close") +
    '</button></div><form id="modalform">' +
    body +
    '<div class="error" id="error"></div><div class="modalfooter"><button type="button" class="secondary" data-action="close">Batal</button><button class="primary" type="submit">' +
    esc(submit) +
    "</button></div></form></section></div>";
  enterModal();
  document.querySelector("#modalform").onsubmit = async (e) => {
    e.preventDefault();
    const form = e.currentTarget,
      button = form.querySelector("[type=submit]");
    button.disabled = true;
    try {
      await handler(Object.fromEntries(new FormData(form)), form);
    } catch (err) {
      document.querySelector("#error").textContent = err.message;
      button.disabled = false;
    }
  };
  overlay.querySelector("input,select,button")?.focus();
}
function productForm(id) {
  const p = state.products.find((p) => p.id === Number(id)) || {
    name: "",
    sku: "",
    category: "",
    unit: "pcs",
    buy: 0,
    sell: 0,
    stock: 0,
    min: 5,
  };
  modal(
    id ? "Ubah barang" : "Tambah barang",
    '<div class="formgrid">' +
      field("Nama barang", "name", p.name, "text", "full") +
      field("SKU / barcode", "sku", p.sku) +
      field("Kategori", "category", p.category) +
      field("Satuan", "unit", p.unit) +
      field("Batas minimum", "min", p.min, "number") +
      field("Harga beli (Rp)", "buy", p.buy, "number") +
      field("Harga jual (Rp)", "sell", p.sell, "number") +
      field("Stok awal", "stock", p.stock, "number") +
      "</div>",
    "Simpan",
    (d) => act("product", { ...d, id: id ? Number(id) : undefined }),
  );
  if (id) overlay.querySelector("[name=stock]").readOnly = true;
}
function productOptions(selected) {
  return (
    '<option value="">Pilih barang</option>' +
    state.products
      .map(
        (p) =>
          '<option value="' +
          p.id +
          '" ' +
          (p.id === Number(selected) ? "selected" : "") +
          ">" +
          esc(p.name) +
          " · " +
          p.stock +
          " " +
          esc(p.unit) +
          "</option>",
      )
      .join("")
  );
}
function basket(kind, id) {
  const rest = kind === "restock";
  if (!state.products.length) {
    toast("Tambahkan barang terlebih dahulu");
    return;
  }
  const row = (selected) =>
    '<div class="lineitem ' +
    (rest ? "" : "sale") +
    '"><select class="itemproduct" required aria-label="Barang">' +
    productOptions(selected) +
    '</select><input class="itemqty" aria-label="Jumlah" type="number" min="1" step="1" value="1" required>' +
    (rest
      ? '<input class="itemcost" aria-label="Harga beli" type="number" min="0" step="1" value="' +
        (state.products.find((p) => p.id === Number(selected))?.buy || 0) +
        '" required>'
      : "") +
    '<button type="button" class="arrowbtn remove" aria-label="Hapus baris">' +
    icon("close") +
    "</button></div>";
  modal(
    rest ? "Restock barang" : "Transaksi penjualan",
    '<div class="sub" style="margin-bottom:12px">Barang · Jumlah' +
      (rest ? " · Harga beli" : "") +
      '</div><div id="items">' +
      row(id) +
      '</div><button type="button" class="smallbtn" id="additem">' +
      icon("plus") +
      'Tambah barang</button><div class="sectiongap formgrid">' +
      payment() +
      (rest
        ? field("Supplier / catatan", "note", "", "text", "full")
        : '<label class="field">Uang diterima (Rp)<input name="received" type="number" min="0" step="1" placeholder="Tunai jika diisi"></label>') +
      '</div><p id="total" style="font-weight:700"></p>',
    "Konfirmasi",
    async (d, form) => {
      const items = [...form.querySelectorAll(".lineitem")].map((r) => ({
        id: Number(r.querySelector(".itemproduct").value),
        qty: Number(r.querySelector(".itemqty").value),
        cost: Number(r.querySelector(".itemcost")?.value || 0),
      }));
      const total = items.reduce(
        (s, i) =>
          s +
          i.qty *
            (rest
              ? i.cost
              : state.products.find((p) => p.id === i.id)?.sell || 0),
        0,
      );
      if (
        !rest &&
        d.payment === "Tunai" &&
        d.received !== "" &&
        Number(d.received) < total
      )
        throw new Error("Uang diterima kurang dari total");
      await act(kind, { items, payment: d.payment, note: d.note });
    },
  );
  const items = overlay.querySelector("#items");
  const update = () => {
    const total = [...items.children].reduce((sum, r) => {
      const p = state.products.find(
        (p) => p.id === Number(r.querySelector(".itemproduct").value),
      );
      return (
        sum +
        Number(r.querySelector(".itemqty").value) *
          (rest ? Number(r.querySelector(".itemcost").value) : p?.sell || 0)
      );
    }, 0);
    const received = overlay.querySelector("[name=received]")?.value;
    overlay.querySelector("#total").textContent =
      "Total " +
      rupiah(total) +
      (received !== undefined && received !== ""
        ? " · Kembalian " + rupiah(Math.max(0, Number(received) - total))
        : "");
  };
  overlay.querySelector("#additem").onclick = () => {
    items.insertAdjacentHTML("beforeend", row());
    update();
  };
  overlay.querySelector("#modalform").addEventListener("input", update);
  items.addEventListener("change", (e) => {
    if (e.target.matches(".itemproduct") && rest) {
      const p = state.products.find((p) => p.id === Number(e.target.value));
      e.target.closest(".lineitem").querySelector(".itemcost").value =
        p?.buy || 0;
    }
    update();
  });
  items.addEventListener("click", (e) => {
    const b = e.target.closest(".remove");
    if (b && items.children.length > 1) {
      b.closest(".lineitem").remove();
      update();
    }
  });
  update();
}
function cashForm() {
  const now = new Date(),
    local = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 16);
  modal(
    "Catat arus kas",
    '<div class="formgrid"><label class="field">Jenis<select name="type"><option value="IN">Masuk</option><option value="OUT">Keluar</option></select></label><label class="field">Kategori<select name="category"><option>Modal</option><option>Lainnya</option></select></label>' +
      field("Nominal (Rp)", "amount", 0, "number") +
      payment() +
      field("Tanggal dan waktu", "created", local, "datetime-local", "full") +
      field("Catatan", "note", "", "text", "full") +
      "</div>",
    "Simpan",
    (d) => act("cash", d),
  );
  overlay.querySelector("[name=type]").onchange = (e) => {
    overlay.querySelector("[name=category]").innerHTML = (
      e.target.value === "IN"
        ? ["Modal", "Lainnya"]
        : ["Operasional", "Lainnya"]
    )
      .map((c) => "<option>" + c + "</option>")
      .join("");
  };
}
function adjustForm(id) {
  const p = state.products.find((p) => p.id === Number(id));
  modal(
    "Koreksi stok · " + p.name,
    '<div class="formgrid">' +
      field("Stok hasil hitung", "stock", p.stock, "number", "full") +
      field("Alasan penyesuaian", "reason", "", "text", "full") +
      "</div>",
    "Simpan",
    (d) => act("adjust", { ...d, id: p.id }),
  );
}
function exportCSV(type) {
  const rows =
    type === "cash"
      ? records().map((t) => [
          t.created,
          t.type,
          t.category,
          t.amount,
          t.payment,
          t.note,
        ])
      : type === "stock"
        ? state.products.map((p) => [
            p.name,
            p.sku,
            p.category,
            p.unit,
            p.buy,
            p.sell,
            p.stock,
            p.min,
          ])
        : state.logs.map((l) => [l.created, l.name, l.type, l.qty, l.note]);
  const headers =
    type === "cash"
      ? ["Tanggal", "Jenis", "Kategori", "Nominal", "Metode", "Catatan"]
      : type === "stock"
        ? [
            "Nama",
            "SKU",
            "Kategori",
            "Satuan",
            "Harga beli",
            "Harga jual",
            "Stok",
            "Minimum",
          ]
        : ["Tanggal", "Barang", "Jenis", "Perubahan", "Catatan"];
  const csv = [headers, ...rows]
    .map((r) =>
      r.map((v) => '"' + String(v ?? "").replace(/"/g, '""') + '"').join(","),
    )
    .join("\r\n");
  const url = URL.createObjectURL(
      new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }),
    ),
    a = document.createElement("a");
  a.href = url;
  a.download = "mycashier-" + type + ".csv";
  a.click();
  URL.revokeObjectURL(url);
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  const d = b.dataset;
  if (d.nav) {
    page = d.nav;
    menu = false;
    search = "";
    render();
    return;
  }
  if (d.period) {
    period = d.period;
    render();
    return;
  }
  if (d.edit) {
    productForm(d.edit);
    return;
  }
  if (d.adjust) {
    adjustForm(d.adjust);
    return;
  }
  if (d.restock) {
    basket("restock", d.restock);
    return;
  }
  if (d.archive) {
    modal(
      "Arsipkan barang",
      "<p>Barang akan dihapus dari katalog aktif. Riwayat tetap tersimpan.</p>",
      "Arsipkan",
      () => act("archive", { id: Number(d.archive) }),
    );
    return;
  }
  if (d.export) {
    exportCSV(d.export);
    return;
  }
  if (d.action === "menu") {
    menu = !menu;
    render();
  }
  if (d.action === "close") closeModal();
  if (d.action === "product") productForm();
  if (d.action === "sale") basket("sale");
  if (d.action === "restock") basket("restock");
  if (d.action === "cash") cashForm();
  if (d.action === "print") window.print();
  if (d.action === "notify")
    Notification.requestPermission().then((p) => {
      render();
      if (p === "granted") remind();
      else toast("Pengingat belum diaktifkan");
    });
});
document.addEventListener("input", (e) => {
  if (e.target.id === "search") {
    search = e.target.value;
    document.querySelector("#products-table").innerHTML = productTable(
      state.products.filter((p) =>
        p.name.toLowerCase().includes(search.toLowerCase()),
      ),
      true,
    );
  }
});
document.addEventListener("change", (e) => {
  if (e.target.id === "from" || e.target.id === "to") {
    customStart = document.querySelector("#from").value;
    customEnd = document.querySelector("#to").value;
    if (customStart && customEnd) render();
  }
  if (e.target.dataset.filter) {
    const k = e.target.dataset.filter;
    if (k === "type") filterType = e.target.value;
    if (k === "category") filterCategory = e.target.value;
    if (k === "payment") filterPayment = e.target.value;
    render();
  }
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeModal();
});
load();
