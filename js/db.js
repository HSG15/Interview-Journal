/* ===================================================
   INTERVIEW JOURNAL — Data Layer (Supabase Cloud + IndexedDB Cache)
   =================================================== */

window.DB = (() => {
  const DB_NAME = 'InterviewTrackerDB';
  const DB_VERSION = 1;
  let dbPromise = null;

  function initDB() {
    if (!dbPromise) {
      dbPromise = new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = (e) => {
          const db = e.target.result;
          if (!db.objectStoreNames.contains('companies')) {
            db.createObjectStore('companies', { keyPath: 'id' });
          }
          if (!db.objectStoreNames.contains('interview_rounds')) {
            const store = db.createObjectStore('interview_rounds', { keyPath: 'id' });
            store.createIndex('company_id', 'company_id', { unique: false });
          }
          if (!db.objectStoreNames.contains('questions')) {
            const store = db.createObjectStore('questions', { keyPath: 'id' });
            store.createIndex('interview_id', 'interview_id', { unique: false });
          }
          if (!db.objectStoreNames.contains('topics')) {
            db.createObjectStore('topics', { keyPath: 'id' });
          }
          if (!db.objectStoreNames.contains('sync_queue')) {
            db.createObjectStore('sync_queue', { keyPath: 'sync_id', autoIncrement: true });
          }
        };

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    }
    return dbPromise;
  }

  async function getStore(storeName, mode = 'readonly') {
    const db = await initDB();
    return db.transaction(storeName, mode).objectStore(storeName);
  }

  // Local IndexedDB Operations
  async function getAllLocal(storeName) {
    const store = await getStore(storeName);
    return new Promise((resolve, reject) => {
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }

  async function getLocal(storeName, id) {
    const store = await getStore(storeName);
    return new Promise((resolve, reject) => {
      const req = store.get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }

  async function putLocal(storeName, data) {
    const store = await getStore(storeName, 'readwrite');
    return new Promise((resolve, reject) => {
      const req = store.put(data);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function putAllLocal(storeName, items) {
    if (!items || items.length === 0) return;
    const db = await initDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      items.forEach(item => store.put(item));
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async function removeLocal(storeName, id) {
    const store = await getStore(storeName, 'readwrite');
    return new Promise((resolve, reject) => {
      const req = store.delete(id);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function clearLocal(storeName) {
    const store = await getStore(storeName, 'readwrite');
    return new Promise((resolve, reject) => {
      const req = store.clear();
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  // Cloud (Supabase) + Local Hybrid Operations
  async function getAll(storeName) {
    if (window.SupabaseClient) {
      try {
        const { data, error } = await window.SupabaseClient.from(storeName).select('*');
        if (!error && data) {
          // Cache to local IndexedDB in background
          putAllLocal(storeName, data).catch(() => {});
          return data;
        }
        if (error) console.warn(`Supabase select error (${storeName}):`, error.message);
      } catch (err) {
        console.warn(`Supabase getAll failed for ${storeName}, falling back to local:`, err);
      }
    }
    return getAllLocal(storeName);
  }

  async function get(storeName, id) {
    if (window.SupabaseClient) {
      try {
        const { data, error } = await window.SupabaseClient.from(storeName).select('*').eq('id', id).maybeSingle();
        if (!error && data) {
          putLocal(storeName, data).catch(() => {});
          return data;
        }
        if (error) console.warn(`Supabase get error (${storeName}):`, error.message);
      } catch (err) {
        console.warn(`Supabase get failed for ${storeName}, falling back to local:`, err);
      }
    }
    return getLocal(storeName, id);
  }

  async function put(storeName, data) {
    // Save to local first for zero latency
    await putLocal(storeName, data);

    if (window.SupabaseClient) {
      try {
        const { error } = await window.SupabaseClient.from(storeName).upsert(data);
        if (error) console.error(`Supabase put error (${storeName}):`, error.message);
      } catch (err) {
        console.warn(`Supabase put failed for ${storeName}:`, err);
      }
    }
    return data.id;
  }

  async function remove(storeName, id) {
    await removeLocal(storeName, id);

    if (window.SupabaseClient) {
      try {
        const { error } = await window.SupabaseClient.from(storeName).delete().eq('id', id);
        if (error) console.error(`Supabase delete error (${storeName}):`, error.message);
      } catch (err) {
        console.warn(`Supabase delete failed for ${storeName}:`, err);
      }
    }
    return true;
  }

  async function clear(storeName) {
    await clearLocal(storeName);

    if (window.SupabaseClient) {
      try {
        await window.SupabaseClient.from(storeName).delete().neq('id', '___non_existent___');
      } catch (err) {
        console.warn(`Supabase clear failed for ${storeName}:`, err);
      }
    }
  }

  async function putAll(storeName, items) {
    await putAllLocal(storeName, items);

    if (window.SupabaseClient && items.length > 0) {
      try {
        const { error } = await window.SupabaseClient.from(storeName).upsert(items);
        if (error) console.error(`Supabase putAll error (${storeName}):`, error.message);
      } catch (err) {
        console.warn(`Supabase putAll failed for ${storeName}:`, err);
      }
    }
  }

  // Automatic one-time sync: pushes existing local IndexedDB data to Supabase if Supabase is empty
  async function syncLocalToSupabaseIfEmpty() {
    if (!window.SupabaseClient) return;
    try {
      const { data, error } = await window.SupabaseClient.from('companies').select('id').limit(1);
      if (!error && (!data || data.length === 0)) {
        const [comps, ints, topics, qs] = await Promise.all([
          getAllLocal('companies'),
          getAllLocal('interview_rounds'),
          getAllLocal('topics'),
          getAllLocal('questions')
        ]);

        if (comps.length > 0) await window.SupabaseClient.from('companies').upsert(comps);
        if (ints.length > 0) await window.SupabaseClient.from('interview_rounds').upsert(ints);
        if (topics.length > 0) await window.SupabaseClient.from('topics').upsert(topics);
        if (qs.length > 0) await window.SupabaseClient.from('questions').upsert(qs);
        console.log('✅ Initial local data synced to Supabase cloud database!');
      }
    } catch (e) {
      console.warn('Sync to Supabase skipped:', e);
    }
  }

  return {
    initDB, getAll, get, put, putAll, remove, clear,
    getAllLocal, getLocal, putLocal, putAllLocal, removeLocal, clearLocal,
    syncLocalToSupabaseIfEmpty
  };
})();
