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

  // Helper: get or wait for Supabase client
  async function getClient() {
    if (window.SupabaseClient) return window.SupabaseClient;
    if (window.getSupabaseClient) return await window.getSupabaseClient();
    return null;
  }

  // Helper: sanitize objects before sending to Supabase so unmapped properties don't cause 400 errors
  function sanitizeForSupabase(storeName, item) {
    if (!item) return item;
    if (storeName === 'companies') {
      return {
        id: item.id,
        name: item.name || '',
        location: item.location || '',
        status: item.status || 'On Hold',
        notes: item.notes || '',
        created_at: item.created_at || new Date().toISOString(),
        updated_at: item.updated_at || new Date().toISOString()
      };
    }
    if (storeName === 'interview_rounds') {
      return {
        id: item.id,
        company_id: item.company_id,
        date: item.date || null,
        time: item.time || '',
        round: item.round || '',
        interviewer: item.interviewer || '',
        duration: item.duration || 60,
        mode: item.mode || 'Video',
        location: item.location || '',
        confidence: item.confidence || 5,
        difficulty: item.difficulty || 5,
        outcome: item.outcome || 'Pending',
        notes: item.notes || '',
        created_at: item.created_at || new Date().toISOString(),
        updated_at: item.updated_at || new Date().toISOString()
      };
    }
    if (storeName === 'topics') {
      return {
        id: item.id,
        name: item.name
      };
    }
    if (storeName === 'questions') {
      return {
        id: item.id,
        interview_id: item.interview_id,
        topic_id: item.topic_id || null,
        question: item.question,
        status: item.status || 'Answered',
        notes: item.notes || '',
        created_at: item.created_at || new Date().toISOString()
      };
    }
    return item;
  }

  async function replaceAllLocal(storeName, items) {
    const db = await initDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      store.clear();
      (items || []).forEach(item => store.put(item));
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  // Cloud (Supabase) + Local Hybrid Operations
  async function getAll(storeName) {
    const client = await getClient();
    if (client) {
      try {
        const { data, error } = await client.from(storeName).select('*');
        if (!error && data) {
          if (data.length > 0) {
            // Sync fresh snapshot to local IndexedDB in background (removes stale deleted rows)
            replaceAllLocal(storeName, data).catch(() => {});
            return data;
          }
          // If cloud is empty, fallback to local so user doesn't see a blank screen
          const localData = await getAllLocal(storeName);
          if (localData && localData.length > 0) {
            return localData;
          }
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
    const client = await getClient();
    if (client) {
      try {
        const { data, error } = await client.from(storeName).select('*').eq('id', id).maybeSingle();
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

    const client = await getClient();
    if (client) {
      try {
        const cleanPayload = sanitizeForSupabase(storeName, data);
        const { error } = await client.from(storeName).upsert(cleanPayload);
        if (error) console.error(`Supabase put error (${storeName}):`, error.message);
      } catch (err) {
        console.warn(`Supabase put failed for ${storeName}:`, err);
      }
    }
    return data.id;
  }

  async function remove(storeName, id) {
    await removeLocal(storeName, id);

    const client = await getClient();
    if (client) {
      try {
        const { error } = await client.from(storeName).delete().eq('id', id);
        if (error) console.error(`Supabase delete error (${storeName}):`, error.message);
      } catch (err) {
        console.warn(`Supabase delete failed for ${storeName}:`, err);
      }
    }
    return true;
  }

  async function removeAll(storeName, ids) {
    if (!ids || ids.length === 0) return true;
    const db = await initDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      ids.forEach(id => store.delete(id));
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });

    const client = await getClient();
    if (client) {
      try {
        const { error } = await client.from(storeName).delete().in('id', ids);
        if (error) console.error(`Supabase batch delete error (${storeName}):`, error.message);
      } catch (err) {
        console.warn(`Supabase batch delete failed for ${storeName}:`, err);
      }
    }
    return true;
  }

  async function clear(storeName) {
    await clearLocal(storeName);

    const client = await getClient();
    if (client) {
      try {
        await client.from(storeName).delete().neq('id', '___non_existent___');
      } catch (err) {
        console.warn(`Supabase clear failed for ${storeName}:`, err);
      }
    }
  }

  async function putAll(storeName, items) {
    await putAllLocal(storeName, items);

    const client = await getClient();
    if (client && items.length > 0) {
      try {
        const cleanItems = items.map(item => sanitizeForSupabase(storeName, item));
        const { error } = await client.from(storeName).upsert(cleanItems);
        if (error) console.error(`Supabase putAll error (${storeName}):`, error.message);
      } catch (err) {
        console.warn(`Supabase putAll failed for ${storeName}:`, err);
      }
    }
  }

  // Automatic one-time sync: pushes existing local IndexedDB data to Supabase if Supabase is empty
  async function syncLocalToSupabaseIfEmpty() {
    const client = await getClient();
    if (!client) return;
    try {
      const { data, error } = await client.from('companies').select('id').limit(1);
      if (!error && (!data || data.length === 0)) {
        const [comps, ints, topics, qs] = await Promise.all([
          getAllLocal('companies'),
          getAllLocal('interview_rounds'),
          getAllLocal('topics'),
          getAllLocal('questions')
        ]);

        if (comps.length > 0) {
          console.log(`🔄 Syncing ${comps.length} local companies, ${ints.length} rounds to Supabase...`);
          const cleanComps = comps.map(c => sanitizeForSupabase('companies', c));
          const cleanInts = ints.map(i => sanitizeForSupabase('interview_rounds', i));
          const cleanTopics = topics.map(t => sanitizeForSupabase('topics', t));
          const cleanQs = qs.map(q => sanitizeForSupabase('questions', q));

          if (cleanComps.length > 0) {
            const res = await client.from('companies').upsert(cleanComps);
            if (res.error) console.error('Error syncing companies:', res.error);
          }
          if (cleanInts.length > 0) {
            const res = await client.from('interview_rounds').upsert(cleanInts);
            if (res.error) console.error('Error syncing rounds:', res.error);
          }
          if (cleanTopics.length > 0) {
            const res = await client.from('topics').upsert(cleanTopics);
            if (res.error) console.error('Error syncing topics:', res.error);
          }
          if (cleanQs.length > 0) {
            const res = await client.from('questions').upsert(cleanQs);
            if (res.error) console.error('Error syncing questions:', res.error);
          }
          console.log('✅ Initial local data synced to Supabase cloud database!');
          if (window.Toast) {
            Toast.show(`☁️ Synced ${cleanComps.length} companies to Cloud Database!`, 'success');
          }
        }
      }
    } catch (e) {
      console.warn('Sync to Supabase skipped:', e);
    }
  }

  return {
    initDB, getAll, get, put, putAll, remove, removeAll, clear,
    getAllLocal, getLocal, putLocal, putAllLocal, removeLocal, clearLocal,
    syncLocalToSupabaseIfEmpty
  };
})();
