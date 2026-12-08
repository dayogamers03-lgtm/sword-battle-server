
// ======================================
// SWORD BATTLE 3D - CONFIGURATION
// ======================================

const SUPABASE_URL = "https://vpwtvwneglmllheentra.supabase.co";

const SUPABASE_KEY = "sb_publishable_6aSDqVyM25nzndPxoMUG8Q_T2A8H9KO";

// Buat koneksi Supabase
const sb = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

// Akses global
window.sb = sb;

console.log("Supabase berhasil dikonfigurasi!");
