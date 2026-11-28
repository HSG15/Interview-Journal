// js/supabaseClient.js

window.SUPABASE_URL = (import.meta.env && import.meta.env.VITE_SUPABASE_URL) || 'https://vnrslljiifoloiauqqvs.supabase.co';
window.SUPABASE_ANON_KEY = (import.meta.env && import.meta.env.VITE_SUPABASE_ANON_KEY) || 'sb_publishable_kBoA54BgnTHhuB4KgIY8_A_x4vGITWo';

function initSupabase() {
  if (window.SupabaseClient) return window.SupabaseClient;
  if (window.supabase && typeof window.supabase.createClient === 'function') {
    try {
      window.SupabaseClient = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY);
      console.log('⚡ Connected to Supabase Cloud Database');
      return window.SupabaseClient;
    } catch (e) {
      console.warn('Supabase initialization warning:', e);
    }
  }
  return null;
}

initSupabase();

