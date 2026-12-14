/* =====================================================================
   TRIVI LORE — LEADERBOARD SETTINGS
   ---------------------------------------------------------------------
   Leave url and anonKey empty and the leaderboard runs in PREVIEW mode:
   scores stay on the player's own device (useful for testing).

   To make it public, create a free Supabase project, run the SQL in
   "TRIVI LORE Leaderboard Setup", then paste two values from Supabase:
     url      = Project URL                  (https://xxxx.supabase.co)
     anonKey  = Publishable key (sb_publishable_...) or the legacy
                anon key. Safe to publish: the database rules decide
                what it can do. NEVER paste a secret / service_role key.
   ===================================================================== */
export const LEADERBOARD = {
  url: "https://ihklvmsvgghszysyzmzj.supabase.co",
  anonKey: "sb_publishable_xQ_JMI2vJhqCxw7J7L748Q_h7mpALap",
  table: "leaderboard",
  show: 20,           // how many rows the leaderboard shows
};
