const paths: Record<string, string> = {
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
  calendar: "M4 6h16v15H4zM8 3v6M16 3v6M4 11h16",
  alert: "M12 3 2 21h20zM12 9v5m0 3h.01",
  right: "M9 6l6 6-6 6",
  plus: "M12 5v14M5 12h14",
  menu: "M3 6h18M3 12h18M3 18h18",
  search: "M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15 15l6 6",
  close: "M6 6l12 12M18 6 6 18",
  download: "M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4",
  coffee:
    "M4 8h13v8a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4zM17 9h2a3 3 0 0 1 0 6h-2M7 3v2m5-2v2",
};
export function Icon({ name }: { name: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={paths[name] || paths.box} />
    </svg>
  );
}
