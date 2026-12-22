import { getStore } from "../lib/neon-store.js";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Metode tidak diizinkan" });
  }
  try {
    const state = await getStore().state();
    res.setHeader("Cache-Control", "no-store");
    return res.status(200).json(state);
  } catch (error) {
    console.error("GET /api/state", error);
    return res.status(500).json({ error: "Gagal memuat data" });
  }
}
