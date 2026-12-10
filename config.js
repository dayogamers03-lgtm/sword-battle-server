
// ========================================
// CHIBI KINGDOM PVP
// SUPABASE CONFIGURATION
// ========================================

const SUPABASE_URL =
  "https://vpwtvwneglmllheentra.supabase.co";

const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZwd3R2d25lZ2xtbGxoZWVudHJhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY2NzIwMjIsImV4cCI6MjExMjI0ODAyMn0.6oItnkWOJ9raf2X_zHasakMTYe_c73pJMFzixitj9Xk";

// Buat koneksi Supabase
if (!window.supabase) {
  throw new Error("Supabase library belum dimuat!");
}

export const sb = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY
);

console.log("CHIBI KINGDOM PVP: Supabase connected!");
