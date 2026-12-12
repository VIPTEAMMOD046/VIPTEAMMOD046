javascript:(async()=>{
  /* ═══════════════════════════════════════════════════════
     0. FIREBASE CONFIG + SDK LOAD
     ═══════════════════════════════════════════════════════ */
  const FIREBASE_CONFIG = {
    apiKey: "AIzaSyCQXFVVGKoESiXvRSNvcdOCHk3JJRauweo",
    authDomain: "bypass-menu.firebaseapp.com",
    projectId: "bypass-menu",
    storageBucket: "bypass-menu.firebasestorage.app",
    messagingSenderId: "727948786192",
    appId: "1:727948786192:android:6b6097bdb6958b9afe2895",
    databaseURL: "https://bypass-menu-default-rtdb.firebaseio.com"
  };
  async function loadScript(src) {
    if ([...document.scripts].some(s => s.src === src)) return;
    await new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = src;
      s.onload = res;
      s.onerror = () => rej(new Error('Failed to load ' + src));
      document.head.appendChild(s);
    });
  }

  const existingSdkVersion = window.firebase?.SDK_VERSION;
  const firebaseSdkVersion =
    typeof existingSdkVersion === 'string' && /^\d+\.\d+\.\d+$/.test(existingSdkVersion)
      ? existingSdkVersion
      : '10.12.2';
  const firebaseScriptUrl = file =>
    `https://www.gstatic.com/firebasejs/${firebaseSdkVersion}/${file}-compat.js`;

  try {
    if (!window.firebase || !Array.isArray(window.firebase.apps) ||
        typeof window.firebase.initializeApp !== 'function') {
      await loadScript(firebaseScriptUrl('firebase-app'));
    }
    if (typeof window.firebase?.auth !== 'function') {
      await loadScript(firebaseScriptUrl('firebase-auth'));
    }
    if (!window.firebase || !Array.isArray(window.firebase.apps) ||
        typeof window.firebase.initializeApp !== 'function' ||
        typeof window.firebase.auth !== 'function') {
      throw new Error('Firebase app/auth compat SDK did not initialize');
    }
  } catch (e) {
    const message = e?.message || String(e);
    console.error('[swap] Firebase SDK initialization failed:', message);
    alert(
      `Firebase SDK could not load: ${message}\n\n` +
      'If the page Content Security Policy blocked it, the site administrator must allow ' +
      'https://www.gstatic.com/firebasejs/ in script-src and Firebase endpoints in connect-src.'
    );
    return;
  }
  const firebaseApp = firebase.apps.find(app =>
    app.options?.projectId === FIREBASE_CONFIG.projectId &&
    app.options?.databaseURL === FIREBASE_CONFIG.databaseURL
  ) || firebase.initializeApp(FIREBASE_CONFIG, 'swap-panel');
  const auth = firebaseApp.auth();

  const SVG_ICON_PATHS = {
    mountain: '<path d="m3 20 6-12 4 7 3-10 5 15H3Z"/><path d="m8 10 2 3"/>',
    truck: '<path d="M3 6h11v11H3z"/><path d="M14 10h4l3 3v4h-7z"/><circle cx="7.5" cy="18" r="1.5"/><circle cx="17.5" cy="18" r="1.5"/>',
    lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    unlock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 7.5-2"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    alert: '<path d="M10.3 3.9 2.5 18a2 2 0 0 0 1.7 3h15.6a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4m0 4h.01"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    trash: '<path d="M3 6h18m-2 0-.9 14H5.9L5 6m4 0V4h6v2m-5 4v6m4-6v6"/>',
    clock: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6m-3 0v3"/>',
    refresh: '<path d="M20 11a8.1 8.1 0 0 0-14.9-4L3 9"/><path d="M3 4v5h5"/><path d="M4 13a8.1 8.1 0 0 0 14.9 4L21 15"/><path d="M21 20v-5h-5"/>',
    bolt: '<path d="m13 2-9 12h7l-1 8 10-13h-7z"/>',
    sliders: '<path d="M4 21v-7m0-4V3m8 18v-9m0-4V3m8 18v-5m0-4V3M1 14h6m2-6h6m2 8h6"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9a2.5 2.5 0 1 1 4.7 1.2c-.8 1.1-2.3 1.5-2.3 3m0 3h.01"/>'
  };
  const svgIcon = (name, size = 14) =>
    `<svg class="swp-svg-icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SVG_ICON_PATHS[name] || ''}</svg>`;

  const APPEARANCE_DEFAULTS = Object.freeze({
    width: 300,
    height: 410
  });

  /* debug gate — silences verbose logs unless explicitly enabled */
  const SWP_DEBUG = (localStorage.getItem('__swpDebug') ?? '0') === '1';
  const dbgWarn = (...a) => { if (SWP_DEBUG) console.warn(...a); };
  window.__swpDebugOn  = () => { localStorage.setItem('__swpDebug', '1'); location.reload(); };
  window.__swpDebugOff = () => { localStorage.setItem('__swpDebug', '0'); location.reload(); };

  if (window.__swpMenuLockCleanup) {
    try { window.__swpMenuLockCleanup(); } catch {}
    window.__swpMenuLockCleanup = null;
  }

  /* tear down prior run's subs */
  if (window.__swapLiveSubs) {
    window.__swapLiveSubs.forEach(s => { try { s.unsubscribe(); } catch {} });
  }
  window.__swapLiveSubs = [];

  /* ═══════════════════════════════════════════════════════
     1. COMPONENT / SERVICE RESOLUTION
     ═══════════════════════════════════════════════════════ */
  const findComp = () => {
    const t = document.querySelector('mat-table');
    if (!t || typeof ng === 'undefined' || !ng.getOwningComponent) return null;
    try { return ng.getOwningComponent(t); } catch { return null; }
  };

  const comp = findComp();
  const region = comp?.regionService;
  const ds     = region?.dataService;

  const hasMethod = (obj, name) => {
    let p = obj;
    while (p && p !== Object.prototype) {
      if (typeof p[name] === 'function') return true;
      p = Object.getPrototypeOf(p);
    }
    return false;
  };

  const getFreshComp = () => {
    const t = document.querySelector('mat-table');
    if (!t || typeof ng === 'undefined' || !ng.getOwningComponent) return null;
    try { return ng.getOwningComponent(t); } catch { return null; }
  };

  /* ═══════════════════════════════════════════════════════
     2. SWAP MAPS + DETAIL CACHE + APPLY
     ═══════════════════════════════════════════════════════ */
  const SWAPS = {
    VEHICLE:        { 'TN60BV5920': 'TN00AA0001', 'TN00AA0001': 'TN60BV5920' },
    VEHICLE_TYPE:   {},
    QUANTITY:       {},
    MINERAL:        {},
    MINERAL_ID:     {},
    TRANSIT_MINERAL: {},
    TRANSIT_NO:     {},
    PERMIT_NO:      {},
    EPERMIT_NO:     {},
    DISP_NO:        {},
    SP_NO:          {},
    DRIVER:         {},
    LICENCE:        {},
    PHONE:          {},
    DESTINATION:    {},
    TRAVEL_VIA:     {},
    CONSIGNEE:      {},
    CONSIGNEE_ADDR: {},
    START_DT:       {},
    END_DT:         {},
    TRAVEL_HRS:     {},
    TRAVEL_DIST:    {},
    targetId:       null,
    targetPassCode: null
  };
  window.__SWAPS = SWAPS;

  const DETAIL_CACHE = {};
  window.__DETAIL_CACHE = DETAIL_CACHE;
  const EDITED_PDF_ROWS = new Map();

  const TRANSIT_MINERALS = [
    { name: 'M-Sand' },
    { name: 'P-Sand' },
    { name: 'Dust' },
    { name: 'Jelly' },
    { name: 'Rough Stone' }
  ];
  window.__TRANSIT_MINERALS = TRANSIT_MINERALS;
  const TRANSIT_DEFAULT = TRANSIT_MINERALS.find(m => m.name === 'Rough Stone');

  const UNLOCK_PASSWORD = '89';

  const AUTOPDF_KEY = '__swpAutoPdf';
  let autoPdfEnabled = (localStorage.getItem(AUTOPDF_KEY) ?? '1') === '1';
  const AUTO_DISPATCH_NUMBER_KEY = '__swpAutoDispatchNumber';
  const AUTO_TRANSIT_NUMBER_KEY = '__swpAutoTransitNumber';
  let autoDispatchNumberEnabled = localStorage.getItem(AUTO_DISPATCH_NUMBER_KEY) === '1';
  let autoTransitNumberEnabled = localStorage.getItem(AUTO_TRANSIT_NUMBER_KEY) === '1';
  let stonePermitNumber = '';
  let transitPermitNumber = '';

  const setVarietyTo = (obj, label) => {
    if (!obj || !('mineral_variety' in obj)) return false;
    obj.mineral_variety = JSON.stringify([label]);
    return true;
  };

  /* dispatch field candidates — real MIMAS stone field is `dispatch_id` (string) */
  const DISP_FIELD_NAMES = [
    'dispatch_id', 'dispatch_no', 'dispatch_code', 'dispatch_number',
    'slip_no', 'reference_no', 'dc_no', 'challan_no'
  ];
  const isStringDispatchId = (v) => typeof v === 'string' && /^[A-Za-z]/.test(v);
  const findDispatchField = (obj) => {
    if (!obj) return null;
    if (isStringDispatchId(obj.dispatch_id)) return 'dispatch_id';
    return DISP_FIELD_NAMES.find(k => k in obj && typeof obj[k] === 'string' && obj[k]);
  };
  const readDispatchNo = (obj) => {
    if (!obj) return '';
    if (isStringDispatchId(obj.dispatch_id)) return obj.dispatch_id;
    for (const k of DISP_FIELD_NAMES) {
      if (typeof obj[k] === 'string' && obj[k]) return obj[k];
    }
    return '';
  };

  const incrementNumberDigits = digits => {
    const result = digits.split('');
    let index = result.length - 1;
    while (index >= 0 && result[index] === '9') {
      result[index] = '0';
      index--;
    }
    if (index < 0) result.unshift('1');
    else result[index] = String(Number(result[index]) + 1);
    return result.join('');
  };

  const incrementPassNumber = (value, side) => {
    const pattern = side === 'transit'
      ? /^(.+?)(\d+)(\/\d{4})$/
      : /^(.+?)(\d+)$/;
    const match = String(value || '').match(pattern);
    if (!match) return null;
    return `${match[1]}${incrementNumberDigits(match[2])}${match[3] || ''}`;
  };

  const applySwap = (r, label) => {
    if (!r || typeof r !== 'object') return false;
    let hit = false;

    const isTransitRow = !!r.pass_code || !!r.transit_id;

    if (isTransitRow) {
      /* transit_no / pass_code swap */
      if (r.transit_no && r.transit_no in SWAPS.TRANSIT_NO) {
        r.transit_no = SWAPS.TRANSIT_NO[r.transit_no]; hit = true;
      }
      if (r.pass_code && r.pass_code in SWAPS.TRANSIT_NO) {
        r.pass_code = SWAPS.TRANSIT_NO[r.pass_code]; hit = true;
      }
      const picked = SWAPS.TRANSIT_MINERAL?.[r.mineral_name] || SWAPS.TRANSIT_MINERAL?.[r.mineral_name2];
      if (picked && setVarietyTo(r, picked.name)) hit = true;
    } else {
      /* ── STONE side: dispatch number swap ──
         The real field is `dispatch_id` (string like DISP000009876670).
         Guard: only swap string-shaped values so we never touch numeric ids. */
      DISP_FIELD_NAMES.forEach(k => {
        const v = r[k];
        if (!v) return;
        if (typeof v !== 'string') return;
        if (!/^[A-Za-z]/.test(v)) return;
        if (v in SWAPS.DISP_NO) {
          r[k] = SWAPS.DISP_NO[v];
          hit = true;
        }
      });
      if (r.mineral_name  in SWAPS.MINERAL) { r.mineral_name  = SWAPS.MINERAL[r.mineral_name];  hit = true; }
      if (r.mineral_name2 in SWAPS.MINERAL) { r.mineral_name2 = SWAPS.MINERAL[r.mineral_name2]; hit = true; }
      const mid = Number(r.mineral_id);
      if (!isNaN(mid) && mid in SWAPS.MINERAL_ID) { r.mineral_id = SWAPS.MINERAL_ID[mid]; hit = true; }
    }

    if (r.transit_number && r.transit_number in SWAPS.PERMIT_NO) {
      r.transit_number = SWAPS.PERMIT_NO[r.transit_number]; hit = true;
    }
    if (r.epermit_number && r.epermit_number in SWAPS.EPERMIT_NO) {
      r.epermit_number = SWAPS.EPERMIT_NO[r.epermit_number]; hit = true;
    }

    if (r.vehicle_number in SWAPS.VEHICLE) { r.vehicle_number = SWAPS.VEHICLE[r.vehicle_number]; hit = true; }

    if (r.vehicle && r.vehicle in SWAPS.VEHICLE_TYPE) { r.vehicle = SWAPS.VEHICLE_TYPE[r.vehicle]; hit = true; }
    if (Array.isArray(r.vehicles)) {
      r.vehicles.forEach(v => {
        if (!v) return;
        if (v.vehicle in SWAPS.VEHICLE_TYPE) { v.vehicle = SWAPS.VEHICLE_TYPE[v.vehicle]; hit = true; }
        if (v.quantity_per_trip in SWAPS.QUANTITY) {
          v.quantity_per_trip = SWAPS.QUANTITY[v.quantity_per_trip]; hit = true;
        }
      });
    }

    if (r.quantity in SWAPS.QUANTITY) { r.quantity = SWAPS.QUANTITY[r.quantity]; hit = true; }

    if (r.sp_no in SWAPS.SP_NO) { r.sp_no = SWAPS.SP_NO[r.sp_no]; hit = true; }

    if (r.driver_name && r.driver_name in SWAPS.DRIVER) {
      r.driver_name = SWAPS.DRIVER[r.driver_name];
      hit = true;
    }

    if (!isTransitRow) {
      if (r.driver_license && r.driver_license in SWAPS.LICENCE)     { r.driver_license = SWAPS.LICENCE[r.driver_license];  hit = true; }
      if (r.driver_number  && r.driver_number  in SWAPS.PHONE)       { r.driver_number  = SWAPS.PHONE[r.driver_number];     hit = true; }
      if (r.location       && r.location       in SWAPS.DESTINATION) { r.location       = SWAPS.DESTINATION[r.location];     hit = true; }
      if (r.travel_via     && r.travel_via     in SWAPS.TRAVEL_VIA)  { r.travel_via     = SWAPS.TRAVEL_VIA[r.travel_via];     hit = true; }
    }

    if (r.consignee_name    && r.consignee_name    in SWAPS.CONSIGNEE)      { r.consignee_name    = SWAPS.CONSIGNEE[r.consignee_name];          hit = true; }
    if (r.consignee_address && r.consignee_address in SWAPS.CONSIGNEE_ADDR) { r.consignee_address = SWAPS.CONSIGNEE_ADDR[r.consignee_address]; hit = true; }

    if (r.travel_distance && r.travel_distance in SWAPS.TRAVEL_DIST) { r.travel_distance = SWAPS.TRAVEL_DIST[r.travel_distance]; hit = true; }
    if (r.travel_hours    && r.travel_hours    in SWAPS.TRAVEL_HRS)  { r.travel_hours    = SWAPS.TRAVEL_HRS[r.travel_hours];    hit = true; }
    if (r.start_datetime  && r.start_datetime  in SWAPS.START_DT)    { r.start_datetime  = SWAPS.START_DT[r.start_datetime];    hit = true; }
    if (r.end_datetime    && r.end_datetime    in SWAPS.END_DT)      { r.end_datetime    = SWAPS.END_DT[r.end_datetime];        hit = true; }

    if (!isTransitRow && typeof r.jsondata === 'string' && r.jsondata) {
      try {
        const j = JSON.parse(r.jsondata);
        let jHit = false;
        (j?.form_value?.quantity_details || []).forEach(q => {
          if (q.mineral_name in SWAPS.MINERAL) { q.mineral_name = SWAPS.MINERAL[q.mineral_name]; jHit = true; }
          const qid = Number(q.mineral_id);
          if (!isNaN(qid) && qid in SWAPS.MINERAL_ID) { q.mineral_id = SWAPS.MINERAL_ID[qid]; jHit = true; }
        });
        if (jHit) { r.jsondata = JSON.stringify(j); hit = true; }
      } catch {}
    }

    return hit;
  };

  /* ═══════════════════════════════════════════════════════
     3. POST WRAPPER (edit/dispatch + edit/transitpass)
     ═══════════════════════════════════════════════════════ */
  if (ds && hasMethod(ds, 'post') && !ds.__origPost) {
    ds.__origPost = ds.post.bind(ds);
    const origPost = ds.__origPost;

    ds.post = function (url, body, ...rest) {
      const obs = origPost(url, body, ...rest);
      const isDispatchEdit = /\/api\/edit\/dispatch/.test(url);
      const isTransitEdit  = /\/api\/edit\/transitpass/.test(url);
      if (!isDispatchEdit && !isTransitEdit) return obs;

      const bodyId = body?.dispatch_id ?? body?.pass_id ?? body?.id;
      if (SWAPS.targetId && bodyId && bodyId !== SWAPS.targetId) return obs;

      const label = isDispatchEdit ? 'dispatch-pdf' : 'transit-pdf';

      return new (obs.constructor)(subscriber => obs.subscribe({
        next: res => {
          const row = res?.Data?.[0];
          if (row) {
            const ck = row.dispatch_id || row.pass_code || row.transit_no || row.id;
            if (ck && !DETAIL_CACHE[ck]) {
              DETAIL_CACHE[ck] = JSON.parse(JSON.stringify(row));
            }
            if (row.id != null && !DETAIL_CACHE[row.id]) DETAIL_CACHE[row.id] = DETAIL_CACHE[ck];
            applySwap(row, label);
          }
          subscriber.next(res);
        },
        error: e => subscriber.error(e),
        complete: () => subscriber.complete()
      }));
    };
  }

  /* ═══════════════════════════════════════════════════════
     4. CATCH-ALL POST WRAPPER
     ═══════════════════════════════════════════════════════ */
  if (ds && ds.post && !ds.__catchAllHooked) {
    ds.__catchAllHooked = true;
    const prevPost = ds.post;
    ds.post = function (url, body, ...rest) {
      const obs = prevPost.call(ds, url, body, ...rest);
      const skip = /\/api\/(list|login|auth|user|dashboard)/.test(url);
      if (skip) return obs;
      return new (obs.constructor)(subscriber => obs.subscribe({
        next: res => {
          const walk = (obj, depth = 0) => {
            if (!obj || depth > 5) return;
            if (Array.isArray(obj)) { obj.forEach(o => walk(o, depth + 1)); return; }
            if (typeof obj !== 'object') return;
            if ('vehicle_number' in obj || 'mineral_name' in obj || 'sp_no' in obj ||
                'transit_number' in obj || 'epermit_number' in obj) {
              applySwap(obj, 'auto');
            }
            Object.values(obj).forEach(v => walk(v, depth + 1));
          };
          walk(res);
          subscriber.next(res);
        },
        error: e => subscriber.error(e),
        complete: () => subscriber.complete()
      }));
    };
  }

  /* ═══════════════════════════════════════════════════════
     5. PDF DATA REFRESH
     ═══════════════════════════════════════════════════════ */
  const syncEditedPdfRow = row => {
    if (!row || typeof row !== 'object' || SWAPS.targetId == null) return false;
    const matchesId = row.id != null && String(row.id) === String(SWAPS.targetId);
    const rowCodes = [row.pass_code, row.transit_no, row.dispatch_id].filter(Boolean).map(String);
    const matchesCode = SWAPS.targetPassCode != null &&
      rowCodes.includes(String(SWAPS.targetPassCode));
    if (!matchesId && !matchesCode) return false;

    const selectedRow = listRows.find(item =>
      item?.id != null && String(item.id) === String(SWAPS.targetId)
    );
    if (!selectedRow) return false;

    const cacheKey = selectedRow.dispatch_id || selectedRow.pass_code ||
      selectedRow.transit_no || selectedRow.id;
    const cached = DETAIL_CACHE[cacheKey] || DETAIL_CACHE[selectedRow.id];
    const activeEdit = editState.rowRef?.id != null &&
      String(editState.rowRef.id) === String(SWAPS.targetId)
      ? editState.cached
      : null;
    const source = Object.assign(
      {},
      cached || {},
      activeEdit || {},
      selectedRow,
      EDITED_PDF_ROWS.get(String(SWAPS.targetId)) || {}
    );
    const fields = [
      ...DISP_FIELD_NAMES,
      'sp_no', 'vehicle_number', 'vehicle', 'quantity', 'vehicles',
      'transit_number', 'epermit_number',
      'transit_no', 'pass_code', 'driver_name', 'driver_license',
      'driver_number', 'location', 'travel_via', 'mineral_name',
      'mineral_name2', 'mineral_id', 'mineral_variety',
      'consignee_name', 'consignee_address', 'travel_distance',
      'travel_hours', 'start_datetime', 'end_datetime'
    ];

    fields.forEach(key => {
      if (Object.prototype.hasOwnProperty.call(source, key)) {
        row[key] = key === 'vehicles' && Array.isArray(source[key])
          ? source[key].map(vehicle => vehicle && typeof vehicle === 'object' ? { ...vehicle } : vehicle)
          : source[key];
      }
    });

    const permitField = currentSide === 'transit' ? 'transit_number' : 'epermit_number';
    const permitValue = currentSide === 'transit' ? transitPermitNumber : stonePermitNumber;
    if (permitValue) {
      const updatePermit = (value, seen = new WeakSet()) => {
        if (!value || typeof value !== 'object' || seen.has(value)) return;
        seen.add(value);
        if (Array.isArray(value)) {
          value.forEach(item => updatePermit(item, seen));
          return;
        }
        Object.keys(value).forEach(key => {
          if (key === permitField) value[key] = permitValue;
          else updatePermit(value[key], seen);
        });
      };
      updatePermit(row);
    }
    return true;
  };

  const syncPdfRows = (value, seen = new WeakSet(), depth = 0) => {
    if (!value || typeof value !== 'object' || depth > 6 || seen.has(value)) return;
    seen.add(value);

    if (Array.isArray(value)) {
      value.forEach(item => syncPdfRows(item, seen, depth + 1));
      return;
    }

    const looksLikePass = (
      'vehicle_number' in value ||
      'dispatch_id' in value ||
      'pass_code' in value ||
      'transit_id' in value ||
      'transit_number' in value ||
      'epermit_number' in value
    );
    if (looksLikePass && syncEditedPdfRow(value)) return;

    Object.keys(value).forEach(key => {
      const child = value[key];
      if (child && typeof child === 'object') {
        syncPdfRows(child, seen, depth + 1);
      }
    });
  };

  const refreshSelectedPdfRow = rowId => {
    const selectedRow = listRows.find(row => String(row.id) === String(rowId));
    if (!selectedRow) return Promise.reject(new Error('Selected row is no longer in the list'));

    const liveComp = getFreshComp() || comp;
    const dataService = liveComp?.regionService?.dataService || region?.dataService || ds;
    const post = dataService?.__origPost ||
      (typeof dataService?.post === 'function' ? dataService.post.bind(dataService) : null);
    if (!post) return Promise.reject(new Error('Original detail API is unavailable'));

    const isTransit = currentSide === 'transit';
    const endpoint = isTransit ? '/api/edit/transitpass' : '/api/edit/dispatch';
    const requestBody = isTransit
      ? { pass_id: Number(rowId) }
      : { dispatch_id: Number(rowId) };

    return new Promise((resolve, reject) => {
      let request;
      try {
        request = post(endpoint, requestBody);
      } catch (error) {
        reject(error);
        return;
      }
      if (!request || typeof request.subscribe !== 'function') {
        reject(new Error('Detail API did not return an observable response'));
        return;
      }

      let settled = false;
      const fail = error => {
        if (settled) return;
        settled = true;
        reject(error);
      };

      try {
        request.subscribe({
          next: response => {
            if (settled) return;
            try {
              const fresh = response?.Data?.[0];
              if (!fresh) {
                fail(new Error('Detail API returned no selected record'));
                return;
              }

              const oldKeys = [fresh.dispatch_id, fresh.pass_code, fresh.transit_no].filter(Boolean);
              applySwap(fresh, 'pdf-refresh');
              const newKeys = [fresh.dispatch_id, fresh.pass_code, fresh.transit_no].filter(Boolean);

              Object.assign(selectedRow, fresh);
              [...new Set([...oldKeys, ...newKeys, fresh.id].filter(value => value != null))]
                .forEach(key => { DETAIL_CACHE[key] = fresh; });

              const editedSnapshot = Object.assign({}, fresh);
              if (Array.isArray(fresh.vehicles)) {
                editedSnapshot.vehicles = fresh.vehicles.map(vehicle =>
                  vehicle && typeof vehicle === 'object' ? { ...vehicle } : vehicle
                );
              }
              EDITED_PDF_ROWS.set(String(rowId), editedSnapshot);

              if (String(editState.rowRef?.id) === String(rowId)) {
                editState.cached = fresh;
              }

              syncPdfRows(liveComp?.dataSource?.data);
              settled = true;
              resolve(fresh);
            } catch (error) {
              fail(error);
            }
          },
          error: fail,
          complete: () => fail(new Error('Detail API completed without a selected record'))
        });
      } catch (error) {
        fail(error);
      }
    });
  };

  const pdfHookedMethods = new WeakMap();
  const PDF_ORIGINAL_METHOD = '__swpOriginalPdfMethod';
  const recentPdfHistoryWrites = new Map();
  let pdfHookDepth = 0;
  const installPdfHooks = service => {
    if (!service || typeof service !== 'object') return;

    if (Object.prototype.hasOwnProperty.call(service, '__origTransitPDF') &&
        typeof service.__origTransitPDF === 'function') {
      service.generateTransitPDF = service.__origTransitPDF;
      delete service.__origTransitPDF;
    }

    let hooked = pdfHookedMethods.get(service);
    if (!hooked) {
      hooked = new Set();
      pdfHookedMethods.set(service, hooked);
    }

    const methodNames = new Set();
    for (let proto = service; proto && proto !== Object.prototype; proto = Object.getPrototypeOf(proto)) {
      Object.getOwnPropertyNames(proto).forEach(name => {
        if (/pdf/i.test(name) && typeof service[name] === 'function') methodNames.add(name);
      });
    }

    methodNames.forEach(name => {
      if (hooked.has(name)) return;
      const current = service[name];
      const original = current[PDF_ORIGINAL_METHOD] || current;
      const wrapped = function (...args) {
        const outerPdfCall = pdfHookDepth === 0;
        pdfHookDepth++;
        try {
          const passRows = collectPdfPassRows(args);
          syncPdfRows(args, new WeakSet(), 0, passRows.length === 1);
          if (outerPdfCall) savePdfHistory(args, name).catch(reportPdfHistoryError);
          return original.apply(this, args);
        } finally {
          pdfHookDepth--;
        }
      };
      Object.defineProperty(wrapped, PDF_ORIGINAL_METHOD, { value: original });
      service[name] = wrapped;
      hooked.add(name);
    });
  };

  installPdfHooks(comp?.dispatchPdfService);

  /* ═══════════════════════════════════════════════════════
     5b. XHR HOOKS
     ═══════════════════════════════════════════════════════ */
  if (!window.__editXhrHooked) {
    window.__editXhrHooked = true;
    const _xhrOpen = XMLHttpRequest.prototype.open;
    const _xhrSend = XMLHttpRequest.prototype.send;

    XMLHttpRequest.prototype.open = function (method, url) {
      this.__editUrl = String(url);
      return _xhrOpen.apply(this, arguments);
    };

    XMLHttpRequest.prototype.send = function (body) {
      const url = this.__editUrl || '';
      const isEdit   = /\/api\/edit\/(dispatch|transitpass)/.test(url);
      const isMinute = /\/api\/get\/minutes/.test(url);

      if (!isEdit && !isMinute) return _xhrSend.apply(this, arguments);

      if (isEdit) {
        this.addEventListener('loadend', () => {
          if (this.status < 200 || this.status >= 300) return;
          try {
            const res = JSON.parse(this.responseText);
            const row = res?.Data?.[0];
            if (!row) return;
            const ck = row.dispatch_id || row.pass_code || row.transit_no || row.id;
            if (ck && !DETAIL_CACHE[ck]) {
              DETAIL_CACHE[ck] = JSON.parse(JSON.stringify(row));
              if (row.id != null && !DETAIL_CACHE[row.id]) DETAIL_CACHE[row.id] = DETAIL_CACHE[ck];
            }
          } catch (e) {
            console.warn('[XHR-CACHE] parse failed:', e.message);
          }
        }, { once: true });
      }

      if (isMinute) {
        let sentBody = null;
        try { sentBody = typeof body === 'string' ? JSON.parse(body) : body; } catch { sentBody = body; }
        this.__minuteReq = sentBody;

        this.addEventListener('loadend', () => {
          if (this.status < 200 || this.status >= 300) return;
          try {
            const res = JSON.parse(this.responseText);
            window.__MINUTE_RESPONSES = window.__MINUTE_RESPONSES || [];
            window.__MINUTE_RESPONSES.push({
              at: Date.now(),
              kilo_meter: Number(this.__minuteReq?.kilo_meter) || null,
              application_id: this.__minuteReq?.application_id ?? null,
              res
            });
            if (window.__MINUTE_RESPONSES.length > 20) window.__MINUTE_RESPONSES.shift();
            window.__LAST_MINUTES_RESP = { res, at: Date.now() };
          } catch {}
        }, { once: true });
      }

      return _xhrSend.apply(this, arguments);
    };

  }

  /* ═══════════════════════════════════════════════════════
     6. API TIMING TRACKER
     ═══════════════════════════════════════════════════════ */
  const API_LOG = [];
  const API_MAX = 50;
  const API_RESPONSE_MAX_BYTES = 16 * 1024;
  const SLOW_MS = 500;
  let apiOnlySlow = false;
  let apiEntrySequence = 0;
  const expandedApiEntries = new Set();
  window.__API_LOG = API_LOG;

  const pushApi = (entry) => {
    const record = { ...entry, id: ++apiEntrySequence, at: Date.now() };
    API_LOG.unshift(record);
    if (API_LOG.length > API_MAX) API_LOG.length = API_MAX;
    expandedApiEntries.forEach(id => {
      if (!API_LOG.some(item => item.id === id)) expandedApiEntries.delete(id);
    });
    renderApiLog();
    return record;
  };

  const makeApiResponse = (body, contentType, truncated = false) => {
    let text = typeof body === 'string' ? body : JSON.stringify(body ?? null, null, 2);
    if (text.length > API_RESPONSE_MAX_BYTES) {
      text = text.slice(0, API_RESPONSE_MAX_BYTES);
      truncated = true;
    }
    if (/json/i.test(contentType) && !truncated) {
      try { text = JSON.stringify(JSON.parse(text), null, 2); } catch {}
    }
    if (text.length > API_RESPONSE_MAX_BYTES) {
      text = text.slice(0, API_RESPONSE_MAX_BYTES);
      truncated = true;
    }
    return {
      contentType,
      body: text || '(empty response body)',
      truncated,
      available: true
    };
  };

  const captureFetchResponse = async response => {
    const contentType = response.headers.get('content-type') || '';
    if (!/(?:json|text|xml|javascript)/i.test(contentType)) {
      return { contentType, body: 'Response body not captured (non-text content type).', truncated: false, available: false };
    }
    const clone = response.clone();
    if (!clone.body || typeof clone.body.getReader !== 'function') {
      return makeApiResponse(await clone.text(), contentType);
    }

    const reader = clone.body.getReader();
    const decoder = new TextDecoder();
    let byteCount = 0;
    let text = '';
    let truncated = false;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) {
          text += decoder.decode();
          break;
        }
        const available = API_RESPONSE_MAX_BYTES - byteCount;
        if (value.byteLength > available) {
          text += decoder.decode(value.subarray(0, Math.max(0, available)), { stream: true });
          truncated = true;
          await reader.cancel();
          break;
        }
        text += decoder.decode(value, { stream: true });
        byteCount += value.byteLength;
      }
    } finally {
      reader.releaseLock();
    }
    return makeApiResponse(text, contentType, truncated);
  };

  const captureXhrResponse = xhr => {
    const contentType = xhr.getResponseHeader('content-type') || '';
    if (!/(?:json|text|xml|javascript)/i.test(contentType)) {
      return { contentType, body: 'Response body not captured (non-text content type).', truncated: false, available: false };
    }
    try {
      const body = xhr.responseType === 'json'
        ? xhr.response
        : (xhr.responseType === '' || xhr.responseType === 'text' ? xhr.responseText : null);
      if (body === null && xhr.responseType !== 'json') {
        return { contentType, body: `Response body not captured (responseType: ${xhr.responseType}).`, truncated: false, available: false };
      }
      return makeApiResponse(body, contentType);
    } catch (error) {
      return {
        contentType,
        body: `Unable to read response: ${error?.message || error}`,
        truncated: false,
        available: false
      };
    }
  };

  if (!window.__origFetch) window.__origFetch = window.fetch.bind(window);
  if (!window.__fetchHooked) {
    window.__fetchHooked = true;
    window.fetch = function (input, init) {
      const url = typeof input === 'string' ? input : input?.url || '';
      const method = (init?.method || (typeof input !== 'string' && input?.method) || 'GET').toUpperCase();
      if (method === 'HEAD' && /\/dist\/?\?/.test(url)) {
        return window.__origFetch.apply(this, arguments);
      }
      const t0 = performance.now();
      return window.__origFetch.apply(this, arguments).then(
        res => {
          const entry = pushApi({
            url, method, ms: Math.round(performance.now() - t0),
            ok: res.ok, status: res.status, response: null
          });
          captureFetchResponse(res).then(
            response => { entry.response = response; renderApiLog(); },
            error => {
              entry.response = {
                contentType: '',
                body: `Unable to read response: ${error?.message || error}`,
                truncated: false,
                available: false
              };
              renderApiLog();
            }
          );
          return res;
        },
        err => {
          pushApi({
            url, method, ms: Math.round(performance.now() - t0),
            ok: false, status: 'ERR',
            response: {
              contentType: '',
              body: `No response received: ${err?.message || err}`,
              truncated: false,
              available: false
            }
          });
          throw err;
        }
      );
    };
  }
  if (!window.__xhrHooked) {
    window.__xhrHooked = true;
    const origOpen = XMLHttpRequest.prototype.open;
    const origSend = XMLHttpRequest.prototype.send;
    XMLHttpRequest.prototype.open = function (method, url) {
      this.__api = { method: (method || 'GET').toUpperCase(), url: String(url) };
      return origOpen.apply(this, arguments);
    };
    XMLHttpRequest.prototype.send = function () {
      const meta = this.__api;
      if (meta) {
        if (meta.method === 'HEAD' && /\/dist\/?\?/.test(meta.url)) {
          return origSend.apply(this, arguments);
        }
        const t0 = performance.now();
        this.addEventListener('loadend', () => {
          pushApi({
            url: meta.url, method: meta.method,
            ms: Math.round(performance.now() - t0),
            ok: this.status >= 200 && this.status < 300,
            status: this.status,
            response: captureXhrResponse(this)
          });
        }, { once: true });
      }
      return origSend.apply(this, arguments);
    };
  }

  /* ═══════════════════════════════════════════════════════
     7. STYLES
     ═══════════════════════════════════════════════════════ */
  const old = document.getElementById('__swapPanel');
  if (old) old.remove();
  const oldHint = document.getElementById('__swpHint');
  if (oldHint) oldHint.remove();
  const oldLogin = document.getElementById('__swpLogin');
  if (oldLogin) oldLogin.remove();

  const style = document.getElementById('__swapStyles') || document.createElement('style');
  style.id = '__swapStyles';
  style.textContent = `
      #__swapPanel {
        position: fixed; right: 12px; bottom: 12px; z-index: 999999;
        width: 300px; height: 410px;
        background: linear-gradient(145deg, #0b1120, #0f172a);
        color: #e2e8f0; font: 11px/1.4 'Segoe UI', system-ui, sans-serif;
        border: 1px solid #1e293b; border-radius: 10px;
        box-shadow: 0 12px 24px rgba(0,0,0,.6), 0 0 0 1px rgba(34,197,94,.15);
        display: flex; flex-direction: column;
        transition: opacity .18s, transform .18s, height .18s;
        user-select: none;
        overflow: hidden;
      }
      #__swapPanel.swp-hidden { opacity: 0; transform: scale(.95) translateY(10px); pointer-events: none; }
      #__swapPanel.swp-auth { height: auto; min-height: 0; }
      #__swapPanel:hover { box-shadow: 0 12px 32px rgba(0,0,0,.7), 0 0 0 1px rgba(34,197,94,.3); }
      #__swapPanel .swp-header {
        display: flex; justify-content: space-between; align-items: center;
        padding: 6px 8px; border-bottom: 1px solid #1e293b;
        cursor: grab; flex-shrink: 0;
      }
      #__swapPanel .swp-header:active { cursor: grabbing; }
      #__swapPanel .swp-title {
        font-weight: 700; font-size: 11px; letter-spacing: .3px;
        background: linear-gradient(90deg, #22c55e, #4ade80);
        -webkit-background-clip: text; -webkit-text-fill-color: transparent;
        display: flex; align-items: center; gap: 5px;
        pointer-events: none;
      }
      #__swapPanel .swp-title::before {
        content: ''; width: 6px; height: 6px; border-radius: 50%;
        background: #22c55e; box-shadow: 0 0 6px #22c55e;
        animation: swpPulse 2s infinite;
      }
      @keyframes swpPulse { 0%,100% { opacity:1; transform:scale(1);} 50% { opacity:.5; transform:scale(.85);} }
      #__swapPanel .swp-hbtns { display: flex; gap: 4px; align-items: center; }
      #__swapPanel .swp-iconbtn {
        background: none; border: 0; color: #64748b; font-size: 15px;
        line-height: 1; cursor: pointer; padding: 1px 4px; border-radius: 4px;
        transition: all .15s; font-weight: 700;
      }
      #__swapPanel .swp-iconbtn:hover { color: #f87171; background: #1e293b; }
      #__swapPanel .swp-svg-icon { display: inline-block; flex: 0 0 auto; vertical-align: -0.18em; }
      #__swapPanel .swp-label-icons { display: inline-flex; gap: 3px; margin-left: 4px; vertical-align: -2px; }
      #__swapPanel .swp-label-lock { color: #64748b; }
      #__swapPanel .swp-label-auto { color: #fbbf24; }

      #__swapPanel .swp-autopdf-pill {
        display: inline-flex; align-items: center; gap: 4px;
        padding: 2px 6px 2px 5px; border-radius: 999px;
        background: #1e293b; border: 1px solid #334155;
        cursor: pointer; font-size: 8.5px; font-weight: 700;
        color: #64748b; transition: all .15s; user-select: none;
      }
      #__swapPanel .swp-autopdf-pill:hover { background: #273449; }
      #__swapPanel .swp-autopdf-pill .dot {
        width: 6px; height: 6px; border-radius: 50%;
        background: #475569; transition: all .15s;
      }
      #__swapPanel .swp-autopdf-pill.on { color: #bbf7d0; border-color: #22c55e; }
      #__swapPanel .swp-autopdf-pill.on .dot { background: #22c55e; box-shadow: 0 0 6px #22c55e; }

      #__swapPanel .swp-body {
        padding: 6px 8px 8px; flex: 1;
        display: flex; flex-direction: column;
        overflow: hidden; min-height: 0;
      }
      #__swapPanel.swp-auth .swp-body { flex: 0 0 auto; overflow: visible; }
      #__swapPanel .swp-tabs {
        display: flex; gap: 2px; margin-bottom: 6px;
        border-bottom: 1px solid #1e293b; padding-bottom: 4px;
        flex-shrink: 0;
      }
      #__swapPanel .swp-tab {
        flex: 1; background: none; border: 0; color: #64748b;
        padding: 4px 5px; cursor: pointer; font-size: 10px; font-weight: 600;
        border-radius: 4px; transition: all .15s;
      }
      #__swapPanel .swp-tab:hover { color: #e2e8f0; background: #1e293b; }
      #__swapPanel .swp-tab.swp-active { color: #22c55e; background: #14532d; }
      #__swapPanel .swp-tabpane { display: none; position: relative; flex: 1; min-height: 0; flex-direction: column; }
      #__swapPanel .swp-tabpane.swp-active { display: flex; }
      #__swapPanel.swp-auth .swp-tabpane.swp-active { flex: 0 0 auto; }
      #__swapPanel .swp-global-lock {
        position: absolute; inset: 0; z-index: 5; display: flex;
        align-items: center; justify-content: center; gap: 7px; padding: 18px;
        background: rgba(2, 6, 23, .94); color: #fca5a5;
        border: 1px solid #7f1d1d; border-radius: 6px;
        text-align: center; font-size: 12px; font-weight: 700;
      }
      #__swapPanel .swp-global-lock[hidden] { display: none; }

      #__swapPanel .swp-page { display: none; flex: 1; min-height: 0; flex-direction: column; }
      #__swapPanel .swp-page.swp-current { display: flex; }

      #__swapPanel .swp-toolbar { display: flex; gap: 3px; margin-bottom: 5px; align-items: center; flex-wrap: wrap; flex-shrink: 0; }
      #__swapPanel .swp-loadrow { display: flex; gap: 3px; margin-bottom: 5px; flex-shrink: 0; }
      #__swapPanel .swp-loadrow .swp-btn { flex: 1; justify-content: center; padding: 5px 3px; }

      #__swapPanel .swp-caprow {
        display: grid; grid-template-columns: 1fr 30px;
        gap: 4px; margin-bottom: 6px; flex-shrink: 0;
      }
      #__swapPanel .swp-caprow .swp-btn { justify-content: center; padding: 5px 4px; min-width: 0; }

      #__swapPanel .swp-btn {
        background: #1e293b; color: #e2e8f0; border: 1px solid #334155;
        border-radius: 5px; padding: 4px 7px; cursor: pointer;
        font-size: 10px; font-weight: 600; transition: all .15s;
        display: inline-flex; align-items: center; gap: 3px;
        white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
      }
      #__swapPanel .swp-btn:hover { background: #273449; border-color: #475569; }
      #__swapPanel .swp-btn:active { transform: scale(.97); }
      #__swapPanel .swp-btn:disabled { opacity: .35; cursor: not-allowed; transform: none; }
      #__swapPanel .swp-btn:disabled:hover { background: #1e293b; border-color: #334155; }
      #__swapPanel .swp-btn.swp-primary {
        background: linear-gradient(135deg, #166534, #15803d);
        border-color: #22c55e; color: #fff;
      }
      #__swapPanel .swp-btn.swp-primary:hover {
        background: linear-gradient(135deg, #15803d, #16a34a);
        box-shadow: 0 0 8px rgba(34,197,94,.4);
      }
      #__swapPanel .swp-btn.swp-transit {
        background: linear-gradient(135deg, #78350f, #92400e);
        border-color: #fbbf24; color: #fef3c7;
      }
      #__swapPanel .swp-btn.swp-transit:hover {
        background: linear-gradient(135deg, #92400e, #b45309);
        box-shadow: 0 0 8px rgba(251,191,36,.4);
      }
      #__swapPanel .swp-btn.swp-stone {
        background: linear-gradient(135deg, #166534, #15803d);
        border-color: #22c55e; color: #fff;
      }
      #__swapPanel .swp-btn.swp-stone:hover {
        background: linear-gradient(135deg, #15803d, #16a34a);
        box-shadow: 0 0 8px rgba(34,197,94,.4);
      }
      #__swapPanel .swp-btn.swp-danger { background: #450a0a; border-color: #991b1b; color: #fca5a5; }
      #__swapPanel .swp-btn.swp-danger:hover { background: #7f1d1d; }
      #__swapPanel .swp-btn.swp-unlock { background: #312e81; border-color: #6366f1; color: #c7d2fe; }
      #__swapPanel .swp-btn.swp-unlock:hover { background: #3730a3; }
      #__swapPanel .swp-btn.swp-back {
        background: #1e293b; border-color: #475569; color: #94a3b8;
        padding: 4px 8px; font-size: 11px;
      }
      #__swapPanel .swp-btn.swp-back:hover { background: #334155; color: #e2e8f0; }
      #__swapPanel .swp-btn.swp-cap {
        background: linear-gradient(135deg, #0ea5e9, #2563eb);
        border-color: #0ea5e9; color: #fff;
      }
      #__swapPanel .swp-btn.swp-cap:hover {
        background: linear-gradient(135deg, #0284c7, #1d4ed8);
        box-shadow: 0 0 8px rgba(14,165,233,.4);
      }
      #__swapPanel .swp-btn.swp-cap-mini {
        width: 30px; min-width: 30px; min-height: 26px;
        box-sizing: border-box; padding: 0 !important;
        position: relative; display: grid; place-items: center;
        justify-self: stretch; align-self: stretch;
        line-height: 0; font-size: 12px !important;
      }
      #__swapPanel .swp-btn.swp-cap-mini .swp-svg-icon {
        position: absolute; inset: 0; margin: auto;
        width: 14px !important; height: 14px !important;
        min-width: 14px; min-height: 14px; max-width: none; max-height: none;
        display: block; vertical-align: 0; overflow: visible; transform: none;
      }
      #__swapPanel .swp-input {
        flex: 1; background: #1e293b; color: #e2e8f0;
        border: 1px solid #334155; border-radius: 5px;
        padding: 4px 6px; font-size: 10px; outline: none; width: 100%;
      }
      #__swapPanel .swp-input:focus { border-color: #22c55e; box-shadow: 0 0 0 2px rgba(34,197,94,.2); }
      #__swapPanel .swp-input::placeholder { color: #475569; }
      #__swapPanel select.swp-input { cursor: pointer; }

      #__swapPanel .swp-list {
        flex: 1; min-height: 0; overflow-y: auto;
        border: 1px solid #1e293b; border-radius: 5px;
        margin-bottom: 5px; background: #0a0f1a;
      }
      #__swapPanel .swp-list::-webkit-scrollbar { width: 4px; }
      #__swapPanel .swp-list::-webkit-scrollbar-thumb { background: #334155; border-radius: 2px; }
      #__swapPanel .swp-row {
        padding: 5px 6px; border-bottom: 1px solid #1e293b;
        cursor: pointer; transition: background .12s;
        display: flex; flex-direction: column; gap: 1px;
      }
      #__swapPanel .swp-row:last-child { border-bottom: 0; }
      #__swapPanel .swp-row:hover { background: #1e293b; }
      #__swapPanel .swp-row.swp-selected { background: #14532d; border-left: 3px solid #22c55e; padding-left: 4px; }
      #__swapPanel .swp-row-id { color: #e2e8f0; font-weight: 600; font-size: 10px; }
      #__swapPanel .swp-row-sub { color: #64748b; font-size: 9px; }
      #__swapPanel .swp-empty { padding: 10px; color: #475569; text-align: center; font-size: 10px; }

      #__swapPanel .swp-backbar {
        display: flex; gap: 5px; align-items: center; margin-bottom: 6px;
        padding-bottom: 5px; border-bottom: 1px solid #1e293b;
        flex-shrink: 0;
      }
      #__swapPanel .swp-backbar .swp-selected-code {
        font-size: 10px; font-weight: 700; color: #22c55e;
        overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1;
      }
      #__swapPanel .swp-fields { flex: 1; min-height: 0; overflow-y: auto; padding-right: 2px; }
      #__swapPanel.swp-auth .swp-fields { flex: 0 0 auto; overflow: visible; }
      #__swapPanel .swp-fields::-webkit-scrollbar { width: 4px; }
      #__swapPanel .swp-fields::-webkit-scrollbar-thumb { background: #334155; border-radius: 2px; }
      #__swapPanel .swp-field { margin-bottom: 6px; }
      #__swapPanel .swp-field label {
        display: block; color: #94a3b8; font-size: 9px;
        margin-bottom: 2px; font-weight: 600;
      }
      #__swapPanel .swp-field input, #__swapPanel .swp-field select {
        width: 100%; background: #1e293b; color: #e2e8f0;
        border: 1px solid #334155; border-radius: 5px;
        padding: 5px 7px; font-size: 11px; outline: none;
        transition: border-color .15s, box-shadow .15s, background .15s;
      }
      #__swapPanel .swp-field input:focus, #__swapPanel .swp-field select:focus {
        border-color: #22c55e; box-shadow: 0 0 0 2px rgba(34,197,94,.2);
      }
      #__swapPanel .swp-field input:disabled, #__swapPanel .swp-field select:disabled {
        background: #0f172a; color: #94a3b8;
        border-color: #1e293b; cursor: not-allowed;
      }
      #__swapPanel .swp-field input.swp-autofilled { border-color: #fbbf24; background: #1c1608; }
      #__swapPanel .swp-field .swp-hint { font-size: 8px; color: #64748b; margin-top: 2px; font-style: italic; }
      #__swapPanel .swp-actions {
        display: flex; gap: 4px; margin-top: 4px;
        padding-top: 6px; border-top: 1px solid #1e293b; flex-shrink: 0;
      }
      #__swapPanel .swp-actions .swp-btn { flex: 1; justify-content: center; padding: 6px 4px; }
      #__swapPanel .swp-status {
        margin-top: 5px; color: #64748b; font-size: 9px;
        min-height: 12px; word-break: break-word; flex-shrink: 0;
        display: flex; align-items: flex-start; gap: 4px;
      }
      #__swapPanel .swp-status > span { min-width: 0; }
      #__swapPanel .swp-status.swp-ok { color: #22c55e; }
      #__swapPanel .swp-status.swp-err { color: #f87171; }
      #__swapPanel .swp-status.swp-warn { color: #fbbf24; }
      #__swapPanel .swp-side {
        font-size: 9px; font-weight: 700; padding: 2px 5px; border-radius: 4px;
        background: #1e293b; color: #94a3b8; white-space: nowrap; margin-left: auto;
      }

      #__swapPanel .swp-toggle-row {
        display: flex; align-items: center; gap: 6px;
        padding: 5px 7px; border-radius: 5px;
        background: rgba(255,255,255,.03);
        cursor: pointer; transition: .15s; margin-bottom: 6px; flex-shrink: 0;
      }
      #__swapPanel .swp-toggle-row:hover { background: rgba(255,255,255,.06); }
      #__swapPanel .swp-switch {
        position: relative; width: 26px; height: 14px; flex: none;
        border-radius: 999px; background: #333a4d; transition: .2s;
      }
      #__swapPanel .swp-switch::after {
        content: ""; position: absolute; top: 1.5px; left: 1.5px;
        width: 11px; height: 11px; border-radius: 50%;
        background: #fff; transition: .2s; box-shadow: 0 1px 2px rgba(0,0,0,.4);
      }
      #__swpOmit:checked + .swp-switch { background: linear-gradient(90deg,#6366f1,#a855f7); }
      #__swpOmit:checked + .swp-switch::after { left: 13.5px; }
      #__swpAutoDispatchNumber:checked + .swp-switch,
      #__swpAutoTransitNumber:checked + .swp-switch { background: linear-gradient(90deg,#6366f1,#a855f7); }
      #__swpAutoDispatchNumber:checked + .swp-switch::after,
      #__swpAutoTransitNumber:checked + .swp-switch::after { left: 13.5px; }
      #__swapPanel .swp-toggle-row span { font-size: 10px; color: #c3c9d8; line-height: 1; }
      #__swapPanel .swp-log {
        flex: 1; min-height: 24px; max-height: 90px;
        overflow-y: auto; background: rgba(0,0,0,.45);
        border: 1px solid #1e293b; border-radius: 5px;
        padding: 4px 6px; margin-top: 5px;
        font: 9.5px/1.35 ui-monospace, Menlo, Consolas, monospace;
        color: #86efac; white-space: pre-wrap; word-break: break-word;
      }
      #__swapPanel .swp-log::-webkit-scrollbar { width: 4px; }
      #__swapPanel .swp-log::-webkit-scrollbar-thumb { background: #334155; border-radius: 2px; }
      #__swapPanel .swp-log:empty { display: none; }

      #__swapPanel .swp-api-list {
        flex: 1; min-height: 0; overflow-y: auto;
        border: 1px solid #1e293b; border-radius: 5px; background: #0a0f1a;
      }
      #__swapPanel .swp-api-list::-webkit-scrollbar { width: 4px; }
      #__swapPanel .swp-api-list::-webkit-scrollbar-thumb { background: #334155; border-radius: 2px; }
      #__swapPanel .swp-api-row {
        padding: 4px 6px; border-bottom: 1px solid #1e293b;
        display: flex; flex-direction: column; gap: 1px; font-size: 9px;
      }
      #__swapPanel .swp-api-row:last-child { border-bottom: 0; }
      #__swapPanel .swp-api-row.swp-slow { background: rgba(251,191,36,.06); }
      #__swapPanel .swp-api-row.swp-very-slow { background: rgba(248,113,113,.08); }
      #__swapPanel .swp-api-row.swp-err { background: rgba(248,113,113,.15); }
      #__swapPanel .swp-api-row[data-known="stone"]   { border-left: 2px solid #22c55e; }
      #__swapPanel .swp-api-row[data-known="transit"] { border-left: 2px solid #fbbf24; }
      #__swapPanel .swp-api-head { display: flex; justify-content: space-between; gap: 5px; align-items: center; }
      #__swapPanel .swp-api-method {
        color: #94a3b8; font-weight: 700; font-size: 8px;
        padding: 1px 3px; background: #1e293b; border-radius: 2px;
      }
      #__swapPanel .swp-api-url {
        color: #e2e8f0; font-family: 'Consolas', monospace; font-size: 9px;
        white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        flex: 1; min-width: 0;
      }
      #__swapPanel .swp-api-ms { font-weight: 700; font-size: 9px; white-space: nowrap; }
      #__swapPanel .swp-api-ms.swp-ok { color: #22c55e; }
      #__swapPanel .swp-api-ms.swp-warn { color: #fbbf24; }
      #__swapPanel .swp-api-ms.swp-err { color: #f87171; }
      #__swapPanel .swp-api-meta { color: #64748b; font-size: 8px; }
      #__swapPanel .swp-api-response { margin-top: 3px; color: #94a3b8; font-size: 8px; }
      #__swapPanel .swp-api-response summary { cursor: pointer; user-select: none; }
      #__swapPanel .swp-api-response-type { margin-top: 3px; color: #64748b; word-break: break-all; }
      #__swapPanel .swp-api-response-actions { display: flex; justify-content: flex-end; margin-top: 3px; }
      #__swapPanel .swp-api-copy { padding: 2px 6px; font-size: 8px; }
      #__swapPanel .swp-api-response-body {
        max-height: 180px; overflow: auto; margin: 3px 0 0; padding: 5px;
        border: 1px solid #1e293b; border-radius: 4px; background: rgba(0,0,0,.28);
        color: #cbd5e1; font: 8px/1.35 'Consolas', monospace;
        white-space: pre-wrap; overflow-wrap: anywhere; user-select: text;
      }
      #__swapPanel .swp-settings-scroll { flex: 1; min-height: 0; overflow-y: auto; padding: 0 2px 2px 0; }
      #__swapPanel .swp-settings-scroll::-webkit-scrollbar { width: 4px; }
      #__swapPanel .swp-settings-scroll::-webkit-scrollbar-thumb { background: #334155; border-radius: 2px; }
      #__swapPanel .swp-settings-intro { color: #64748b; font-size: 9px; margin: 0 0 6px; }
      #__swapPanel .swp-settings-section {
        border: 1px solid #1e293b; border-radius: 6px;
        background: rgba(15,23,42,.55); padding: 6px; margin-bottom: 6px;
      }
      #__swapPanel .swp-settings-title {
        color: #94a3b8; font-size: 9px; font-weight: 700;
        margin: 0 0 5px; text-transform: uppercase; letter-spacing: .35px;
      }
      #__swapPanel .swp-settings-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 5px; }
      #__swapPanel .swp-setting-control { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
      #__swapPanel .swp-setting-control label { color: #94a3b8; font-size: 8px; font-weight: 600; }
      #__swapPanel .swp-setting-control input,
      #__swapPanel .swp-setting-control select {
        box-sizing: border-box; width: 100%; min-width: 0;
        background: #1e293b; color: #e2e8f0; border: 1px solid #334155;
        border-radius: 4px; padding: 3px 5px; font: 10px 'Segoe UI', system-ui, sans-serif;
      }
      #__swapPanel .swp-setting-actions { display: flex; gap: 4px; flex-shrink: 0; margin-top: 5px; }
      #__swapPanel .swp-setting-actions .swp-btn { flex: 1; justify-content: center; padding: 5px 3px; }
      #__swapPanel .swp-settings-status { min-height: 13px; }
      #__swpHint {
        position: fixed; right: 12px; bottom: 12px; z-index: 999998;
        width: 12px; height: 12px; border-radius: 50%;
        background: radial-gradient(circle, #22c55e 40%, #14532d 100%);
        box-shadow: 0 0 8px rgba(34,197,94,.6), 0 0 0 2px rgba(34,197,94,.2);
        cursor: pointer; transition: transform .15s, box-shadow .2s;
        animation: swpHintPulse 2.4s infinite;
      }
      #__swpHint:hover {
        transform: scale(1.4);
        box-shadow: 0 0 14px rgba(34,197,94,.9), 0 0 0 3px rgba(34,197,94,.4);
      }
      @keyframes swpHintPulse { 0%,100% { opacity:.6;} 50% { opacity:1;} }
      #__swpGpsDialog {
        width: 360px; max-width: calc(100vw - 32px); padding: 0;
        border: 1px solid #334155; border-radius: 10px;
        background: #0f172a; color: #e2e8f0;
        box-shadow: 0 18px 50px rgba(0,0,0,.55);
        font: 12px/1.45 'Segoe UI', system-ui, sans-serif;
      }
      #__swpGpsDialog::backdrop { background: rgba(2,6,23,.68); }
      #__swpGpsDialog .swp-gps-dialog-content {
        display: flex; align-items: flex-start; gap: 12px; padding: 17px 18px 14px;
      }
      #__swpGpsDialog .swp-gps-dialog-icon {
        display: flex; align-items: center; justify-content: center;
        width: 34px; height: 34px; flex: 0 0 34px;
        border: 1px solid #854d0e; border-radius: 50%;
        background: #1c1608; color: #fbbf24;
      }
      #__swpGpsDialog[data-state="ok"] .swp-gps-dialog-icon {
        border-color: #166534; background: #052e16; color: #4ade80;
      }
      #__swpGpsDialog[data-state="err"] .swp-gps-dialog-icon {
        border-color: #991b1b; background: #1c0b0b; color: #f87171;
      }
      #__swpGpsDialog .swp-gps-dialog-copy { min-width: 0; }
      #__swpGpsDialog .swp-gps-dialog-copy h2 {
        margin: 0 0 5px; font-size: 13px; font-weight: 700; color: #f8fafc;
      }
      #__swpGpsDialog .swp-gps-dialog-copy p {
        margin: 0; color: #cbd5e1; white-space: pre-line; word-break: break-word;
      }
      #__swpGpsDialog .swp-gps-dialog-actions {
        display: flex; justify-content: flex-end; padding: 10px 14px;
        border-top: 1px solid #1e293b;
      }
      #__swpGpsDialog .swp-gps-dialog-actions button {
        min-width: 64px; padding: 5px 12px; border: 1px solid #166534;
        border-radius: 5px; background: #14532d; color: #dcfce7;
        font: 600 11px 'Segoe UI', system-ui, sans-serif; cursor: pointer;
      }
      #__swpGpsDialog .swp-gps-dialog-actions button:hover { background: #166534; }
  `;
  if (!style.parentNode) document.head.appendChild(style);

  /* ═══════════════════════════════════════════════════════
     8. PANEL MARKUP
     ═══════════════════════════════════════════════════════ */
  const panel = document.createElement('div');
  panel.id = '__swapPanel';
  panel.classList.add('swp-hidden');
  panel.innerHTML = `
    <div class="swp-header">
      <div class="swp-title" id="__swpTitle">Swap Panel</div>
      <div class="swp-hbtns">
        <button class="swp-autopdf-pill" id="__swpAutoPdf" title="Toggle auto-PDF 2s after Apply">
          <span class="dot"></span><span>PDF</span>
        </button>
        <button class="swp-iconbtn" id="__swpClose" title="Hide" aria-label="Hide panel">${svgIcon('close', 13)}</button>
      </div>
    </div>
    <div class="swp-body">

      <div id="__swpAuthWrap" style="display:none;flex-direction:column;flex:1;min-height:0">
        <div class="swp-tabpane swp-active" data-authpane="login">
          <div class="swp-fields">
            <div class="swp-field">
              <label>Email or username</label>
              <input id="__swpLEmail" placeholder="arun89 — @gmail.com auto-added"
                     autocomplete="username" autocapitalize="none" spellcheck="false" />
            </div>
            <div class="swp-field">
              <label>Password</label>
              <input id="__swpLPass" type="password" placeholder="••••••••"
                     autocomplete="current-password" />
            </div>
          </div>
          <div class="swp-actions">
            <button class="swp-btn swp-primary" id="__swpLGo">Sign in</button>
          </div>
          <div class="swp-status" id="__swpLMsg"></div>
        </div>
      </div>

      <div id="__swpMainWrap" style="display:none;flex-direction:column;flex:1;min-height:0">
        <div class="swp-tabs">
          <button class="swp-tab swp-active" data-tab="swap">Swap</button>
          <button class="swp-tab" data-tab="mimas">LOGIN</button>
          <button class="swp-tab" data-tab="api">API <span id="__swpApiCount" style="color:#22c55e">0</span></button>
          <button class="swp-tab" data-tab="history">History</button>
          <button class="swp-tab" data-tab="settings">${svgIcon('sliders', 11)} Settings</button>
        </div>
        <div class="swp-tabpane swp-active" data-pane="swap">
          <div class="swp-global-lock" data-lock-notice="swap" role="status" hidden></div>
          <div class="swp-page swp-current" id="__swpPageList">
            <div class="swp-loadrow">
              <button class="swp-btn swp-stone"   id="__swpLoadStone"   title="Load Stone Pass list">${svgIcon('mountain', 13)} Stone</button>
              <button class="swp-btn swp-transit" id="__swpLoadTransit" title="Load Transit Pass list">${svgIcon('truck', 14)} Transit</button>
              <button class="swp-btn swp-unlock"  id="__swpUnlock"      title="Enter password to unlock" aria-label="Unlock to switch sides" style="display:none">${svgIcon('unlock', 14)}</button>
            </div>
            <div class="swp-toolbar">
              <input class="swp-input" id="__swpSearch" placeholder="Filter pass / vehicle / mineral / driver" />
              <span class="swp-side" id="__swpSideBadge"></span>
            </div>
            <div class="swp-list" id="__swpList">
              <div class="swp-empty">Choose Stone or Transit above to load rows</div>
            </div>
            <div class="swp-status" id="__swpStatusList"></div>
          </div>

          <div class="swp-page" id="__swpPageEdit">
            <div class="swp-backbar">
              <button class="swp-btn swp-back" id="__swpBack">← Back</button>
              <span class="swp-selected-code" id="__swpSel">—</span>
            </div>
            <div class="swp-fields">
              <div class="swp-field" id="__swpTnWrap" style="display:none">
                <label id="__swpTnLbl">Transit Number</label>
                <input id="__swpTn" placeholder="e.g. THN000000081478/2026" />
              </div>

              <div class="swp-field" id="__swpDispWrap">
                <label id="__swpDispLbl">Dispatch Number</label>
                <input id="__swpDisp" placeholder="e.g. DISP000009876670" />
              </div>

              <div class="swp-field">
                <label id="__swpSpLbl">Security Paper Number</label>
                <input id="__swpSp" placeholder="e.g. TSPS06008536" />
              </div>
              <div class="swp-field">
                <label id="__swpVehLbl">Vehicle number</label>
                <input id="__swpVeh" placeholder="e.g. TN00AA0001" />
              </div>
              <div class="swp-field">
                <label id="__swpVTypeLbl">Vehicle type</label>
                <input id="__swpVType" placeholder="e.g. Taurus 25" />
              </div>
              <div class="swp-field">
                <label id="__swpQtyLbl">Quantity per trip</label>
                <input id="__swpQty" placeholder="e.g. 15" />
              </div>

              <div class="swp-field" id="__swpTransitMinWrap" style="display:none">
                <label>Mineral variety (transit)</label>
                <select id="__swpTransitMin" class="swp-input">
                  <option value="M-Sand">M-Sand</option>
                  <option value="P-Sand">P-Sand</option>
                  <option value="Dust">Dust</option>
                  <option value="Jelly">Jelly</option>
                  <option value="Rough Stone" selected>Rough Stone</option>
                </select>
                <div class="swp-hint">Only mineral_variety is written. mineral_id / name / name2 / unit untouched.</div>
              </div>

              <div class="swp-field" id="__swpMinWrap">
                <label id="__swpMinLbl">Mineral name</label>
                <input id="__swpMin" placeholder="e.g. Gravel" />
              </div>
              <div class="swp-field" id="__swpMidWrap">
                <label id="__swpMidLbl">Mineral id</label>
                <input id="__swpMid" placeholder="e.g. 3133" type="number" />
              </div>

              <div class="swp-field">
                <label id="__swpDrvLbl">Driver name</label>
                <input id="__swpDrv" placeholder="e.g. Murugan" />
              </div>
              <div class="swp-field">
                <label id="__swpLicLbl">Licence number</label>
                <input id="__swpLic" placeholder="e.g. TN0120180001234" />
              </div>
              <div class="swp-field">
                <label id="__swpPhnLbl">Phone number</label>
                <input id="__swpPhn" placeholder="e.g. 9876543210" type="tel" />
              </div>
              <div class="swp-field">
                <label id="__swpDestLbl">Destination address</label>
                <input id="__swpDest" placeholder="e.g. KALLUPATTI" />
              </div>
              <div class="swp-field">
                <label id="__swpConsLbl">Delivered To (name)</label>
                <input id="__swpCons" placeholder="e.g. MKM" />
              </div>
              <div class="swp-field">
                <label id="__swpConsAddrLbl">Delivered To (address)</label>
                <input id="__swpConsAddr" placeholder="e.g. BODI" />
              </div>
              <div class="swp-field" id="__swpViaWrap" style="display:none">
                <label id="__swpViaLbl">Via</label>
                <input id="__swpVia" placeholder="e.g. Kovil" />
              </div>

              <div class="swp-field">
                <label id="__swpDistLbl" class="swp-auto">Distance (km) — tab out to compute</label>
                <input id="__swpDist" placeholder="e.g. 151" type="number" min="1" />
                <div class="swp-hint">Press Tab / Enter / click away → hours + start/end auto-fill</div>
              </div>
              <div class="swp-field">
                <label id="__swpHrsLbl" class="swp-auto">Travel hours</label>
                <input id="__swpHrs" placeholder="e.g. 5 hrs" />
                <div class="swp-hint">Edit to re-derive end time</div>
              </div>
              <div class="swp-field">
                <label id="__swpStartLbl" class="swp-auto">Start date-time</label>
                <input id="__swpStart" placeholder="YYYY-MM-DD HH:mm:ss" />
                <div class="swp-hint">Auto-set to (current time − 1 min) on each distance call</div>
              </div>
              <div class="swp-field">
                <label id="__swpEndLbl">End date-time</label>
                <input id="__swpEnd" placeholder="YYYY-MM-DD HH:mm:ss" />
              </div>
            </div>
            <div class="swp-actions">
              <button class="swp-btn swp-primary" id="__swpApply">${svgIcon('check', 13)} Apply</button>
              <button class="swp-btn swp-danger" id="__swpClear">${svgIcon('close', 13)} Clear</button>
            </div>
            <div class="swp-status" id="__swpStatus"></div>
          </div>
        </div>

        <div class="swp-tabpane" data-pane="mimas">
          <div class="swp-global-lock" data-lock-notice="mimas" role="status" hidden></div>
          <div class="swp-fields">
            <div class="swp-field">
              <label>Username</label>
              <input id="__swpMUser" placeholder="your MIMAS ID" autocomplete="off" autocapitalize="none" spellcheck="false" />
            </div>
            <div class="swp-field">
              <label>Password</label>
              <input id="__swpMPass" type="password" placeholder="••••••••" autocomplete="off" autocapitalize="none" spellcheck="false" />
            </div>
            <label class="swp-toggle-row">
              <input id="__swpOmit" type="checkbox" checked hidden>
              <div class="swp-switch"></div>
              <span>No-auth logout (omit cookies)</span>
            </label>
            <div class="swp-caprow">
              <button class="swp-btn swp-cap" id="__swpCaptcha">Fill CAPTCHA</button>
              <button class="swp-btn swp-danger swp-cap-mini" id="__swpCaptchaRefresh" title="Reload CAPTCHA" aria-label="Reload CAPTCHA">${svgIcon('refresh', 14)}</button>
            </div>
          </div>
          <div class="swp-actions">
            <button class="swp-btn swp-primary" id="__swpMimasRun">Logout → Login</button>
            <button class="swp-btn swp-danger" id="__swpSignout">Sign out</button>
          </div>
          <pre class="swp-log" id="__swpMLog"></pre>
        </div>

        <div class="swp-tabpane" data-pane="api">
          <div class="swp-toolbar" style="flex-shrink:0">
            <button class="swp-btn" id="__swpApiClear">${svgIcon('trash', 13)} Clear</button>
            <button class="swp-btn" id="__swpApiToggleSlow">${svgIcon('clock', 13)} Only slow</button>
          </div>
          <div class="swp-toolbar" style="flex-shrink:0">
            <button class="swp-btn" id="__swpApiJson">JSON</button>
            <button class="swp-btn" id="__swpApiHtml">HTML</button>
            <button class="swp-btn" id="__swpApiExcel">Excel</button>
            <button class="swp-btn" id="__swpApiPdf">PDF</button>
            <span class="swp-status" id="__swpApiStatus" role="status"></span>
          </div>
          <div class="swp-api-list" id="__swpApiList">
            <div class="swp-empty">No API calls captured yet</div>
          </div>
        </div>

        <div class="swp-tabpane" data-pane="history">
          <div class="swp-global-lock" data-lock-notice="history" role="status" hidden></div>
          <div class="swp-toolbar" style="flex-shrink:0">
            <input class="swp-input" id="__swpPdfHistorySearch" placeholder="Search history" />
            <button class="swp-btn" id="__swpPdfHistoryRefresh">${svgIcon('refresh', 13)} Refresh</button>
          </div>
          <div class="swp-hint">Saved to your Firebase account</div>
          <div class="swp-status" id="__swpPdfHistoryStatus" role="status"></div>
          <div class="swp-api-list" id="__swpPdfHistoryList">
            <div class="swp-empty">No PDF data saved yet</div>
          </div>
        </div>

        <div class="swp-tabpane" data-pane="settings">
          <div class="swp-settings-scroll">
            <p class="swp-settings-intro">Panel size is saved to your Firebase account. The built-in design and colors stay unchanged.</p>
            <section class="swp-settings-section">
              <h3 class="swp-settings-title">Panel size</h3>
              <div class="swp-settings-grid">
                <div class="swp-setting-control">
                  <label for="__swpAppearanceWidth">Width (260–700 px)</label>
                  <input id="__swpAppearanceWidth" type="number" min="260" max="700" step="1" />
                </div>
                <div class="swp-setting-control">
                  <label for="__swpAppearanceHeight">Height (300–900 px)</label>
                  <input id="__swpAppearanceHeight" type="number" min="300" max="900" step="1" />
                </div>
              </div>
            </section>
            <section class="swp-settings-section">
              <h3 class="swp-settings-title">Automatic numbering</h3>
              <label class="swp-toggle-row">
                <input id="__swpAutoDispatchNumber" type="checkbox" hidden />
                <div class="swp-switch"></div>
                <span>Dispatch auto-calculate</span>
              </label>
              <label class="swp-toggle-row">
                <input id="__swpAutoTransitNumber" type="checkbox" hidden />
                <div class="swp-switch"></div>
                <span>Transit auto-calculate</span>
              </label>
              <p class="swp-settings-intro">When enabled, opening a row fills its next number. Transit increments the digits before /year.</p>
            </section>
            <section class="swp-settings-section">
              <h3 class="swp-settings-title">Permit numbers</h3>
              <div class="swp-settings-grid">
                <div class="swp-setting-control">
                  <label for="__swpTransitPermitNumber">Transit Permit Number</label>
                  <input id="__swpTransitPermitNumber" type="text" autocomplete="off"
                    placeholder="e.g. THNSY260002206" />
                </div>
                <div class="swp-setting-control">
                  <label for="__swpStonePermitNumber">Stone epermit_number</label>
                  <input id="__swpStonePermitNumber" type="text" autocomplete="off"
                    placeholder="e.g. THN260004022" />
                </div>
              </div>
              <p class="swp-settings-intro">Saved numbers are used for their side when you click Apply on a selected row.</p>
              <div class="swp-setting-actions">
                <button class="swp-btn swp-primary" id="__swpPermitNumbersSave">${svgIcon('check', 12)} Save permit numbers</button>
              </div>
              <div class="swp-status swp-settings-status" id="__swpPermitNumbersStatus" role="status"></div>
            </section>
          </div>
          <div class="swp-setting-actions">
            <button class="swp-btn swp-primary" id="__swpAppearanceSave">${svgIcon('check', 12)} Save</button>
            <button class="swp-btn swp-back" id="__swpAppearanceReset">${svgIcon('refresh', 12)} Reset</button>
            <button class="swp-btn swp-danger" id="__swpAppearanceRemove">${svgIcon('trash', 12)} Remove</button>
          </div>
          <div class="swp-status swp-settings-status" id="__swpAppearanceStatus" role="status"></div>
        </div>

      </div>

    </div>
  `;
  document.body.appendChild(panel);
  const $ = id => panel.querySelector('#' + id);

  const updateLabelIcons = label => {
    if (!label) return;
    const icons = [];
    if (label.classList.contains('swp-locked')) icons.push(`<span class="swp-label-lock">${svgIcon('lock', 10)}</span>`);
    if (label.classList.contains('swp-auto')) icons.push(`<span class="swp-label-auto">${svgIcon('bolt', 10)}</span>`);
    let container = label.querySelector('.swp-label-icons');
    if (!icons.length) {
      container?.remove();
      return;
    }
    if (!container) {
      container = document.createElement('span');
      container.className = 'swp-label-icons';
      label.appendChild(container);
    }
    container.innerHTML = icons.join('');
  };
  panel.querySelectorAll('.swp-field label').forEach(updateLabelIcons);

  const hint = document.createElement('div');
  hint.id = '__swpHint';
  hint.title = 'Ctrl + Shift + Click anywhere to toggle Swap Panel';
  document.body.appendChild(hint);

  /* ═══════════════════════════════════════════════════════
     8b. AUTO-PDF TOGGLE
     ═══════════════════════════════════════════════════════ */
  const autoPdfBtn = $('__swpAutoPdf');
  const paintAutoPdf = () => {
    autoPdfBtn.classList.toggle('on', autoPdfEnabled);
    autoPdfBtn.title = autoPdfEnabled
      ? 'Auto-PDF ON — will click PDF 2 s after Apply (click to disable)'
      : 'Auto-PDF OFF — no automatic PDF (click to enable)';
  };
  autoPdfBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    autoPdfEnabled = !autoPdfEnabled;
    localStorage.setItem(AUTOPDF_KEY, autoPdfEnabled ? '1' : '0');
    paintAutoPdf();
  });
  paintAutoPdf();

  /* ═══════════════════════════════════════════════════════
     9. AUTH ↔ MAIN
     ═══════════════════════════════════════════════════════ */
  let isAuthed = false;

  const loginMsg = (t, ok) => {
    const m = $('__swpLMsg');
    if (!m) return;
    m.textContent = t || '';
    m.className = 'swp-status' + (ok ? ' swp-ok' : ' swp-err');
  };

  const resetLoginForm = () => {
    const btn = $('__swpLGo');
    if (btn) { btn.disabled = false; btn.textContent = 'Sign in'; }
    const passEl = $('__swpLPass');
    if (passEl) passEl.value = '';
    loginMsg('');
  };

  const showAuthUI = () => {
    $('__swpAuthWrap').style.display = 'flex';
    $('__swpMainWrap').style.display = 'none';
    $('__swpTitle').textContent = 'BYPASS MENU LOGIN';
    panel.classList.add('swp-auth');
    resetLoginForm();
  };

  const showMainUI = () => {
    $('__swpAuthWrap').style.display = 'none';
    $('__swpMainWrap').style.display = 'flex';
    $('__swpTitle').textContent = 'Swap Panel';
    panel.classList.remove('swp-auth');
  };

  async function doFirebaseLogin() {
    const emailEl = $('__swpLEmail');
    const passEl  = $('__swpLPass');
    if (!emailEl || !passEl) return;
    let email = emailEl.value.trim();
    const pass = passEl.value;
    if (email && !email.includes('@')) email += '@gmail.com';
    if (!email || !pass) { loginMsg('Email and password required'); return; }
    const btn = $('__swpLGo');
    btn.disabled = true;
    btn.textContent = 'Signing in…';
    loginMsg('');
    try {
      await auth.signInWithEmailAndPassword(email, pass);
      loginMsg('Login success', true);
    } catch (e) {
      const map = {
        'auth/invalid-email': 'Invalid email',
        'auth/user-not-found': 'User not found',
        'auth/wrong-password': 'Wrong password',
        'auth/invalid-credential': 'Wrong email or password',
        'auth/too-many-requests': 'Too many attempts, try later',
        'auth/operation-not-allowed': 'Email/Password sign-in is disabled in Firebase',
        'auth/unauthorized-domain': 'This domain is not authorized in Firebase'
      };
      loginMsg(map[e.code] || e.message);
      btn.disabled = false;
      btn.textContent = 'Sign in';
    }
  }

  $('__swpLGo').onclick = doFirebaseLogin;
  $('__swpLPass').addEventListener('keydown', e => {
    if (e.key === 'Enter') doFirebaseLogin();
  });

  /* ═══════════════════════════════════════════════════════
     10. SHOW / HIDE + UNIFIED TOGGLE
     ═══════════════════════════════════════════════════════ */
  const hidePanel = () => {
    panel.classList.add('swp-hidden');
    recordSwapActivity('panel_hidden');
  };
  const togglePanel = () => {
    panel.classList.toggle('swp-hidden');
    if (panel.classList.contains('swp-hidden')) {
      recordSwapActivity('panel_hidden');
    } else {
      recordSwapActivity('panel_shown');
    }
  };

  $('__swpClose').onclick = (e) => { e.stopPropagation(); hidePanel(); };

  document.addEventListener('click', (e) => {
    if (!e.ctrlKey || !e.shiftKey) return;
    if (panel.contains(e.target) && !panel.classList.contains('swp-hidden')) return;
    e.preventDefault();
    e.stopPropagation();
    togglePanel();
  }, true);

  hint.addEventListener('click', (e) => {
    if (e.ctrlKey && e.shiftKey) {
      e.preventDefault();
      togglePanel();
    }
  });

  /* ═══════════════════════════════════════════════════════
   11. DRAG (Mouse + Touch Support)
   ═══════════════════════════════════════════════════════ */
(function makeDraggable() {
  let isDragging = false, startX, startY, startLeft, startTop;

  const isInteractive = (target) =>
    target.closest('button, input, select, .swp-list, .swp-row, .swp-api-list, .swp-field input, .swp-field select');

  const beginDrag = (clientX, clientY) => {
    isDragging = true;
    startX = clientX; startY = clientY;
    const rect = panel.getBoundingClientRect();
    startLeft = rect.left; startTop = rect.top;
    panel.style.right = 'auto'; panel.style.bottom = 'auto';
    panel.style.left = startLeft + 'px'; panel.style.top = startTop + 'px';
    panel.style.transition = 'none';
    document.body.style.cursor = 'grabbing';
    document.body.style.userSelect = 'none';
  };

  const moveDrag = (clientX, clientY) => {
    if (!isDragging) return;
    panel.style.left = (startLeft + clientX - startX) + 'px';
    panel.style.top  = (startTop  + clientY - startY) + 'px';
  };

  const endDrag = () => {
    if (!isDragging) return;
    isDragging = false;
    panel.style.transition = '';
    document.body.style.cursor = '';
    document.body.style.userSelect = '';
  };

  /* ── Mouse events (PC) ── */
  panel.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return;
    if (isInteractive(e.target)) return;
    beginDrag(e.clientX, e.clientY);
    e.preventDefault();
  });

  document.addEventListener('mousemove', (e) => {
    moveDrag(e.clientX, e.clientY);
  });

  document.addEventListener('mouseup', endDrag);

  /* ── Touch events (Mobile) ── */
  panel.addEventListener('touchstart', (e) => {
    if (isInteractive(e.target)) return;
    const t = e.touches[0];
    beginDrag(t.clientX, t.clientY);
  }, { passive: true });

  document.addEventListener('touchmove', (e) => {
    if (!isDragging) return;
    const t = e.touches[0];
    moveDrag(t.clientX, t.clientY);
    e.preventDefault(); // prevent page scroll while dragging
  }, { passive: false });

  document.addEventListener('touchend', endDrag);
  document.addEventListener('touchcancel', endDrag);
})();

  /* ═══════════════════════════════════════════════════════
     12. MAIN TABS
     ═══════════════════════════════════════════════════════ */
  panel.querySelectorAll('.swp-tab[data-tab]').forEach(tab => {
    tab.onclick = () => {
      panel.querySelectorAll('.swp-tab[data-tab]').forEach(t => t.classList.remove('swp-active'));
      panel.querySelectorAll('.swp-tabpane[data-pane]').forEach(p => p.classList.remove('swp-active'));
      tab.classList.add('swp-active');
      const pane = panel.querySelector(`.swp-tabpane[data-pane="${tab.dataset.tab}"]`);
      if (pane) pane.classList.add('swp-active');
      if (tab.dataset.tab === 'history') renderPdfHistory();
      recordSwapActivity(`opened_tab_${tab.dataset.tab}`);
    };
  });

  /* ═══════════════════════════════════════════════════════
     13. PAGE SWAP
     ═══════════════════════════════════════════════════════ */
  const showPage = (page) => {
    $('__swpPageList').classList.toggle('swp-current', page === 'list');
    $('__swpPageEdit').classList.toggle('swp-current', page === 'edit');
    recordSwapActivity(`opened_swap_${page}`);
  };
  $('__swpBack').onclick = () => showPage('list');

  /* ═══════════════════════════════════════════════════════
     14. AUTO TIME HELPERS
     ═══════════════════════════════════════════════════════ */
  const pad2 = n => String(n).padStart(2, '0');

  const parseStore = (s) => {
    if (!s) return null;
    const m = String(s).trim().match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/);
    if (!m) return null;
    return new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0));
  };
  const fmtStore = (d) => {
    if (!(d instanceof Date) || isNaN(d)) return '';
    return `${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;
  };

  const formatMinutes = (totalMinutes) => {
    const m = Math.max(0, Math.round(totalMinutes));
    const h = Math.floor(m / 60);
    const mm = m % 60;
    if (h && mm) return `${h} hrs ${mm} mins`;
    if (h) return `${h} hrs`;
    return `${mm} mins`;
  };

  const parseHoursToMinutes = (s) => {
    if (!s) return 0;
    let total = 0;
    const hr  = String(s).match(/(\d+(?:\.\d+)?)\s*hrs?/i);
    const min = String(s).match(/(\d+)\s*mins?/i);
    if (hr)  total += parseFloat(hr[1]) * 60;
    if (min) total += parseInt(min[1], 10);
    if (!hr && !min) {
      const n = parseFloat(s);
      if (!isNaN(n)) total = n * 60;
    }
    return Math.round(total);
  };

  /* ── GPS CHECK — silent background lookup ── */
  const GPS_CACHE = Object.create(null);

  const checkVehicleGps = async (rawPlate) => {
    const plate = String(rawPlate || '').toUpperCase().trim();
    if (!plate || plate.length < 5) return null;
    if (!/^[A-Z]{2}[0-9A-Z]/.test(plate)) return null;
    if (GPS_CACHE[plate]) return GPS_CACHE[plate];

    const liveComp   = getFreshComp() || comp;
    const liveRegion = liveComp?.regionService || region;
    if (!liveRegion?.getVehicleList) {
      dbgWarn('[GPS] getVehicleList not available');
      return null;
    }

    try {
      const res = await new Promise((resolve, reject) =>
        liveRegion.getVehicleList(plate).subscribe({ next: resolve, error: reject })
      );

      const rows = Array.isArray(res?.Data) ? res.Data
                 : Array.isArray(res?.Data?.items) ? res.Data.items
                 : Array.isArray(res?.Data?.records) ? res.Data.records
                 : [];
      const row = rows.find(r =>
        String(r.vehicle_register_number || '').toUpperCase().trim() === plate
      );

      if (!row) {
        GPS_CACHE[plate] = { found: false, plate };
        return GPS_CACHE[plate];
      }

      const result = {
        found:        true,
        plate:        row.vehicle_register_number || plate,
        installed:    Number(row.isinstalled) === 1,
        installed_on: row.installed_on || '',
        owner:        row.owner_name || '',
        contact:      row.owner_contact || '',
        raw:          row,
      };
      GPS_CACHE[plate] = result;
      return result;
    } catch (e) {
      dbgWarn('[GPS] lookup failed for', plate, e?.message || e);
      return null;
    }
  };

  document.getElementById('__swpGpsDialog')?.remove();
  const gpsDialog = document.createElement('dialog');
  gpsDialog.id = '__swpGpsDialog';
  gpsDialog.innerHTML = `
    <div class="swp-gps-dialog-content">
      <div class="swp-gps-dialog-icon" id="__swpGpsDialogIcon">${svgIcon('alert', 20)}</div>
      <div class="swp-gps-dialog-copy">
        <h2>GPS Alert</h2>
        <p id="__swpGpsDialogMessage"></p>
      </div>
    </div>
    <div class="swp-gps-dialog-actions">
      <button type="button" id="__swpGpsDialogClose" autofocus>OK</button>
    </div>
  `;
  document.body.appendChild(gpsDialog);
  const gpsDialogMessage = gpsDialog.querySelector('#__swpGpsDialogMessage');
  const gpsDialogIcon = gpsDialog.querySelector('#__swpGpsDialogIcon');
  gpsDialog.setAttribute('aria-labelledby', '__swpGpsDialogTitle');
  gpsDialog.setAttribute('aria-describedby', '__swpGpsDialogMessage');
  gpsDialog.querySelector('.swp-gps-dialog-copy h2').id = '__swpGpsDialogTitle';
  gpsDialog.querySelector('#__swpGpsDialogClose').addEventListener('click', () => gpsDialog.close());

  const showGpsAlert = (result, plate) => {
    let message;
    let state = 'warn';
    if (!result) {
      message = `GPS status unavailable for ${plate}.`;
    } else if (!result.found) {
      message = `GPS record not found for ${plate}.`;
      state = 'err';
    } else if (result.installed) {
      message = `GPS INSTALLED\nVehicle: ${result.plate}\nInstalled on: ${result.installed_on || '-'}\nOwner: ${result.owner || '-'}\nContact: ${result.contact || '-'}`;
      state = 'ok';
    } else {
      message = `GPS NOT INSTALLED\nVehicle: ${result.plate}\nOwner: ${result.owner || '-'}\nContact: ${result.contact || '-'}`;
    }
    gpsDialogMessage.textContent = message;
    gpsDialog.dataset.state = state;
    gpsDialogIcon.innerHTML = svgIcon(state === 'ok' ? 'check' : 'alert', 20);
    if (!gpsDialog.open) gpsDialog.showModal();
  };

  const wireGpsCheckOnField = (fieldEl) => {
    if (!fieldEl || fieldEl.__gpsWired) return;
    fieldEl.__gpsWired = true;

    let lastChecked = '';
    let checkTimer = null;
    fieldEl.__gpsReset = () => { lastChecked = ''; };

    const runCheck = async () => {
      clearTimeout(checkTimer);
      checkTimer = null;
      const plate = fieldEl.value.trim().toUpperCase();
      if (!plate || plate === lastChecked) return;
      lastChecked = plate;
      const result = await checkVehicleGps(plate);
      if (fieldEl.value.trim().toUpperCase() !== plate) return;
      showGpsAlert(result, plate);
    };

    fieldEl.addEventListener('blur', runCheck);
    fieldEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); fieldEl.blur(); }
    });
    fieldEl.addEventListener('input', () => {
      const plate = fieldEl.value.trim().toUpperCase();
      if (plate !== lastChecked) {
        lastChecked = '';
      }
      clearTimeout(checkTimer);
      if (fieldEl.id === '__swpSearch' && plate.length >= 9 && /^[A-Z]{2}[0-9A-Z]/.test(plate)) {
        checkTimer = setTimeout(runCheck, 700);
      }
    });
  };

  wireGpsCheckOnField($('__swpVeh'));
  wireGpsCheckOnField($('__swpSearch'));

  const resetGpsGate = () => {
    const el = $('__swpVeh');
    if (el && el.__gpsReset) el.__gpsReset();
  };

  let editState = {
    rowRef: null,
    cached: null,
    originalDistance: '',
    originalHours: '',
    originalStart: '',
    originalEnd: '',
    lastComputedMinutes: null,
    liveFormSubs: [],
    liveFormRef: null,
    liveDistCtrl: null,
    liveHrsCtrl: null,
    liveStartCtrl: null,
    liveEndCtrl: null
  };

  let isMirroring = false;
  const mirror = (fn) => {
    if (isMirroring) return;
    isMirroring = true;
    try { fn(); } finally { setTimeout(() => { isMirroring = false; }, 0); }
  };

  const setFieldAuto = (el, on) => {
    if (!el) return;
    el.classList.toggle('swp-autofilled', !!on);
  };

  const START_OFFSET_MS = 60 * 1000;
  const setStartToNow = () => {
    const now = new Date(Date.now() - START_OFFSET_MS);
    const s = fmtStore(now);
    $('__swpStart').value = s;
    setFieldAuto($('__swpStart'), true);
    return s;
  };

  const pushStartToLiveForm = () => {
    if (!editState.liveStartCtrl || isMirroring) return;
    try {
      isMirroring = true;
      editState.liveStartCtrl.setValue($('__swpStart').value);
      editState.liveStartCtrl.markAsDirty?.();
      editState.liveStartCtrl.markAsTouched?.();
      setTimeout(() => { isMirroring = false; }, 0);
    } catch { isMirroring = false; }
  };

  const recalcEndFromStartAndMinutes = () => {
    const startStr = $('__swpStart').value.trim();
    const mins = editState.lastComputedMinutes;
    if (mins == null || !startStr) return;
    const start = parseStore(startStr);
    if (!start) return;
    const end = new Date(start.getTime() + mins * 60000);
    $('__swpEnd').value = fmtStore(end);
    setFieldAuto($('__swpEnd'), true);
  };

  const getLiveForm = () => {
    if (typeof ng === 'undefined' || !ng.getOwningComponent) return null;
    const candidates = [
      'form input[formcontrolname]',
      'mat-dialog-container input[formcontrolname]',
      'mat-card input[formcontrolname]',
      'input[formcontrolname="kilo_meter"]',
      'input[formcontrolname="travel_distance"]'
    ];
    for (const sel of candidates) {
      const el = document.querySelector(sel);
      if (!el) continue;
      try {
        const c = ng.getOwningComponent(el);
        let node = c;
        for (let i = 0; i < 6 && node; i++) {
          for (const key of ['form', 'dispatchForm', 'editForm', 'formGroup', 'dispatchFormGroup', 'passForm']) {
            const fg = node[key];
            if (fg && typeof fg.get === 'function' && fg.controls) return fg;
          }
          node = Object.getPrototypeOf(node);
        }
      } catch {}
    }
    return null;
  };

  const teardownLiveForm = () => {
    editState.liveFormSubs.forEach(s => { try { s.unsubscribe(); } catch {} });
    editState.liveFormSubs = [];
    editState.liveFormRef = null;
    editState.liveDistCtrl = null;
    editState.liveHrsCtrl = null;
    editState.liveStartCtrl = null;
    editState.liveEndCtrl = null;
  };

  const bindLiveForm = () => {
    teardownLiveForm();
    const form = getLiveForm();
    if (!form) return false;

    const distCtrl  = form.get('travel_distance')  || form.get('kilo_meter') || form.get('distance');
    const hrsCtrl   = form.get('travel_hours')     || form.get('hours');
    const startCtrl = form.get('start_datetime')   || form.get('start_date');
    const endCtrl   = form.get('end_datetime')     || form.get('end_date');

    if (!distCtrl && !hrsCtrl && !endCtrl) return false;

    editState.liveFormRef   = form;
    editState.liveDistCtrl  = distCtrl;
    editState.liveHrsCtrl   = hrsCtrl;
    editState.liveStartCtrl = startCtrl;
    editState.liveEndCtrl   = endCtrl;

    const subs = editState.liveFormSubs;
    const track = (s) => { subs.push(s); window.__swapLiveSubs.push(s); };

    if (distCtrl) {
      track(distCtrl.valueChanges.subscribe(v => {
        if (v == null) return;
        const sv = String(v);
        if (isMirroring) return;
        mirror(() => {
          if (sv !== $('__swpDist').value) $('__swpDist').value = sv;
          setFieldAuto($('__swpDist'), true);
        });
      }));
    }

    if (hrsCtrl) {
      track(hrsCtrl.valueChanges.subscribe(v => {
        if (isMirroring || v == null || v === '') return;
        mirror(() => {
          const sv = String(v);
          $('__swpHrs').value = sv;
          setFieldAuto($('__swpHrs'), true);
          const mins = parseHoursToMinutes(sv);
          if (mins) {
            editState.lastComputedMinutes = mins;
            if ($('__swpStart').value.trim()) recalcEndFromStartAndMinutes();
          }
        });
      }));
    }

    if (startCtrl) {
      track(startCtrl.valueChanges.subscribe(v => {
        if (isMirroring || v == null || v === '') return;
        mirror(() => {
          $('__swpStart').value = String(v);
          setFieldAuto($('__swpStart'), true);
          recalcEndFromStartAndMinutes();
        });
      }));
    }

    if (endCtrl) {
      track(endCtrl.valueChanges.subscribe(v => {
        if (isMirroring || v == null || v === '') return;
        mirror(() => {
          $('__swpEnd').value = String(v);
          setFieldAuto($('__swpEnd'), true);
        });
      }));
    }

    return true;
  };

  const waitForMinutesResponse = (distanceKm, sinceMs, timeoutMs = 4000) => new Promise(resolve => {
    const target = Number(distanceKm);
    const start = Date.now();
    const seenCount = (window.__MINUTE_RESPONSES || []).length;
    const tick = () => {
      const arr = window.__MINUTE_RESPONSES || [];
      for (let i = seenCount; i < arr.length; i++) {
        const rec = arr[i];
        if (!rec || rec.at < sinceMs) continue;
        if (rec.kilo_meter == null) continue;
        if (Math.abs(Number(rec.kilo_meter) - target) > 0.001) continue;
        const res = rec.res;
        if (res && res.isSuccess && res.Data) {
          const isGT = editState.cached?.mineral_type == 1;
          const hourVal = isGT ? res.Data.gt_hour : res.Data.hour;
          const raw = parseFloat(hourVal);
          if (!isNaN(raw) && raw > 0) return resolve(Math.round(raw * 60));
        }
      }
      if (Date.now() - start >= timeoutMs) return resolve(null);
      setTimeout(tick, 80);
    };
    tick();
  });

  const computeMinutesForDistance = (distance, applicationId) => {
    return new Promise(resolve => {
      const d = parseFloat(distance);
      if (!d || d <= 0) return resolve(null);

      let fallbackRate = 30;
      const od = parseFloat(editState.originalDistance);
      const om = parseHoursToMinutes(editState.originalHours);
      if (od > 0 && om > 0) fallbackRate = od / (om / 60);
      const fallback = () => resolve(Math.max(1, Math.round((d / fallbackRate) * 60)));

      try {
        if (!region || typeof region.gethrbydistance !== 'function') return fallback();
        const params = { kilo_meter: d, application_id: applicationId };
        const obs = region.gethrbydistance(params);
        const sub = obs.subscribe({
          next: res => {
            try { sub && sub.unsubscribe && sub.unsubscribe(); } catch {}
            if (res && res.isSuccess && res.Data) {
              const isGT = editState.cached?.mineral_type == 1;
              const hourVal = isGT ? res.Data.gt_hour : res.Data.hour;
              const raw = parseFloat(hourVal);
              if (!isNaN(raw) && raw > 0) return resolve(Math.round(raw * 60));
            }
            fallback();
          },
          error: () => { try { sub && sub.unsubscribe && sub.unsubscribe(); } catch {} fallback(); }
        });
      } catch (e) {
        fallback();
      }
    });
  };

  const scheduleDistanceRecalc = async () => {
    const raw = $('__swpDist').value.trim();
    const d = parseFloat(raw);
    if (!d || d <= 0) { editState.lastComputedMinutes = null; return; }

    if (editState.liveDistCtrl) {
      const t0 = Date.now();

      isMirroring = true;
      try {
        editState.liveDistCtrl.setValue(d, { emitEvent: true });
        editState.liveDistCtrl.markAsDirty?.();
        editState.liveDistCtrl.markAsTouched?.();
      } catch (e) {
        isMirroring = false;
        console.warn('[swap] setValue failed:', e.message);
        return;
      }

      setStatus('waiting for /api/get/minutes…', '');
      const mins = await waitForMinutesResponse(d, t0, 4000);

      setTimeout(() => { isMirroring = false; }, 0);

      if (mins != null) {
        editState.lastComputedMinutes = mins;
        mirror(() => {
          $('__swpHrs').value = formatMinutes(mins);
          setFieldAuto($('__swpHrs'), true);
        });

        setStartToNow();
        pushStartToLiveForm();
        recalcEndFromStartAndMinutes();

        setStatus('hours from site /api/get/minutes (start = now − 1 min)', 'ok');
      } else {
        const fb = await computeMinutesForDistance(
          d,
          editState.cached?.application_id ?? editState.rowRef?.application_id
        );
        if (fb != null) {
          editState.lastComputedMinutes = fb;
          mirror(() => {
            $('__swpHrs').value = formatMinutes(fb);
            setFieldAuto($('__swpHrs'), true);
          });

          setStartToNow();
          pushStartToLiveForm();
          recalcEndFromStartAndMinutes();

          setStatus('site timed out — used fallback (start = now − 1 min)', 'warn');
        } else {
          setStatus('no hours returned — enter hours manually', 'err');
        }
      }
      return;
    }

    const appId = editState.cached?.application_id ?? editState.rowRef?.application_id;
    const mins  = await computeMinutesForDistance(d, appId);
    if (mins == null) return;
    editState.lastComputedMinutes = mins;
    $('__swpHrs').value = formatMinutes(mins);
    setFieldAuto($('__swpHrs'), true);

    setStartToNow();
    pushStartToLiveForm();
    recalcEndFromStartAndMinutes();
  };

  const onHoursTyped = () => {
    const mins = parseHoursToMinutes($('__swpHrs').value);
    if (!mins) { editState.lastComputedMinutes = null; return; }
    editState.lastComputedMinutes = mins;
    setFieldAuto($('__swpHrs'), true);
    recalcEndFromStartAndMinutes();
    if (editState.liveHrsCtrl && !isMirroring) {
      try {
        isMirroring = true;
        editState.liveHrsCtrl.setValue($('__swpHrs').value);
        setTimeout(() => { isMirroring = false; }, 0);
      } catch { isMirroring = false; }
    }
  };

  const onStartTyped = () => {
    setFieldAuto($('__swpStart'), false);
    setFieldAuto($('__swpEnd'), false);
    recalcEndFromStartAndMinutes();
    if (editState.liveStartCtrl && !isMirroring) {
      try {
        isMirroring = true;
        editState.liveStartCtrl.setValue($('__swpStart').value);
        setTimeout(() => { isMirroring = false; }, 0);
      } catch { isMirroring = false; }
    }
  };

  /* ═══════════════════════════════════════════════════════
     15. API LOG RENDER
     ═══════════════════════════════════════════════════════ */
  function escapeApiHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, ch => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[ch]);
  }

  function renderApiLog() {
    const listEl = $('__swpApiList');
    if (!listEl) return;
    const count = $('__swpApiCount');
    if (count) count.textContent = API_LOG.length;
    const shown = apiOnlySlow ? API_LOG.filter(e => e.ms >= SLOW_MS) : API_LOG;
    if (!shown.length) {
      listEl.innerHTML = '<div class="swp-empty">No API calls captured yet</div>';
      return;
    }
    listEl.innerHTML = shown.map(e => {
      let cls = '', msCls = 'swp-ok';
      if (e.ms >= 1000)         { cls = 'swp-very-slow'; msCls = 'swp-err'; }
      else if (e.ms >= SLOW_MS) { cls = 'swp-slow';      msCls = 'swp-warn'; }
      if (!e.ok)                { cls = 'swp-err';       msCls = 'swp-err'; }
      let known = '';
      if (/\/api\/list\/dispatchslips/.test(e.url)) known = 'stone';
      if (/\/api\/list\/transitpass/.test(e.url))   known = 'transit';
      const shortUrl = escapeApiHtml(String(e.url || '').replace(/^https?:\/\/[^/]+/, ''));
      const response = e.response;
      const responseBody = response
        ? escapeApiHtml(response.body) + (response.truncated ? '\n\n[Response truncated]' : '')
        : 'Loading response…';
      const responseType = response?.contentType
        ? `<div class="swp-api-response-type">${escapeApiHtml(response.contentType)}</div>`
        : '';
      const canCopyResponse = !!response?.available;
      return `<div class="swp-api-row ${cls}" data-known="${known}" title="${escapeApiHtml(e.url)}">
        <div class="swp-api-head">
          <span class="swp-api-method">${escapeApiHtml(e.method)}</span>
          <span class="swp-api-url">${shortUrl}</span>
          <span class="swp-api-ms ${msCls}">${escapeApiHtml(e.ms)}ms</span>
        </div>
        <div class="swp-api-meta">status ${escapeApiHtml(e.status)}</div>
        <details class="swp-api-response" data-api-entry="${e.id}"${expandedApiEntries.has(e.id) ? ' open' : ''}>
          <summary>View response</summary>
          ${responseType}
          <div class="swp-api-response-actions">
            <button class="swp-btn swp-api-copy" type="button" data-api-entry="${e.id}"${canCopyResponse ? '' : ' disabled'}>Copy response</button>
          </div>
          <pre class="swp-api-response-body">${responseBody}</pre>
        </details>
      </div>`;
    }).join('');
    listEl.querySelectorAll('.swp-api-response').forEach(details => {
      details.addEventListener('toggle', () => {
        const id = Number(details.dataset.apiEntry);
        if (details.open) expandedApiEntries.add(id);
        else expandedApiEntries.delete(id);
      });
    });
  }
  $('__swpApiToggleSlow').onclick = (e) => {
    apiOnlySlow = !apiOnlySlow;
    e.currentTarget.innerHTML = `${svgIcon('clock', 13)} ${apiOnlySlow ? 'Show all' : 'Only slow'}`;
    renderApiLog();
  };

  const setApiStatus = (message, kind = '') => {
    const el = $('__swpApiStatus');
    if (!el) return;
    renderStatus(el, message, kind);
    el.className = 'swp-status' + (kind ? ' swp-' + kind : '');
  };

  const copyText = async text => {
    if (navigator.clipboard?.writeText && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return;
    }
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
    document.body.appendChild(textarea);
    let copied = false;
    try {
      textarea.select();
      copied = document.execCommand('copy');
    } finally {
      textarea.remove();
    }
    if (!copied) throw new Error('Clipboard access is unavailable');
  };

  $('__swpApiList').addEventListener('click', async event => {
    const button = event.target.closest('.swp-api-copy');
    if (!button || button.disabled) return;
    const entry = API_LOG.find(item => item.id === Number(button.dataset.apiEntry));
    if (!entry?.response?.available) {
      setApiStatus('This response is not available to copy.', 'err');
      return;
    }
    button.disabled = true;
    try {
      const suffix = entry.response.truncated ? '\n\n[Response truncated]' : '';
      await copyText(entry.response.body + suffix);
      button.textContent = 'Copied';
      setApiStatus('API response copied to clipboard.', 'ok');
      setTimeout(() => {
        if (button.isConnected) button.textContent = 'Copy response';
      }, 1500);
    } catch (error) {
      setApiStatus(`Could not copy response: ${error?.message || error}`, 'err');
    } finally {
      button.disabled = false;
    }
  });

  const getExportApiRows = () =>
    (apiOnlySlow ? API_LOG.filter(entry => entry.ms >= SLOW_MS) : API_LOG)
      .map(({ id, ...entry }) => entry);

  const makeApiReportHtml = (entries, title) => {
    const responseHtml = entry => {
      const response = entry.response;
      const body = response
        ? response.body + (response.truncated ? '\n\n[Response truncated]' : '')
        : 'Response capture pending.';
      const type = response?.contentType
        ? `<div>${escapeApiHtml(response.contentType)}</div>`
        : '';
      return `${type}<pre>${escapeApiHtml(body)}</pre>`;
    };
    const rows = entries.map(entry => `<tr>
      <td>${escapeApiHtml(new Date(entry.at || Date.now()).toLocaleString())}</td>
      <td>${escapeApiHtml(entry.method)}</td>
      <td>${escapeApiHtml(entry.url)}</td>
      <td>${escapeApiHtml(entry.ms)}</td>
      <td>${entry.ok ? 'Yes' : 'No'}</td>
      <td>${escapeApiHtml(entry.status)}</td>
      <td>${responseHtml(entry)}</td>
    </tr>`).join('');
    return `<!doctype html><html><head><meta charset="utf-8"><title>${escapeApiHtml(title)}</title>
      <style>body{font:12px Arial,sans-serif;padding:20px}h1{font-size:18px}
      table{border-collapse:collapse;width:100%}th,td{border:1px solid #bbb;padding:5px;text-align:left}
      th{background:#eee}td:nth-child(3){word-break:break-all}td:last-child{min-width:320px}
      pre{white-space:pre-wrap;word-break:break-word;margin:4px 0;font:10px/1.35 Consolas,monospace}</style></head><body>
      <h1>${escapeApiHtml(title)}</h1><p>${entries.length} API entries</p>
      <table><thead><tr><th>Time</th><th>Method</th><th>URL</th><th>Duration (ms)</th><th>OK</th><th>Status</th><th>Response</th></tr></thead>
      <tbody>${rows || '<tr><td colspan="7">No API entries</td></tr>'}</tbody></table></body></html>`;
  };

  const downloadApiFile = (content, mime, filename) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const apiExportName = extension =>
    `api-log-${new Date().toISOString().replace(/[:.]/g, '-')}.${extension}`;

  $('__swpApiJson').onclick = () => {
    const entries = getExportApiRows();
    downloadApiFile(JSON.stringify({ exportedAt: new Date().toISOString(), entries }, null, 2),
      'application/json;charset=utf-8', apiExportName('json'));
    setApiStatus(`Downloaded ${entries.length} JSON entr${entries.length === 1 ? 'y' : 'ies'}`, 'ok');
  };

  $('__swpApiHtml').onclick = () => {
    const entries = getExportApiRows();
    downloadApiFile(makeApiReportHtml(entries, 'API Log'), 'text/html;charset=utf-8', apiExportName('html'));
    setApiStatus(`Downloaded ${entries.length} HTML entr${entries.length === 1 ? 'y' : 'ies'}`, 'ok');
  };

  $('__swpApiExcel').onclick = () => {
    const entries = getExportApiRows();
    downloadApiFile(makeApiReportHtml(entries, 'API Log'),
      'application/vnd.ms-excel;charset=utf-8', apiExportName('xls'));
    setApiStatus(`Downloaded Excel-compatible file (${entries.length} entries)`, 'ok');
  };

  $('__swpApiPdf').onclick = () => {
    const entries = getExportApiRows();
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      setApiStatus('PDF window blocked — allow pop-ups and retry', 'err');
      return;
    }
    printWindow.document.open();
    printWindow.document.write(makeApiReportHtml(entries, 'API Log'));
    printWindow.document.close();
    setTimeout(() => {
      printWindow.focus();
      printWindow.print();
    }, 300);
    setApiStatus('Print dialog opened — choose Save as PDF', 'ok');
  };

  $('__swpApiClear').onclick = () => {
    API_LOG.length = 0;
    renderApiLog();
    setApiStatus('Current API log cleared', 'ok');
  };

  const setPdfHistoryStatus = (message, kind = '') => {
    const el = $('__swpPdfHistoryStatus');
    if (!el) return;
    renderStatus(el, message, kind);
    el.className = 'swp-status' + (kind ? ' swp-' + kind : '');
  };

  const getPdfHistoryRef = async () => {
    if (isPageLocked('history')) throw new Error('PDF history is locked by administrator');
    const user = auth.currentUser;
    if (!user?.uid) throw new Error('Sign in to save PDF history to Firebase');
    if (typeof firebase.database !== 'function') {
      await loadScript(firebaseScriptUrl('firebase-database'));
    }
    if (typeof firebaseApp.database !== 'function') {
      throw new Error('Firebase Realtime Database did not initialize');
    }
    if (auth.currentUser?.uid !== user.uid) {
      throw new Error('Firebase account changed before PDF history access');
    }
    return firebaseApp.database().ref(`users/${user.uid}/pdfHistory`);
  };

  const syncPdfHistoryAdminIndex = async historyRef => {
    if (isPageLocked('history')) throw new Error('PDF history is locked by administrator');
    const user = auth.currentUser;
    if (!user?.uid) throw new Error('Sign in to sync PDF history');
    const historySnapshot = await historyRef.once('value');
    const history = historySnapshot.val() || {};
    const indexRef = firebaseApp.database().ref(`controls/pdfHistoryIndex/${user.uid}`);
    const indexSnapshot = await indexRef.once('value');
    const indexed = indexSnapshot.val() || {};
    const updates = {};
    Object.entries(history).forEach(([key, record]) => {
      if (indexed[key] == null) {
        updates[`controls/pdfHistoryIndex/${user.uid}/${key}`] = {
          passCode: record?.passCode || 'PDF data',
          side: record?.side || 'unknown',
          savedAt: record?.savedAt || 0,
          method: record?.method || 'PDF'
        };
      }
    });
    if (Object.keys(updates).length) await firebaseApp.database().ref().update(updates);
  };

  const clonePdfHistoryValue = value => {
    const ancestors = [];
    const serialized = JSON.stringify(value, function (key, item) {
      if (typeof item === 'function' || typeof item === 'undefined') return undefined;
      if (typeof item === 'bigint') return String(item);
      if (item && typeof item === 'object') {
        while (ancestors.length && ancestors[ancestors.length - 1] !== this) ancestors.pop();
        if (ancestors.includes(item)) return undefined;
        ancestors.push(item);
      }
      return item;
    });
    if (serialized === undefined) throw new Error('PDF data could not be serialized');
    return JSON.parse(serialized);
  };
  const getPdfHistorySignature = (side, data) => {
    const serialized = JSON.stringify([side, data]);
    let hash = 2166136261;
    for (let index = 0; index < serialized.length; index++) {
      hash = Math.imul(hash ^ serialized.charCodeAt(index), 16777619);
    }
    return `${side}:${(hash >>> 0).toString(36)}:${serialized.length}`;
  };
  const collectPdfPassRows = (value, rows = [], seen = new WeakSet(), depth = 0) => {
    if (!value || typeof value !== 'object' || depth > 8 || seen.has(value)) return rows;
    seen.add(value);
    if (Array.isArray(value)) {
      value.forEach(item => collectPdfPassRows(item, rows, seen, depth + 1));
      return rows;
    }
    const looksLikePass = (
      'vehicle_number' in value || 'dispatch_id' in value || 'pass_code' in value ||
      'transit_id' in value || 'transit_number' in value || 'epermit_number' in value
    );
    if (looksLikePass) {
      rows.push(value);
      return rows;
    }
    Object.keys(value).forEach(key => collectPdfPassRows(value[key], rows, seen, depth + 1));
    return rows;
  };
  const reportPdfHistoryError = error => {
    console.error('[swap] PDF history save failed:', error);
    setPdfHistoryStatus(`PDF history save failed: ${error?.message || error}`, 'err');
  };

  const savePdfHistory = async (args, methodName) => {
    if (isPageLocked('history')) {
      setPdfHistoryStatus('PDF history is locked by administrator; this entry was not saved.', 'err');
      return;
    }
    const rows = collectPdfPassRows(args);
    if (!rows.length && SWAPS.targetId != null) {
      const selectedRow = listRows.find(row => String(row.id) === String(SWAPS.targetId));
      if (selectedRow) rows.push(selectedRow);
    }
    const payloads = rows.length ? rows : [args];
    const pdfData = clonePdfHistoryValue(args);
    const historyRef = await getPdfHistoryRef();
    const user = auth.currentUser;
    if (!user?.uid) throw new Error('Sign in to save PDF history to Firebase');
    let savedCount = 0;
    let duplicateCount = 0;
    let indexSyncError = null;

    for (const payload of payloads) {
      if (isPageLocked('history')) throw new Error('PDF history was locked before the entry could be saved');
      const data = clonePdfHistoryValue(payload);
      const side = currentSide === 'stone' || currentSide === 'transit'
        ? currentSide
        : (data?.transit_id || data?.transit_number || data?.transit_no || data?.pass_code ? 'transit' : 'stone');
      const signature = getPdfHistorySignature(side, data);
      if (recentPdfHistoryWrites.has(signature)) {
        duplicateCount++;
        continue;
      }
      const passCode = data?.pass_code || data?.transit_no || data?.dispatch_id || data?.sp_no || data?.id;
      const record = {
        savedAt: Date.now(),
        side,
        passCode: passCode == null ? 'PDF data' : String(passCode),
        method: String(methodName),
        isPass: rows.length > 0,
        data,
        pdfData
      };
      const key = historyRef.push().key;
      if (!key) throw new Error('Could not create a PDF history key');
      const historyWrite = historyRef.child(key).set(record);
      recentPdfHistoryWrites.set(signature, historyWrite);
      try {
        await historyWrite;
        savedCount++;
      } catch (error) {
        if (recentPdfHistoryWrites.get(signature) === historyWrite) recentPdfHistoryWrites.delete(signature);
        throw error;
      }

      try {
        await firebaseApp.database().ref(`controls/pdfHistoryIndex/${user.uid}/${key}`).set({
          passCode: record.passCode,
          side: record.side,
          savedAt: record.savedAt,
          method: record.method
        });
      } catch (error) {
        indexSyncError = error;
        console.error('[swap] PDF history saved, but admin index update failed:', error);
      }
      setTimeout(() => {
        if (recentPdfHistoryWrites.get(signature) === historyWrite) recentPdfHistoryWrites.delete(signature);
      }, 2000);
    }

    const rendered = await renderPdfHistory();
    if (indexSyncError) {
      setPdfHistoryStatus(
        `Saved ${savedCount} PDF history entr${savedCount === 1 ? 'y' : 'ies'}, but admin index sync failed: ${indexSyncError.message}. Check Firebase rules.`,
        'err'
      );
    } else if (rendered && savedCount) {
      setPdfHistoryStatus(`Saved ${savedCount} PDF history entr${savedCount === 1 ? 'y' : 'ies'} to Firebase.`, 'ok');
    } else if (rendered && duplicateCount) {
      setPdfHistoryStatus(`Skipped ${duplicateCount} duplicate PDF history entr${duplicateCount === 1 ? 'y' : 'ies'}.`, 'ok');
    }
  };

  let pdfHistoryEntries = [];
  const renderPdfHistoryEntries = () => {
    const listEl = $('__swpPdfHistoryList');
    if (!listEl) return;
    const query = $('__swpPdfHistorySearch').value.trim().toLowerCase();
    const shown = pdfHistoryEntries.filter(entry => [
      entry.passCode,
      entry.side,
      entry.method,
      new Date(entry.savedAt).toLocaleString()
    ].join(' ').toLowerCase().includes(query));
    if (!shown.length) {
      listEl.innerHTML = `<div class="swp-empty">${pdfHistoryEntries.length ? 'No history matches your search' : 'No PDF data saved yet'}</div>`;
      return;
    }
    listEl.innerHTML = shown.map(entry => `
      <div class="swp-api-row" data-known="${entry.side === 'transit' ? 'transit' : 'stone'}">
        <div class="swp-api-head">
          <span class="swp-api-method">${escapeApiHtml(String(entry.side || 'stone').toUpperCase())}</span>
          <span class="swp-api-url">${escapeApiHtml(entry.passCode || 'PDF data')}</span>
        </div>
        <div class="swp-api-meta">${escapeApiHtml(new Date(entry.savedAt).toLocaleString())} · ${escapeApiHtml(entry.method || 'PDF')}</div>
        <div class="swp-api-response-actions">
          <button class="swp-btn swp-history-load" type="button" data-history-id="${escapeApiHtml(entry.id)}"${entry.isPass && entry.data?.id != null ? '' : ' disabled'}>Load into editor</button>
          <button class="swp-btn swp-danger swp-history-delete" type="button" data-history-id="${escapeApiHtml(entry.id)}" data-history-code="${escapeApiHtml(entry.passCode || 'PDF data')}">Delete</button>
        </div>
      </div>
    `).join('');
  };

  async function renderPdfHistory() {
    const listEl = $('__swpPdfHistoryList');
    if (!listEl) return false;
    if (isPageLocked('history')) {
      listEl.innerHTML = '<div class="swp-empty">PDF history is locked by administrator</div>';
      return false;
    }
    try {
      const historyRef = await getPdfHistoryRef();
      const snapshot = await historyRef.once('value');
      pdfHistoryEntries = Object.entries(snapshot.val() || {})
        .filter(([, entry]) => entry && typeof entry === 'object')
        .map(([id, entry]) => ({ id, ...entry }));
      pdfHistoryEntries.sort((a, b) => Number(b.savedAt) - Number(a.savedAt));
      renderPdfHistoryEntries();
      try {
        await syncPdfHistoryAdminIndex(historyRef);
      } catch (error) {
        console.error('[swap] Could not sync history to admin index:', error);
        setPdfHistoryStatus(
          `Loaded your history, but admin index sync failed: ${error?.message || error}. Check Firebase rules.`,
          'err'
        );
      }
      return true;
    } catch (error) {
      pdfHistoryEntries = [];
      listEl.innerHTML = '<div class="swp-empty">History unavailable — check status</div>';
      setPdfHistoryStatus(`Could not load PDF history: ${error?.message || error}`, 'err');
      return false;
    }
  }

  async function loadPdfHistoryEntry(id) {
    try {
      if (isPageLocked('history') || isPageLocked('swap')) {
        setPdfHistoryStatus('History or Swap page is locked by administrator', 'err');
        return;
      }
      const snapshot = await (await getPdfHistoryRef()).child(String(id)).once('value');
      const entry = snapshot.val();
      if (!entry || !entry.isPass || !entry.data || typeof entry.data !== 'object' || entry.data.id == null) {
        throw new Error('This PDF history entry has no loadable pass record');
      }

      const restored = clonePdfHistoryValue(entry.data);
      currentSide = entry.side === 'transit' ? 'transit' : 'stone';
      lockedSide = currentSide;
      listRows = [restored];
      renderSideBadge(currentSide);
      updateButtonLocks();
      const cacheKey = restored.dispatch_id || restored.pass_code || restored.transit_no || restored.id;
      DETAIL_CACHE[cacheKey] = restored;
      DETAIL_CACHE[restored.id] = restored;
      EDITED_PDF_ROWS.set(String(restored.id), restored);
      const swapTab = panel.querySelector('.swp-tab[data-tab="swap"]');
      if (swapTab) swapTab.click();
      const dispatchAuto = autoDispatchNumberEnabled;
      const transitAuto = autoTransitNumberEnabled;
      autoDispatchNumberEnabled = false;
      autoTransitNumberEnabled = false;
      try {
        selectRow(restored);
      } finally {
        autoDispatchNumberEnabled = dispatchAuto;
        autoTransitNumberEnabled = transitAuto;
      }
      setStatus(`Loaded saved ${currentSide} PDF data — adjust options and Apply to reuse`, 'ok');
      setPdfHistoryStatus('History loaded into the editor.', 'ok');
    } catch (error) {
      setPdfHistoryStatus(`Could not load PDF history entry: ${error?.message || error}`, 'err');
    }
  }

  async function deletePdfHistoryEntry(id, passCode) {
    if (isPageLocked('history')) {
      setPdfHistoryStatus('PDF history is locked by administrator', 'err');
      return;
    }
    if (!window.confirm(`Delete PDF history for ${passCode}?`)) return;
    try {
      const historyRef = await getPdfHistoryRef();
      const user = auth.currentUser;
      if (!user?.uid) throw new Error('Sign in before deleting PDF history');
      await firebaseApp.database().ref().update({
        [`users/${user.uid}/pdfHistory/${String(id)}`]: null,
        [`controls/pdfHistoryIndex/${user.uid}/${String(id)}`]: null
      });
      pdfHistoryEntries = pdfHistoryEntries.filter(entry => entry.id !== String(id));
      renderPdfHistoryEntries();
      setPdfHistoryStatus('PDF history entry deleted from Firebase.', 'ok');
    } catch (error) {
      setPdfHistoryStatus(`Could not delete PDF history entry: ${error?.message || error}`, 'err');
    }
  }

  $('__swpPdfHistoryRefresh').onclick = () => renderPdfHistory();
  $('__swpPdfHistorySearch').addEventListener('input', renderPdfHistoryEntries);
  $('__swpPdfHistoryList').addEventListener('click', event => {
    const loadButton = event.target.closest('.swp-history-load');
    if (loadButton && !loadButton.disabled) {
      loadPdfHistoryEntry(loadButton.dataset.historyId);
      return;
    }
    const deleteButton = event.target.closest('.swp-history-delete');
    if (deleteButton) deletePdfHistoryEntry(deleteButton.dataset.historyId, deleteButton.dataset.historyCode);
  });

  /* ═══════════════════════════════════════════════════════
     16. SWAP LIST LOGIC
     ═══════════════════════════════════════════════════════ */
  let listRows = [];
  let currentSide = null;
  let lockedSide = null;
  let swapActivityRef = null;
  let swapActivityUid = null;
  let swapActivityVisibilityListener = null;

  const getSwapActivityLocation = () => {
    const activeTab = panel.querySelector('.swp-tab[data-tab].swp-active');
    const tab = activeTab?.dataset.tab || 'swap';
    const activePage = panel.querySelector('.swp-page.swp-current');
    const page = tab === 'swap'
      ? `swap/${activePage?.id === '__swpPageEdit' ? 'edit' : 'list'}`
      : tab;
    return {
      currentTab: tab,
      currentPage: page,
      currentSide: currentSide || null,
      visible: document.visibilityState === 'visible',
      panelVisible: !panel.classList.contains('swp-hidden')
    };
  };

  const recordSwapActivity = action => {
    if (!swapActivityRef || !auth.currentUser || auth.currentUser.uid !== swapActivityUid) {
      return Promise.resolve();
    }
    const at = Date.now();
    const location = getSwapActivityLocation();
    const event = { at, action, ...location };
    const updates = {
      online: true,
      ...location,
      lastAction: action,
      lastActivityAt: at
    };
    const ref = swapActivityRef;
    const statusWrite = ref.update(updates).catch(error => {
      console.warn('[swap] Could not update Firebase activity status:', error?.message || error);
    });
    const eventWrite = new Promise(resolve => {
      try {
        ref.child('recentActions').transaction(current => {
          const recent = Array.isArray(current) ? current : [];
          return [...recent.slice(-19), event];
        }, (error, committed) => {
          if (error || !committed) {
            console.warn('[swap] Could not save Firebase activity event:', error?.message || 'transaction not committed');
          }
          resolve();
        }, false);
      } catch (error) {
        console.warn('[swap] Could not save Firebase activity event:', error?.message || error);
        resolve();
      }
    });
    return Promise.all([statusWrite, eventWrite]).then(() => undefined);
  };

  const stopSwapActivitySync = () => {
    if (swapActivityVisibilityListener) {
      document.removeEventListener('visibilitychange', swapActivityVisibilityListener);
    }
    swapActivityVisibilityListener = null;
    swapActivityRef = null;
    swapActivityUid = null;
  };

  const startSwapActivitySync = (user, database) => {
    stopSwapActivitySync();
    if (!user || auth.currentUser?.uid !== user.uid) return;
    swapActivityUid = user.uid;
    swapActivityRef = database.ref(`controls/swapActivity/${user.uid}`);
    const ref = swapActivityRef;
    try {
      ref.onDisconnect().update({
        online: false,
        visible: false,
        panelVisible: false,
        lastSeenAt: firebase.database.ServerValue.TIMESTAMP
      }).catch(error =>
        console.warn('[swap] Could not register activity disconnect status:', error?.message || error)
      );
    } catch (error) {
      console.warn('[swap] Could not register activity disconnect status:', error?.message || error);
    }
    swapActivityVisibilityListener = () => recordSwapActivity('visibility_changed');
    document.addEventListener('visibilitychange', swapActivityVisibilityListener);
    recordSwapActivity('session_started');
  };

  const endSwapActivitySession = async () => {
    if (!swapActivityRef || auth.currentUser?.uid !== swapActivityUid) return;
    const ref = swapActivityRef;
    const uid = swapActivityUid;
    recordSwapActivity('signed_out');
    let timeoutId;
    const saved = await Promise.race([
      ref.update({
        online: false,
        visible: false,
        panelVisible: false,
        lastActivityAt: Date.now()
      }).then(() => true).catch(error => {
        console.warn(`[swap] Could not mark activity offline for ${uid}:`, error?.message || error);
        return false;
      }),
      new Promise(resolve => {
        timeoutId = setTimeout(() => resolve(false), 1000);
      })
    ]);
    clearTimeout(timeoutId);
    if (saved) {
      ref.onDisconnect().cancel().catch(error =>
        console.warn(`[swap] Could not cancel activity disconnect status for ${uid}:`, error?.message || error)
      );
    }
  };

  panel.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || !button.id || button.classList.contains('swp-tab') ||
        button.id === '__swpSignout' || button.id === '__swpLoadStone' ||
        button.id === '__swpLoadTransit') return;
    const name = button.id.replace(/^__swp/, '')
      .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
      .toLowerCase();
    setTimeout(() => recordSwapActivity(`clicked_${name || 'button'}`), 0);
  }, true);

  const getRowId       = r => r.id;
  const getRowPassCode = r => r.pass_code || r.transit_no || r.dispatch_id || r.sp_no || String(r.id);
  const getRowMineral  = r => r.mineral_name || '—';
  const getRowVehicle  = r => r.vehicle_number || '—';
  const STATUS_ICONS = { ok: 'check', warn: 'alert', err: 'close' };
  const renderStatus = (el, message, kind = '', iconName = '') => {
    el.replaceChildren();
    const name = iconName || STATUS_ICONS[kind];
    if (name) {
      const icon = document.createElement('span');
      icon.innerHTML = svgIcon(name, 12);
      el.appendChild(icon);
    }
    const text = document.createElement('span');
    text.textContent = message;
    el.appendChild(text);
  };
  let remoteMenuLocks = { swap: false, mimas: false, history: false };
  let menuLockReady = false;
  let menuLockMessage = 'Checking online page-lock status…';
  let menuLockRef = null;
  let menuLockListener = null;

  const setStatusList = (msg, kind = '', iconName = '') => {
    const el = $('__swpStatusList');
    if (!el) return;
    renderStatus(el, msg, kind, iconName);
    el.className = 'swp-status' + (kind ? ' swp-' + kind : '');
  };
  const setStatus = (msg, kind = '', iconName = '') => {
    const el = $('__swpStatus');
    if (!el) return;
    renderStatus(el, msg, kind, iconName);
    el.className = 'swp-status' + (kind ? ' swp-' + kind : '');
  };

  const APPEARANCE_RANGES = {
    width: [260, 700],
    height: [300, 900]
  };
  let appearanceRef = null;
  let appearanceListener = null;
  let appearanceUid = null;
  let permitNumbersRef = null;
  let permitNumbersListener = null;
  let permitNumbersUid = null;
  let permitNumbersReady = false;
  let permitNumbersSaveBusy = false;
  const appearanceInputId = key =>
    '__swpAppearance' + key[0].toUpperCase() + key.slice(1);
  const setAppearanceStatus = (message, kind = '') => {
    const el = $('__swpAppearanceStatus');
    if (!el) return;
    renderStatus(el, message, kind);
    el.className = 'swp-status swp-settings-status' + (kind ? ' swp-' + kind : '');
  };
  const setPermitNumbersStatus = (message, kind = '') => {
    const el = $('__swpPermitNumbersStatus');
    if (!el) return;
    renderStatus(el, message, kind);
    el.className = 'swp-status swp-settings-status' + (kind ? ' swp-' + kind : '');
  };

  const stopPermitNumbersSync = () => {
    if (permitNumbersRef && permitNumbersListener) {
      permitNumbersRef.off('value', permitNumbersListener);
    }
    permitNumbersRef = null;
    permitNumbersListener = null;
    permitNumbersUid = null;
    permitNumbersReady = false;
    stonePermitNumber = '';
    transitPermitNumber = '';
    $('__swpStonePermitNumber').value = '';
    $('__swpTransitPermitNumber').value = '';
    $('__swpPermitNumbersSave').disabled = true;
  };

  const startPermitNumbersSync = user => {
    stopPermitNumbersSync();
    if (!user?.uid) {
      setPermitNumbersStatus('Sign in to load your permit numbers.');
      return;
    }
    if (typeof firebaseApp.database !== 'function') {
      setPermitNumbersStatus('Firebase Realtime Database is not available.', 'err');
      return;
    }

    try {
      permitNumbersUid = user.uid;
      permitNumbersRef = firebaseApp.database().ref(`users/${user.uid}/menuPermitNumbers`);
      permitNumbersListener = snapshot => {
        if (auth.currentUser?.uid !== user.uid || permitNumbersUid !== user.uid) return;
        const saved = snapshot.val();
        const values = saved && typeof saved === 'object' ? saved : {};
        stonePermitNumber = typeof values.stoneEpermitNumber === 'string'
          ? values.stoneEpermitNumber
          : '';
        transitPermitNumber = typeof values.transitPermitNumber === 'string'
          ? values.transitPermitNumber
          : '';
        $('__swpStonePermitNumber').value = stonePermitNumber;
        $('__swpTransitPermitNumber').value = transitPermitNumber;
        permitNumbersReady = true;
        $('__swpPermitNumbersSave').disabled = false;
        setPermitNumbersStatus(
          saved ? 'Permit numbers loaded from Firebase.' : 'No saved permit numbers in Firebase.',
          saved ? 'ok' : ''
        );
      };
      permitNumbersRef.on('value', permitNumbersListener, error => {
        permitNumbersReady = false;
        $('__swpPermitNumbersSave').disabled = true;
        setPermitNumbersStatus(
          `Could not load permit numbers: ${error?.message || error}`,
          'err'
        );
      });
      setPermitNumbersStatus('Loading permit numbers from Firebase…');
    } catch (error) {
      stopPermitNumbersSync();
      setPermitNumbersStatus(
        `Could not start permit number sync: ${error?.message || error}`,
        'err'
      );
    }
  };

  const getPermitNumbersRefForCurrentUser = () => {
    const user = auth.currentUser;
    if (!user?.uid) throw new Error('Sign in before saving permit numbers');
    if (typeof firebaseApp.database !== 'function') {
      throw new Error('Firebase Realtime Database is not available yet');
    }
    if (!permitNumbersReady || permitNumbersUid !== user.uid || !permitNumbersRef) {
      throw new Error('Permit number settings are still loading; try again in a moment');
    }
    return permitNumbersRef;
  };

  const normalizeAppearance = value => {
    const raw = value && typeof value === 'object' ? value : {};
    const normalized = { ...APPEARANCE_DEFAULTS };
    Object.keys(APPEARANCE_RANGES).forEach(key => {
      const [min, max] = APPEARANCE_RANGES[key];
      const number = Number(raw[key]);
      if (Number.isInteger(number) && number >= min && number <= max) normalized[key] = number;
    });
    return normalized;
  };

  const fillAppearanceForm = value => {
    const theme = normalizeAppearance(value);
    ['width', 'height'].forEach(key => {
      $(appearanceInputId(key)).value = theme[key];
    });
  };

  const readAppearanceForm = () => {
    const theme = {};
    for (const [key, [min, max]] of Object.entries(APPEARANCE_RANGES)) {
      const input = $(appearanceInputId(key));
      const number = Number(input.value);
      if (!Number.isInteger(number) || number < min || number > max) {
        setAppearanceStatus(`${input.previousElementSibling.textContent} must be ${min}–${max}.`, 'err');
        input.focus();
        return null;
      }
      theme[key] = number;
    }
    return theme;
  };

  const applyAppearance = value => {
    const theme = normalizeAppearance(value);
    const existingStyle = document.getElementById('__swpAppearanceStyles');
    if (theme.width === APPEARANCE_DEFAULTS.width &&
        theme.height === APPEARANCE_DEFAULTS.height) {
      existingStyle?.remove();
      return;
    }
    let style = existingStyle;
    if (!style) {
      style = document.createElement('style');
      style.id = '__swpAppearanceStyles';
    }
    style.textContent = `
      #__swapPanel {
        width: ${theme.width}px !important;
        height: ${theme.height}px !important;
        max-width: calc(100vw - 24px) !important;
        max-height: calc(100vh - 24px) !important;
      }
      #__swapPanel.swp-auth { height: auto !important; min-height: 0 !important; }
    `;
    if (!style.parentNode) document.head.appendChild(style);
  };

  const fillAndApplyAppearance = value => {
    const theme = normalizeAppearance(value);
    fillAppearanceForm(theme);
    applyAppearance(theme);
  };

  const previewAppearance = () => {
    const theme = readAppearanceForm();
    if (!theme) return;
    applyAppearance(theme);
    setAppearanceStatus('Size preview only — save to keep it on this account.');
  };

  ['width', 'height'].forEach(key => {
    const input = $(appearanceInputId(key));
    input.addEventListener('input', previewAppearance);
    input.addEventListener('change', previewAppearance);
  });

  let appearanceSaveBusy = false;
  const getAppearanceRefForCurrentUser = () => {
    const user = auth.currentUser;
    if (!user?.uid) throw new Error('Sign in before saving your panel size');
    if (typeof firebaseApp.database !== 'function') {
      throw new Error('Firebase Realtime Database is not available yet');
    }
    if (appearanceUid !== user.uid || !appearanceRef) {
      throw new Error('Panel size settings are still loading; try again in a moment');
    }
    return appearanceRef;
  };

  $('__swpAppearanceSave').onclick = async () => {
    if (appearanceSaveBusy) return;
    const theme = readAppearanceForm();
    if (!theme) return;
    appearanceSaveBusy = true;
    $('__swpAppearanceSave').disabled = true;
    setAppearanceStatus('Saving to Firebase…');
    try {
      await getAppearanceRefForCurrentUser().set(theme);
      applyAppearance(theme);
      setAppearanceStatus('Panel size saved.', 'ok');
    } catch (error) {
      setAppearanceStatus(`Could not save panel size: ${error?.message || error}`, 'err');
    } finally {
      appearanceSaveBusy = false;
      $('__swpAppearanceSave').disabled = false;
    }
  };

  $('__swpAppearanceReset').onclick = async () => {
    if (appearanceSaveBusy) return;
    appearanceSaveBusy = true;
    $('__swpAppearanceReset').disabled = true;
    fillAndApplyAppearance(APPEARANCE_DEFAULTS);
    setAppearanceStatus('Restoring and saving built-in panel size…');
    try {
      await getAppearanceRefForCurrentUser().set({ ...APPEARANCE_DEFAULTS });
      setAppearanceStatus('Built-in panel size restored and saved.', 'ok');
    } catch (error) {
      setAppearanceStatus(`Default size applied locally but could not be saved: ${error?.message || error}`, 'err');
    } finally {
      appearanceSaveBusy = false;
      $('__swpAppearanceReset').disabled = false;
    }
  };

  $('__swpAppearanceRemove').onclick = async () => {
    if (appearanceSaveBusy) return;
    if (!confirm('Remove your saved panel size and restore the built-in size?')) return;
    appearanceSaveBusy = true;
    $('__swpAppearanceRemove').disabled = true;
    try {
      await getAppearanceRefForCurrentUser().remove();
      fillAndApplyAppearance(APPEARANCE_DEFAULTS);
      setAppearanceStatus('Saved panel size removed. Built-in size restored.', 'ok');
    } catch (error) {
      setAppearanceStatus(`Could not remove saved panel size: ${error?.message || error}`, 'err');
    } finally {
      appearanceSaveBusy = false;
      $('__swpAppearanceRemove').disabled = false;
    }
  };

  const stopAppearanceSync = () => {
    if (appearanceRef && appearanceListener) appearanceRef.off('value', appearanceListener);
    appearanceRef = null;
    appearanceListener = null;
    appearanceUid = null;
  };

  const startAppearanceSync = user => {
    stopAppearanceSync();
    fillAndApplyAppearance(APPEARANCE_DEFAULTS);
    if (!user?.uid) {
      setAppearanceStatus('Sign in to load your personal panel size.');
      return;
    }
    if (typeof firebaseApp.database !== 'function') {
      setAppearanceStatus('Firebase Realtime Database is not available.', 'err');
      return;
    }

    try {
      appearanceUid = user.uid;
      appearanceRef = firebaseApp.database().ref(`users/${user.uid}/menuAppearance`);
      appearanceListener = snapshot => {
        const saved = snapshot.val();
        if (saved == null) {
          fillAndApplyAppearance(APPEARANCE_DEFAULTS);
          setAppearanceStatus('No saved panel size — using the built-in size.');
          return;
        }
        const theme = normalizeAppearance(saved);
        fillAndApplyAppearance(theme);
        setAppearanceStatus('Personal panel size loaded from Firebase.', 'ok');
      };
      appearanceRef.on('value', appearanceListener, error => {
        setAppearanceStatus(`Could not load panel size: ${error?.message || error}`, 'err');
      });
      setAppearanceStatus('Loading personal panel size…');
    } catch (error) {
      stopAppearanceSync();
      setAppearanceStatus(`Could not start panel size sync: ${error?.message || error}`, 'err');
    }
  };

  fillAndApplyAppearance(APPEARANCE_DEFAULTS);
  setAppearanceStatus('Sign in to load your personal panel size.');
  const autoDispatchNumberToggle = $('__swpAutoDispatchNumber');
  const autoTransitNumberToggle = $('__swpAutoTransitNumber');
  autoDispatchNumberToggle.checked = autoDispatchNumberEnabled;
  autoTransitNumberToggle.checked = autoTransitNumberEnabled;
  $('__swpStonePermitNumber').value = stonePermitNumber;
  $('__swpTransitPermitNumber').value = transitPermitNumber;
  $('__swpPermitNumbersSave').disabled = true;
  $('__swpPermitNumbersSave').addEventListener('click', async () => {
    if (permitNumbersSaveBusy) return;
    const stoneValue = $('__swpStonePermitNumber').value.trim();
    const transitValue = $('__swpTransitPermitNumber').value.trim();
    permitNumbersSaveBusy = true;
    $('__swpPermitNumbersSave').disabled = true;
    setPermitNumbersStatus('Saving permit numbers to Firebase…');
    try {
      await getPermitNumbersRefForCurrentUser().set({
        stoneEpermitNumber: stoneValue,
        transitPermitNumber: transitValue
      });
      stonePermitNumber = stoneValue;
      transitPermitNumber = transitValue;
      setPermitNumbersStatus('Permit numbers saved to Firebase.', 'ok');
    } catch (error) {
      setPermitNumbersStatus(
        `Could not save permit numbers: ${error?.message || error}`,
        'err'
      );
    } finally {
      permitNumbersSaveBusy = false;
      $('__swpPermitNumbersSave').disabled = !permitNumbersReady;
    }
  });
  autoDispatchNumberToggle.addEventListener('change', () => {
    autoDispatchNumberEnabled = autoDispatchNumberToggle.checked;
    try {
      localStorage.setItem(AUTO_DISPATCH_NUMBER_KEY, autoDispatchNumberEnabled ? '1' : '0');
      setAppearanceStatus('Dispatch auto-calculate setting saved locally.', 'ok');
    } catch (error) {
      setAppearanceStatus(`Could not save Dispatch auto-calculate setting: ${error?.message || error}`, 'err');
    }
  });
  autoTransitNumberToggle.addEventListener('change', () => {
    autoTransitNumberEnabled = autoTransitNumberToggle.checked;
    try {
      localStorage.setItem(AUTO_TRANSIT_NUMBER_KEY, autoTransitNumberEnabled ? '1' : '0');
      setAppearanceStatus('Transit auto-calculate setting saved locally.', 'ok');
    } catch (error) {
      setAppearanceStatus(`Could not save Transit auto-calculate setting: ${error?.message || error}`, 'err');
    }
  });

  const renderSideBadge = (side) => {
    const el = $('__swpSideBadge');
    if (!el) return;
    if (side === 'stone') {
      el.innerHTML = `${svgIcon('mountain', 12)}<span>Stone</span>`;
      el.style.color = '#22c55e';
      el.style.background = '#14532d';
    } else if (side === 'transit') {
      el.innerHTML = `${svgIcon('truck', 13)}<span>Transit</span>`;
      el.style.color = '#fbbf24';
      el.style.background = '#451a03';
    } else {
      el.innerHTML = svgIcon('help', 13);
      el.style.color = '#94a3b8';
      el.style.background = '#1e293b';
    }
    el.style.display = 'inline-flex';
    el.style.alignItems = 'center';
    el.style.gap = '4px';
  };
  renderSideBadge(currentSide);

  const lockField = (id, lblId, locked, lockedTitle = '', normalTitle = '') => {
    const el = $(id);
    const lbl = $(lblId);
    if (!el) return;
    el.disabled = !!locked;
    el.title = locked ? lockedTitle : normalTitle;
    if (lbl) {
      lbl.classList.toggle('swp-locked', !!locked);
      updateLabelIcons(lbl);
    }
  };

  /* Transit-locked fields: licence, phone, destination, vehicle type */
  const TRANSIT_LOCKED_FIELDS = [
    ['__swpLic',   '__swpLicLbl'],
    ['__swpPhn',   '__swpPhnLbl'],
    ['__swpDest',  '__swpDestLbl'],
    ['__swpVType', '__swpVTypeLbl'],
  ];
  const applyTransitLocks = (on) => {
    TRANSIT_LOCKED_FIELDS.forEach(([id, lblId]) => {
      lockField(id, lblId, on, 'Locked — not editable on Transit side', '');
    });
  };

  const updateButtonLocks = () => {
    const stoneBtn   = $('__swpLoadStone');
    const transitBtn = $('__swpLoadTransit');
    const unlockBtn  = $('__swpUnlock');
    if (!stoneBtn || !transitBtn || !unlockBtn) return;

    const stoneLocallyLocked = lockedSide === 'transit';
    const transitLocallyLocked = lockedSide === 'stone';
    stoneBtn.disabled = stoneLocallyLocked;
    transitBtn.disabled = transitLocallyLocked;
    stoneBtn.title = stoneLocallyLocked
      ? 'Locked — Transit is active. Unlock with password.'
      : 'Load Stone Pass list';
    transitBtn.title = transitLocallyLocked
      ? 'Locked — Stone is active. Unlock with password.'
      : 'Load Transit Pass list';
    unlockBtn.style.display = lockedSide ? 'inline-flex' : 'none';
  };

  const PAGE_LABELS = { swap: 'Swap', mimas: 'LOGIN', history: 'History' };

  const updatePageLocks = () => {
    ['swap', 'mimas', 'history'].forEach(page => {
      const pane = panel.querySelector(`.swp-tabpane[data-pane="${page}"]`);
      const tab = panel.querySelector(`.swp-tab[data-tab="${page}"]`);
      const notice = pane?.querySelector('[data-lock-notice]');
      if (!pane || !tab || !notice) return;

      const label = PAGE_LABELS[page];
      const locked = !menuLockReady || remoteMenuLocks[page] === true;
      tab.disabled = locked;
      tab.title = menuLockReady
        ? (locked ? `${label} page locked by administrator` : `Open ${label} page`)
        : 'Waiting for online lock status';
      notice.hidden = !locked;
      notice.replaceChildren();
      if (menuLockReady) {
        notice.insertAdjacentHTML('beforeend', svgIcon('lock', 15));
        const text = document.createElement('span');
        text.textContent = `${label} page is locked by the administrator.`;
        notice.appendChild(text);
      } else {
        notice.textContent = menuLockMessage;
      }

      pane.querySelectorAll('button, input, select, textarea').forEach(control => {
        if (locked) {
          if (control.__menuLockWasDisabled === undefined) {
            control.__menuLockWasDisabled = control.disabled;
          }
          control.disabled = true;
        } else if (control.__menuLockWasDisabled !== undefined) {
          control.disabled = control.__menuLockWasDisabled;
          delete control.__menuLockWasDisabled;
        }
      });
    });

    const activeTab = panel.querySelector('.swp-tab[data-tab].swp-active');
    if (menuLockReady && activeTab && remoteMenuLocks[activeTab.dataset.tab]) {
      panel.querySelector('.swp-tab[data-tab="api"]').click();
    }
  };

  const isPageLocked = page => !menuLockReady || remoteMenuLocks[page] === true;

  const applyRemoteMenuLocks = (value) => {
    remoteMenuLocks = {
      swap: value?.swap === true,
      mimas: value?.mimas === true,
      history: value?.history === true
    };
    menuLockReady = true;
    menuLockMessage = '';
    updatePageLocks();
  };

  const stopMenuLockSync = () => {
    if (menuLockRef && menuLockListener) {
      menuLockRef.off('value', menuLockListener);
    }
    menuLockRef = null;
    menuLockListener = null;
  };

  const startMenuLockSync = async (user) => {
    stopMenuLockSync();
    stopAppearanceSync();
    stopPermitNumbersSync();
    stopSwapActivitySync();
    fillAndApplyAppearance(APPEARANCE_DEFAULTS);
    remoteMenuLocks = { swap: false, mimas: false, history: false };
    menuLockReady = false;
    menuLockMessage = 'Checking online page-lock status…';
    updateButtonLocks();
    updatePageLocks();

    if (!user) {
      startAppearanceSync(null);
      startPermitNumbersSync(null);
      return;
    }
    setAppearanceStatus('Connecting to personal settings…');

    try {
      if (typeof firebase.database !== 'function') {
        await loadScript(firebaseScriptUrl('firebase-database'));
      }
      if (typeof firebaseApp.database !== 'function') {
        throw new Error('Firebase Realtime Database SDK did not initialize');
      }
      if (auth.currentUser?.uid !== user.uid) return;
      const database = firebaseApp.database();
      startSwapActivitySync(user, database);
      const forceWebSockets = database.INTERNAL?.forceWebSockets;
      if (typeof forceWebSockets === 'function') {
        database.INTERNAL.forceWebSockets();
      } else {
        console.warn('[swap] Firebase WebSocket transport override is unavailable; using the SDK default.');
      }
      startAppearanceSync(user);
      startPermitNumbersSync(user);
      menuLockRef = database.ref('controls/menuLocks');
      menuLockListener = snapshot => {
        applyRemoteMenuLocks(snapshot.val() || {});
        if (!isPageLocked('history')) {
          getPdfHistoryRef()
            .then(syncPdfHistoryAdminIndex)
            .catch(error => {
              console.error('[swap] PDF history index sync failed:', error);
              setPdfHistoryStatus(`Could not sync history index: ${error?.message || error}`, 'err');
            });
        }
      };
      menuLockRef.on('value', menuLockListener, error => {
        menuLockReady = false;
        menuLockMessage = 'Online lock service is unavailable; page access is disabled.';
        updatePageLocks();
        setStatusList(`Online menu lock sync failed: ${error?.message || error}`, 'err');
      });
      window.__swpMenuLockCleanup = () => {
        stopMenuLockSync();
        stopAppearanceSync();
        stopPermitNumbersSync();
        stopSwapActivitySync();
      };
    } catch (e) {
      menuLockReady = false;
      menuLockMessage = 'Online lock service is unavailable; page access is disabled.';
      updatePageLocks();
      setStatusList(`Online menu lock setup failed: ${e?.message || e}`, 'err');
      setAppearanceStatus(`Firebase settings setup failed: ${e?.message || e}`, 'err');
      setPermitNumbersStatus(`Firebase settings setup failed: ${e?.message || e}`, 'err');
    }
  };

  const renderList = (filter = '') => {
    const f = filter.toLowerCase();
    const shown = listRows.filter(r => !f ||
      String(getRowPassCode(r)).toLowerCase().includes(f) ||
      String(r.vehicle_number || '').toLowerCase().includes(f) ||
      String(r.mineral_name || '').toLowerCase().includes(f) ||
      String(r.sp_no || '').toLowerCase().includes(f) ||
      String(r.driver_name || '').toLowerCase().includes(f)
    );
    const listEl = $('__swpList');
    if (!listEl) return;
    if (!shown.length) {
      listEl.innerHTML = '<div class="swp-empty">no rows match</div>';
      return;
    }
    listEl.innerHTML = shown.map((r, i) => {
      const sel = getRowId(r) === SWAPS.targetId ? ' swp-selected' : '';
      return `<div class="swp-row${sel}" data-idx="${i}">
        <div class="swp-row-id">${getRowPassCode(r)}</div>
        <div class="swp-row-sub">${getRowMineral(r)} · ${getRowVehicle(r)}${r.quantity ? ' · ' + r.quantity + ' ' + (r.mineral_unit || '') : ''}${r.driver_name ? ' · ' + r.driver_name : ''}</div>
      </div>`;
    }).join('');
    listEl.querySelectorAll('[data-idx]').forEach(el => {
      el.onclick = () => selectRow(shown[+el.dataset.idx]);
    });
  };

  const selectRow = (r) => {
    if (!r) return;
    if (isPageLocked('swap')) {
      setStatusList('Swap page is locked by administrator', 'err');
      return;
    }
    SWAPS.targetId = getRowId(r);
    SWAPS.targetPassCode = r.pass_code || r.transit_no || r.dispatch_id || null;
    recordSwapActivity('selected_row');

    $('__swpSel').textContent = getRowPassCode(r);

    const isTransit = currentSide === 'transit';

    const cacheKey = r.dispatch_id || r.pass_code || r.transit_no || r.id;
    const cached = DETAIL_CACHE[cacheKey] || DETAIL_CACHE[r.id];
    const src = cached || r;
    const autoNumberWarnings = [];
    const setPassNumberInput = (id, value, enabled, side, label) => {
      const input = $(id);
      const current = String(value || '');
      input.value = current;
      if (!enabled) return;
      const incremented = incrementPassNumber(current, side);
      if (incremented === null) {
        autoNumberWarnings.push(`${label} auto-calculate skipped: number format is not recognized.`);
        return;
      }
      input.value = incremented;
    };

    teardownLiveForm();
    editState.rowRef = r;
    editState.cached = cached || null;
    editState.originalDistance = String(src.travel_distance ?? '');
    editState.originalHours    = String(src.travel_hours ?? '');
    editState.originalStart    = String(src.start_datetime ?? '');
    editState.originalEnd      = String(src.end_datetime ?? '');
    editState.lastComputedMinutes = parseHoursToMinutes(src.travel_hours) || null;

    const vlist = Array.isArray(src.vehicles) ? src.vehicles : [];
    const v0 = vlist[0] || {};

    $('__swpSp').value       = src.sp_no || '';
    $('__swpVeh').value      = src.vehicle_number || '';
    $('__swpVType').value    = v0.vehicle ?? src.vehicle ?? '';
    $('__swpQty').value      = v0.quantity_per_trip ?? src.quantity ?? '';
    $('__swpDrv').value      = src.driver_name || '';
    $('__swpLic').value      = src.driver_license || '';
    $('__swpPhn').value      = src.driver_number || '';
    $('__swpDest').value     = src.location || '';
    $('__swpCons').value     = src.consignee_name || '';
    $('__swpConsAddr').value = src.consignee_address || '';
    $('__swpVia').value      = src.travel_via || '';
    /* stone: dispatch_id is a string like DISP… — use it as the dispatch number */
    setPassNumberInput(
      '__swpTn', src.transit_no || src.pass_code,
      isTransit && autoTransitNumberEnabled, 'transit', 'Transit'
    );
    setPassNumberInput(
      '__swpDisp', readDispatchNo(src),
      !isTransit && autoDispatchNumberEnabled, 'stone', 'Dispatch'
    );

    $('__swpDist').value  = editState.originalDistance;
    $('__swpHrs').value   = editState.originalHours;
    $('__swpStart').value = editState.originalStart;
    $('__swpEnd').value   = editState.originalEnd;

    /* re-arm GPS check for the new plate */
    resetGpsGate();

    [ '__swpDist','__swpHrs','__swpStart','__swpEnd' ].forEach(id => setFieldAuto($(id), false));

    $('__swpTnWrap').style.display   = isTransit ? '' : 'none';
    $('__swpDispWrap').style.display = isTransit ? 'none' : '';
    $('__swpTransitMinWrap').style.display = isTransit ? '' : 'none';
    $('__swpViaWrap').style.display = isTransit ? 'none' : '';
    $('__swpMinWrap').style.display  = isTransit ? 'none' : '';
    $('__swpMidWrap').style.display  = isTransit ? 'none' : '';

    if (isTransit) {
      let curVariety = null;
      try {
        const v = typeof src.mineral_variety === 'string' ? JSON.parse(src.mineral_variety) : src.mineral_variety;
        if (Array.isArray(v)) curVariety = v[0];
      } catch {}
      const sel = $('__swpTransitMin');
      sel.value = TRANSIT_MINERALS.some(m => m.name === curVariety) ? curVariety : 'Rough Stone';
      sel.disabled = false;
      applyTransitLocks(true);
      lockField('__swpDrv', '__swpDrvLbl', false, '', '');
    } else {
      $('__swpMin').value = src.mineral_name || '';
      $('__swpMin').disabled = false;
      $('__swpMin').title = '';
      $('__swpMinLbl').classList.remove('swp-locked');

      $('__swpMid').value = src.mineral_id || '';
      $('__swpMid').disabled = false;
      $('__swpMid').title = '';
      $('__swpMidLbl').classList.remove('swp-locked');

      applyTransitLocks(false);
    }

    showPage('edit');

    if (!cached && ds && hasMethod(ds, 'post')) {
      setStatus('loading detail…', '');
      const numericId = (typeof r.id === 'number') ? r.id : Number(r.id);
      if (!numericId || isNaN(numericId)) {
        setStatus(
          ['no numeric id on row — cannot fetch detail', ...autoNumberWarnings].join(' · '),
          'err'
        );
      } else {
        const editUrl = isTransit ? '/api/edit/transitpass' : '/api/edit/dispatch';
        const detailBody = isTransit
          ? { pass_id: numericId }
          : { dispatch_id: numericId };
        try {
          ds.post(editUrl, detailBody).subscribe({
            next: res => {
              const d = res?.Data?.[0];
              if (!d) {
                setStatus(['detail response empty', ...autoNumberWarnings].join(' · '), 'err');
                return;
              }
              const ck = d.dispatch_id || d.pass_code || d.transit_no || d.id;
              if (ck && !DETAIL_CACHE[ck]) DETAIL_CACHE[ck] = JSON.parse(JSON.stringify(d));
              if (d.id != null && !DETAIL_CACHE[d.id]) DETAIL_CACHE[d.id] = DETAIL_CACHE[ck];

              editState.cached = d;
              editState.originalDistance = String(d.travel_distance ?? '');
              editState.originalHours    = String(d.travel_hours ?? '');
              editState.originalStart    = String(d.start_datetime ?? '');
              editState.originalEnd      = String(d.end_datetime ?? '');
              editState.lastComputedMinutes = parseHoursToMinutes(d.travel_hours) || null;

              const dv = Array.isArray(d.vehicles) ? (d.vehicles[0] || {}) : {};

              $('__swpSp').value       = d.sp_no          || $('__swpSp').value;
              $('__swpVeh').value      = d.vehicle_number || $('__swpVeh').value;
              $('__swpVType').value    = dv.vehicle ?? d.vehicle ?? $('__swpVType').value;
              $('__swpQty').value      = dv.quantity_per_trip ?? d.quantity ?? $('__swpQty').value;
              $('__swpDrv').value      = d.driver_name    || '';
              $('__swpLic').value      = d.driver_license || '';
              $('__swpPhn').value      = d.driver_number  || '';
              $('__swpDest').value     = d.location          || '';
              $('__swpCons').value     = d.consignee_name    || '';
              $('__swpConsAddr').value = d.consignee_address || '';
              $('__swpVia').value      = d.travel_via        || '';
              autoNumberWarnings.length = 0;
              setPassNumberInput(
                '__swpTn', d.transit_no || d.pass_code,
                isTransit && autoTransitNumberEnabled, 'transit', 'Transit'
              );
              setPassNumberInput(
                '__swpDisp', readDispatchNo(d),
                !isTransit && autoDispatchNumberEnabled, 'stone', 'Dispatch'
              );
              $('__swpDist').value  = editState.originalDistance;
              $('__swpHrs').value   = editState.originalHours;
              $('__swpStart').value = editState.originalStart;
              $('__swpEnd').value   = editState.originalEnd;

              resetGpsGate();

              if (!isTransit) {
                if (d.mineral_name) $('__swpMin').value = d.mineral_name;
                if (d.mineral_id)   $('__swpMid').value = d.mineral_id;
              } else {
                let curVariety = null;
                try {
                  const v = typeof d.mineral_variety === 'string' ? JSON.parse(d.mineral_variety) : d.mineral_variety;
                  if (Array.isArray(v)) curVariety = v[0];
                } catch {}
                const sel = $('__swpTransitMin');
                sel.value = TRANSIT_MINERALS.some(m => m.name === curVariety) ? curVariety : 'Rough Stone';
                applyTransitLocks(true);
                lockField('__swpDrv', '__swpDrvLbl', false, '', '');
              }

              const bound = bindLiveForm();
              const detailsMessage = bound
                  ? 'details loaded — live form bound (distance fires on blur)'
                  : 'details loaded — edit then Apply';
              setStatus(
                [detailsMessage, ...autoNumberWarnings].join(' · '),
                autoNumberWarnings.length ? 'warn' : 'ok'
              );
            },
            error: e => {
              const msg = e?.message || e?.statusText || 'HTTP error';
              setStatus(
                [`detail fetch failed (${msg}) — click row on site once`, ...autoNumberWarnings].join(' · '),
                'err'
              );
            }
          });
        } catch (e) {
          setStatus(
            [`detail fetch error: ${e?.message || e}`, ...autoNumberWarnings].join(' · '),
            'err'
          );
        }
      }
    } else if (cached) {
      const bound = bindLiveForm();
      const detailsMessage = bound
          ? 'details from cache — live form bound'
          : 'details from cache';
      setStatus(
        [detailsMessage, ...autoNumberWarnings].join(' · '),
        autoNumberWarnings.length ? 'warn' : 'ok'
      );
    } else {
      setStatus(
        ['no detail — click row on site once, then re-select', ...autoNumberWarnings].join(' · '),
        autoNumberWarnings.length ? 'warn' : ''
      );
    }
  };

  /* ── Auto-PDF helper ── */
  const clickRowPdfButton = (rowId) => {
    const liveComp = getFreshComp() || comp;
    installPdfHooks(liveComp?.dispatchPdfService);
    syncPdfRows(liveComp?.dataSource?.data);

    const row = listRows.find(x => getRowId(x) === rowId);
    if (!row) { console.warn('[auto-pdf] row not in listRows', rowId); return false; }
    const passCode = getRowPassCode(row);
    const passCodes = [...new Set([passCode, SWAPS.targetPassCode].filter(Boolean).map(String))];

    let rowEl = [...document.querySelectorAll('mat-row')]
      .find(el => passCodes.some(code => el.textContent.includes(code)));

    if (!rowEl) {
      const idx = listRows.findIndex(x => getRowId(x) === rowId);
      if (idx >= 0) {
        const rows = document.querySelectorAll('mat-table mat-row');
        rowEl = rows[idx] || null;
      }
    }
    if (!rowEl) { console.warn('[auto-pdf] row DOM not found for', passCode); return false; }

    let pdfBtn = [...rowEl.querySelectorAll('mat-cell.mat-column-actions button')]
      .find(b => /fa-file-pdf-o|Download Dispatch/i.test(b.innerHTML + ' ' + (b.getAttribute('mattooltip') || '')));

    if (!pdfBtn) {
      pdfBtn = [...rowEl.querySelectorAll('button')]
        .find(b => /fa-file-pdf-o/i.test(b.innerHTML));
    }
    if (!pdfBtn) { console.warn('[auto-pdf] PDF button not found on row', passCode); return false; }

    rowEl.style.outline = '2px solid #22c55e';
    setTimeout(() => { rowEl.style.outline = ''; }, 1500);

    pdfBtn.click();
    return true;
  };

  $('__swpSearch').oninput = e => renderList(e.target.value);

  const loadSide = async (side) => {
    if (isPageLocked('swap')) {
      setStatusList('Swap page is locked by administrator', 'err');
      return;
    }
    if (lockedSide && lockedSide !== side) {
      setStatusList(`${lockedSide} is locked in. Unlock with password to switch.`, 'err', 'lock');
      return;
    }

    currentSide = side;
    renderSideBadge(side);
    recordSwapActivity(`loading_${side}_list`);
    setStatusList(`loading ${side}…`, '');
    const t0 = performance.now();

    const liveComp = getFreshComp() || comp;
    installPdfHooks(liveComp?.dispatchPdfService);
    const ctorName = liveComp?.constructor?.name || '';
    const liveRegion = liveComp?.regionService || region;

    let rows = [];
    let via = '';
    let errReason = '';

    try {
      if (side === 'transit') {
        if (/Transit/i.test(ctorName) && liveComp.dataSource?.data?.length) {
          rows = liveComp.dataSource.data;
          via = `in-memory (${ctorName})`;
        } else {
          via = 'GET /api/list/transitpass';
          const res = await window.__origFetch(
            '/0.2/api/list/transitpass',
            { method: 'GET', headers: { Accept: 'application/json' }, credentials: 'same-origin' }
          );
          if (!res.ok) {
            errReason = `HTTP ${res.status} ${res.statusText}`;
            throw new Error(errReason);
          }
          const json = await res.json();
          rows = json?.Data || json?.data || [];
          if (!Array.isArray(rows)) {
            errReason = 'response did not contain Data[] array';
            rows = [];
          }
        }
      } else {
        if (/Dispatch/i.test(ctorName) && liveComp.dataSource?.data?.length) {
          rows = liveComp.dataSource.data;
          via = `in-memory (${ctorName})`;
        } else {
          via = 'region.getCreateDispatchList()';
          if (typeof liveRegion?.getCreateDispatchList === 'function') {
            const r = await liveRegion.getCreateDispatchList().toPromise();
            rows = r?.Data || r?.data || [];
          } else {
            via = 'GET /api/list/dispatchslips';
            const res = await window.__origFetch(
              '/0.2/api/list/dispatchslips',
              { method: 'GET', headers: { Accept: 'application/json' }, credentials: 'same-origin' }
            );
            if (!res.ok) {
              errReason = `HTTP ${res.status} ${res.statusText}`;
              throw new Error(errReason);
            }
            const json = await res.json();
            rows = json?.Data || json?.data || [];
          }
        }
      }
    } catch (e) {
      const msg = errReason || e?.message || String(e);
      recordSwapActivity(`load_${side}_list_failed`);
      setStatusList(`${side} load failed: ${msg}`, 'err');
      return;
    }

    listRows = rows;
    recordSwapActivity(`loaded_${side}_list`);
    const ms = Math.round(performance.now() - t0);
    renderList($('__swpSearch').value);

    if (rows.length) {
      lockedSide = side;
      updateButtonLocks();
      setStatusList(`${side} — ${listRows.length} rows in ${ms}ms via ${via} — LOCKED`, 'ok', 'lock');
    } else {
      setStatusList(`${side} — 0 rows in ${ms}ms via ${via}`, 'err');
    }
  };

  $('__swpLoadTransit').onclick = () => loadSide('transit');
  $('__swpLoadStone').onclick   = () => loadSide('stone');

  $('__swpUnlock').onclick = () => {
    const pwd = prompt('Enter unlock password:');
    if (pwd === null) return;
    if (pwd === UNLOCK_PASSWORD) {
      lockedSide = null;
      updateButtonLocks();
      setStatusList('Unlocked — you can switch sides now', 'ok', 'unlock');
    } else {
      setStatusList('Wrong password', 'err');
    }
  };

  const autoDetectSide = () => {
    const liveComp = getFreshComp();
    if (!liveComp) return null;
    const ctorName = liveComp?.constructor?.name || '';

    if (/Transit/i.test(ctorName)) return 'transit';
    if (/Dispatch/i.test(ctorName)) return 'stone';

    const headers = [...document.querySelectorAll('mat-header-cell')]
      .map(h => h.textContent.trim()).join('|');
    if (/Transit Number/i.test(headers)) return 'transit';
    if (/Dispatch/i.test(headers)) return 'stone';

    return null;
  };

  const applyAutoLock = () => {
    const detected = autoDetectSide();
    if (!detected) return;

    if (lockedSide === null) {
      lockedSide = detected;
      currentSide = detected;
      renderSideBadge(detected);
      updateButtonLocks();
      setStatusList(
        `Auto-detected ${detected} page — ${detected === 'stone' ? 'Transit' : 'Stone'} button locked. Click Unlock to switch.`,
        'ok',
        'search'
      );
    } else if (lockedSide !== detected) {
      lockedSide = detected;
      currentSide = detected;
      renderSideBadge(detected);
      updateButtonLocks();
      setStatusList(
        `Page changed to ${detected} — auto-locked. Click Unlock to unlock.`,
        'ok',
        'search'
      );
    }
  };

  updateButtonLocks();

  let tries = 0;
  const detectNow = () => {
    if (autoDetectSide()) {
      applyAutoLock();
    } else if (tries++ < 10) {
      setTimeout(detectNow, 300);
    }
  };
  detectNow();

  let lastDetectedCtor = comp?.constructor?.name || '';
  const pageWatch = setInterval(() => {
    if (!document.getElementById('__swapPanel')) {
      clearInterval(pageWatch);
      return;
    }
    const liveComp = getFreshComp();
    installPdfHooks(liveComp?.dispatchPdfService);
    const ctorNow = liveComp?.constructor?.name || '';
    if (ctorNow && ctorNow !== lastDetectedCtor) {
      lastDetectedCtor = ctorNow;
      applyAutoLock();
    }
  }, 1500);

  /* ═══════════════════════════════════════════════════════
     17. AUTO-FILL WIRING
     ═══════════════════════════════════════════════════════ */
  const distEl = $('__swpDist');

  let lastDistanceTriggered = null;

  const triggerDistanceOnce = () => {
    const raw = distEl.value.trim();
    const d = parseFloat(raw);
    if (!d || d <= 0) { editState.lastComputedMinutes = null; return; }
    if (lastDistanceTriggered === raw) return;
    lastDistanceTriggered = raw;
    scheduleDistanceRecalc();
  };

  distEl.addEventListener('change', triggerDistanceOnce);

  distEl.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      if (document.activeElement === distEl) {
        distEl.blur();
        if (lastDistanceTriggered !== distEl.value.trim()) triggerDistanceOnce();
      }
    }
  });

  distEl.addEventListener('focus', () => { lastDistanceTriggered = null; });

  distEl.addEventListener('input', () => {
    if (distEl.value.trim() !== lastDistanceTriggered) lastDistanceTriggered = null;
  });

  $('__swpHrs').addEventListener('input', onHoursTyped);
  $('__swpStart').addEventListener('input', onStartTyped);

  /* ═══════════════════════════════════════════════════════
     18. APPLY HANDLER
     ═══════════════════════════════════════════════════════ */
  $('__swpApply').onclick = () => {
    if (isPageLocked('swap')) {
      setStatus('Swap page is locked by administrator', 'err');
      return;
    }
    const r = listRows.find(x => getRowId(x) === SWAPS.targetId);
    if (!r) { setStatus('select a row first', 'err'); return; }
    const isTransit = currentSide === 'transit';
    const cacheKey = r.dispatch_id || r.pass_code || r.transit_no || r.id;
    const cached = DETAIL_CACHE[cacheKey] || DETAIL_CACHE[r.id];
    const sp    = $('__swpSp').value.trim();
    const veh   = $('__swpVeh').value.trim();
    const vtype = $('__swpVType').value.trim();
    const qty   = $('__swpQty').value.trim();

    const changes = [];
    const warnings = [];

    if (sp && sp !== r.sp_no) {
      SWAPS.SP_NO[r.sp_no] = sp;
      changes.push(`sp_no ${r.sp_no} → ${sp}`);
      if (cached) cached.sp_no = sp;
      r.sp_no = sp;
    }
    if (veh && veh !== r.vehicle_number) {
      SWAPS.VEHICLE[r.vehicle_number] = veh;
      changes.push(`vehicle ${r.vehicle_number} → ${veh}`);
      if (cached) cached.vehicle_number = veh;
      r.vehicle_number = veh;
    }

    const cachedV0 = cached && Array.isArray(cached.vehicles) ? (cached.vehicles[0] || {}) : {};
    const curVType = cachedV0.vehicle ?? cached?.vehicle ?? r.vehicle ?? '';
    const curQty   = cachedV0.quantity_per_trip ?? cached?.quantity ?? r.quantity ?? '';

    if (vtype && vtype !== curVType) {
      if (curVType) {
        SWAPS.VEHICLE_TYPE[curVType] = vtype;
        changes.push(`vehicle_type ${curVType} → ${vtype}`);
      } else warnings.push('vehicle_type: no original');
      if (cached) {
        cached.vehicle = vtype;
        if (Array.isArray(cached.vehicles) && cached.vehicles[0]) cached.vehicles[0].vehicle = vtype;
      }
      r.vehicle = vtype;
      if (Array.isArray(r.vehicles) && r.vehicles[0]) r.vehicles[0].vehicle = vtype;
    }

    if (qty && qty !== curQty) {
      if (curQty) {
        SWAPS.QUANTITY[curQty] = qty;
        changes.push(`quantity ${curQty} → ${qty}`);
      } else warnings.push('quantity: no original');
      if (cached) {
        cached.quantity = qty;
        if (Array.isArray(cached.vehicles) && cached.vehicles[0]) cached.vehicles[0].quantity_per_trip = qty;
      }
      r.quantity = qty;
      if (Array.isArray(r.vehicles) && r.vehicles[0]) r.vehicles[0].quantity_per_trip = qty;
    }

    /* NEW: transit_no swap (transit) / dispatch_no swap (stone) */
    if (isTransit) {
      const curTn = cached?.transit_no ?? cached?.pass_code ?? r.transit_no ?? r.pass_code ?? '';
      const newTn = $('__swpTn').value.trim();
      if (newTn && newTn !== curTn) {
        if (curTn) {
          SWAPS.TRANSIT_NO[curTn] = newTn;
          changes.push(`transit_no ${curTn} → ${newTn}`);
        } else warnings.push('transit_no: no original');
        if (cached) { cached.transit_no = newTn; if ('pass_code' in cached) cached.pass_code = newTn; }
        r.transit_no = newTn;
        if ('pass_code' in r) r.pass_code = newTn;
      }
        } else {
      // Stone side: the PDF reads `dispatch_id` (string like DISP…).
      // Use the SAME candidate list that applySwap uses.
      const curDn = readDispatchNo(cached || r) || readDispatchNo(r);
      const newDn = $('__swpDisp').value.trim();
      if (newDn && newDn !== curDn) {
        if (curDn) {
          SWAPS.DISP_NO[curDn] = newDn;
          changes.push(`dispatch_id ${curDn} → ${newDn}`);
        } else {
          warnings.push('dispatch_id: no original — open row on site first, then re-apply');
        }
        if (cached) {
          DISP_FIELD_NAMES.forEach(k => { if (k in cached) cached[k] = newDn; });
          if (isStringDispatchId(cached.dispatch_id)) cached.dispatch_id = newDn;
        }
        DISP_FIELD_NAMES.forEach(k => { if (k in r) r[k] = newDn; });
        if (isStringDispatchId(r.dispatch_id)) r.dispatch_id = newDn;
      }
    }

    const permitField = isTransit ? 'transit_number' : 'epermit_number';
    const permitMap = isTransit ? SWAPS.PERMIT_NO : SWAPS.EPERMIT_NO;
    const currentPermit = cached?.[permitField] ?? r[permitField] ?? '';
    const newPermit = isTransit ? transitPermitNumber : stonePermitNumber;
    if (newPermit && newPermit !== currentPermit) {
      if (currentPermit) {
        permitMap[currentPermit] = newPermit;
        changes.push(`${permitField} ${currentPermit} → ${newPermit}`);
        if (cached) cached[permitField] = newPermit;
        r[permitField] = newPermit;
      } else {
        warnings.push(`${permitField}: no original — open the row on site first, then re-apply`);
      }
    }

    /* DRIVER NAME — BOTH SIDES */
    {
      const curDrv = cached?.driver_name ?? r.driver_name ?? '';
      const drv = $('__swpDrv').value.trim();
      if (drv && drv !== curDrv) {
        if (curDrv) {
          SWAPS.DRIVER[curDrv] = drv;
          changes.push(`driver ${curDrv} → ${drv}`);
          if (cached) cached.driver_name = drv;
          r.driver_name = drv;
        } else warnings.push('driver: no original — open row on site first, then re-apply');
      }
    }

    /* LICENCE / PHONE / DESTINATION / STONE-MINERAL — STONE ONLY */
    if (!isTransit) {
      const curLic = cached?.driver_license ?? r.driver_license ?? '';
      const curPhn = cached?.driver_number  ?? r.driver_number  ?? '';

      const lic = $('__swpLic').value.trim();
      const phn = $('__swpPhn').value.trim();

      if (lic && lic !== curLic) {
        if (curLic) {
          SWAPS.LICENCE[curLic] = lic;
          changes.push(`licence ${curLic} → ${lic}`);
          if (cached) cached.driver_license = lic;
          r.driver_license = lic;
        } else warnings.push('licence: no original — open row on site first, then re-apply');
      }
      if (phn && phn !== curPhn) {
        if (curPhn) {
          SWAPS.PHONE[curPhn] = phn;
          changes.push(`phone ${curPhn} → ${phn}`);
          if (cached) cached.driver_number = phn;
          r.driver_number = phn;
        } else warnings.push('phone: no original — open row on site first, then re-apply');
      }

      const curDest = cached?.location ?? r.location ?? '';
      const dest = $('__swpDest').value.trim();
      if (dest && dest !== curDest) {
        if (curDest) {
          SWAPS.DESTINATION[curDest] = dest;
          changes.push(`destination ${curDest} → ${dest}`);
          if (cached) cached.location = dest;
          r.location = dest;
        } else warnings.push('destination: no original — open row on site first, then re-apply');
      }

      const curVia = String(cached?.travel_via ?? r.travel_via ?? '');
      const via = $('__swpVia').value.trim();
      if (via && via !== curVia.trim()) {
        if (curVia) {
          SWAPS.TRAVEL_VIA[curVia] = via;
          changes.push(`via ${curVia.trim()} → ${via}`);
          if (cached) cached.travel_via = via;
          r.travel_via = via;
        } else warnings.push('via: no original — open row on site first, then re-apply');
      }

      const min = $('__swpMin').value.trim();
      const midRaw = $('__swpMid').value.trim();
      const mid = midRaw ? parseInt(midRaw, 10) : NaN;

      if (min && min !== r.mineral_name) {
        SWAPS.MINERAL[r.mineral_name] = min;
        changes.push(`mineral ${r.mineral_name} → ${min}`);
        if (cached) cached.mineral_name = min;
        r.mineral_name = min;
      }
      if (!isNaN(mid) && mid !== r.mineral_id) {
        SWAPS.MINERAL_ID[r.mineral_id] = mid;
        changes.push(`mineral_id ${r.mineral_id} → ${mid}`);
        if (cached) cached.mineral_id = mid;
        r.mineral_id = mid;
      }
    } else {
      /* TRANSIT: write ONLY mineral_variety. */
      const label = $('__swpTransitMin').value || 'Rough Stone';
      const picked = TRANSIT_MINERALS.find(m => m.name === label) || TRANSIT_DEFAULT;

      let curVariety = null;
      try {
        const v = typeof r.mineral_variety === 'string' ? JSON.parse(r.mineral_variety) : r.mineral_variety;
        if (Array.isArray(v)) curVariety = v[0];
      } catch {}

      if (curVariety !== picked.name) {
        SWAPS.TRANSIT_MINERAL[r.mineral_name] = picked;
        changes.push(`mineral_variety ${curVariety || '(none)'} → ${picked.name}`);
      }

      r.mineral_variety = JSON.stringify([picked.name]);
      if (cached) cached.mineral_variety = JSON.stringify([picked.name]);
    }

    /* consignee — both sides */
    const curCons = cached?.consignee_name ?? r.consignee_name ?? '';
    const cons = $('__swpCons').value.trim();
    if (cons && cons !== curCons) {
      if (curCons) {
        SWAPS.CONSIGNEE[curCons] = cons;
        changes.push(`delivered-to name ${curCons} → ${cons}`);
        if (cached) cached.consignee_name = cons;
        r.consignee_name = cons;
      } else warnings.push('delivered-to name: no original — open row on site first, then re-apply');
    }

    const curConsAddr = cached?.consignee_address ?? r.consignee_address ?? '';
    const consAddr = $('__swpConsAddr').value.trim();
    if (consAddr && consAddr !== curConsAddr) {
      if (curConsAddr) {
        SWAPS.CONSIGNEE_ADDR[curConsAddr] = consAddr;
        changes.push(`delivered-to addr ${curConsAddr} → ${consAddr}`);
        if (cached) cached.consignee_address = consAddr;
        r.consignee_address = consAddr;
      } else warnings.push('delivered-to address: no original — open row on site first, then re-apply');
    }

    /* time / distance */
    const curDist  = String(cached?.travel_distance ?? r.travel_distance ?? '');
    const curHrs   = String(cached?.travel_hours    ?? r.travel_hours    ?? '');
    const curStart = String(cached?.start_datetime  ?? r.start_datetime  ?? '');
    const curEnd   = String(cached?.end_datetime    ?? r.end_datetime    ?? '');

    const newDist  = $('__swpDist').value.trim();
    const newHrs   = $('__swpHrs').value.trim();
    const newStart = $('__swpStart').value.trim();
    const newEnd   = $('__swpEnd').value.trim();

    if (newDist && newDist !== curDist) {
      if (curDist) { SWAPS.TRAVEL_DIST[curDist] = newDist; changes.push(`distance ${curDist} → ${newDist}`); }
      else warnings.push('distance: no original');
      if (cached) cached.travel_distance = newDist;
      r.travel_distance = newDist;
    }
    if (newHrs && newHrs !== curHrs) {
      if (curHrs) { SWAPS.TRAVEL_HRS[curHrs] = newHrs; changes.push(`hours ${curHrs} → ${newHrs}`); }
      else warnings.push('hours: no original');
      if (cached) cached.travel_hours = newHrs;
      r.travel_hours = newHrs;
    }
    if (newStart && newStart !== curStart) {
      if (curStart) { SWAPS.START_DT[curStart] = newStart; changes.push(`start ${curStart} → ${newStart}`); }
      else warnings.push('start: no original');
      if (cached) cached.start_datetime = newStart;
      r.start_datetime = newStart;
    }
    if (newEnd && newEnd !== curEnd) {
      if (curEnd) { SWAPS.END_DT[curEnd] = newEnd; changes.push(`end ${curEnd} → ${newEnd}`); }
      else warnings.push('end: no original');
      if (cached) cached.end_datetime = newEnd;
      r.end_datetime = newEnd;
    }

    const pdfCacheKey = r.dispatch_id || r.pass_code || r.transit_no || r.id;
    const pdfCached = DETAIL_CACHE[pdfCacheKey] || DETAIL_CACHE[r.id] || cached;
    EDITED_PDF_ROWS.set(String(SWAPS.targetId), Object.assign({}, pdfCached || {}, r));
    const pdfRefresh = changes.length
      ? refreshSelectedPdfRow(r.id).then(
        () => true,
        error => {
          setStatus(`Detail refresh failed (${error?.message || error}); using current edits`, 'warn');
          return false;
        }
      )
      : Promise.resolve(false);

    const msg = []
      .concat(changes.length ? [changes.join(' · ')] : [])
      .concat(warnings.length ? ['Warnings: ' + warnings.join(' · ')] : [])
      .join(' | ') || 'no changes';

    setStatus(msg, warnings.length ? 'err' : (changes.length ? 'ok' : ''), warnings.length ? 'alert' : '');

    if (!autoPdfEnabled && changes.length) {
      pdfRefresh.then(refreshed => {
        if (refreshed) setStatus(msg + ' · detail refreshed', warnings.length ? 'err' : 'ok');
      });
    }

    if (autoPdfEnabled && !warnings.length) {
      const rowId = SWAPS.targetId;
      setStatus(msg + ' · PDF in 2 s…', 'ok');
      setTimeout(async () => {
        const refreshed = await pdfRefresh;
        const ok = clickRowPdfButton(rowId);
        if (ok) setStatus(msg + (changes.length && !refreshed ? ' · using current edits' : '') + ' · PDF generated', 'ok');
        else    setStatus(msg + ' · PDF failed — click manually', 'warn');
      }, 2000);
    }
  };

  $('__swpClear').onclick = () => {
    SWAPS.targetId = null;
    SWAPS.targetPassCode = null;
    teardownLiveForm();
    editState.rowRef = null;
    editState.cached = null;
    editState.originalDistance = '';
    editState.originalHours = '';
    editState.originalStart = '';
    editState.originalEnd = '';
    editState.lastComputedMinutes = null;
    resetGpsGate();
    setStatus('target cleared', '');
    showPage('list');
  };

  /* ═══════════════════════════════════════════════════════
     19. PAGE 3 — MIMAS LOGOUT → LOGIN
     ═══════════════════════════════════════════════════════ */
  const mlog = (...a) => {
    const out = $('__swpMLog');
    if (!out) return;
    out.textContent += a.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join(' ') + '\n';
    out.scrollTop = 1e9;
  };

  function getCaptchaVal() {
    const el = document.querySelector('input[formcontrolname="CaptchaDiv"]');
    return el ? (el.value || '').trim() : null;
  }

  function fillCaptcha() {
    if (isPageLocked('mimas')) {
      mlog('LOGIN page is locked or online lock status is unavailable');
      return false;
    }
    const shownEl = document.querySelector('input[formcontrolname="CaptchaDiv"]');
    const box = document.getElementById('txtCaptcha');
    if (!shownEl || !box) { mlog('CAPTCHA: fields not found'); return false; }
    const shown = (shownEl.value || '').trim();
    if (!shown) {
      box.focus();
      box.scrollIntoView({ block: 'center', behavior: 'smooth' });
      mlog('CAPTCHA: image-based — type manually (field focused)');
      return false;
    }
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    setter.call(box, shown);
    box.dispatchEvent(new Event('input', { bubbles: true }));
    box.dispatchEvent(new Event('change', { bubbles: true }));
    box.classList.remove('ng-invalid', 'ng-pristine', 'ng-untouched');
    box.classList.add('ng-valid', 'ng-dirty', 'ng-touched');
    mlog('CAPTCHA filled:', shown);
    return true;
  }

  $('__swpCaptcha').onclick = () => fillCaptcha();

  $('__swpCaptchaRefresh').onclick = () => {
    if (isPageLocked('mimas')) {
      mlog('LOGIN page is locked or online lock status is unavailable');
      return;
    }
    const before = getCaptchaVal();
    const span = document.getElementById('reloadSpan');
    if (!span) { mlog('CAPTCHA refresh: #reloadSpan not found'); return; }
    const img = span.querySelector('img');
    const fire = el => {
      if (!el) return;
      ['mousedown', 'mouseup', 'click'].forEach(t =>
        el.dispatchEvent(new MouseEvent(t, { bubbles: true, cancelable: true, view: window })));
    };
    try { img && img.click(); } catch (e) {}
    try { span.click(); } catch (e) {}
    fire(img); fire(span);
    setTimeout(() => {
      const after = getCaptchaVal();
      if (after && after !== before) mlog('CAPTCHA refreshed:', after);
      else mlog('CAPTCHA refresh clicked (value unchanged — site may rotate via API)');
    }, 600);
  };

  async function doLogout(U, omit) {
    if (isPageLocked('mimas')) {
      mlog('LOGIN page is locked or online lock status is unavailable');
      return;
    }
    const r = await fetch('https://mimas.tn.gov.in/0.2/api/logout', {
      method: 'POST',
      credentials: omit ? 'omit' : 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: U })
    });
    mlog('LOGOUT', r.status, await r.text());
    return r.status;
  }

  async function doLogin(U, P) {
    if (isPageLocked('mimas')) {
      mlog('LOGIN page is locked or online lock status is unavailable');
      return;
    }
    const el = document.querySelector('app-login input, form input');
    if (!el) { mlog('Login page இல்லை — https://mimas.tn.gov.in/ செல்லுங்கள்'); return; }
    if (!window.ng || !ng.getOwningComponent) { mlog('Angular dev mode இல்லை (ng undefined)'); return; }
    const c = ng.getOwningComponent(el);
    if (!c || !c.authService) { mlog('authService கிடைக்கவில்லை'); return; }
    return new Promise(res => {
      c.authService.login(U, c.encryptData(U, P)).subscribe({
        next: x => {
          mlog('LOGIN', x.isSuccess ? 'OK' : 'FAIL', (JSON.stringify(x.value) || '').slice(0, 120));
          res(x);
        },
        error: e => { mlog('LOGIN ERROR', e && e.message || e); res(null); }
      });
    });
  }

  $('__swpMimasRun').onclick = async () => {
    if (isPageLocked('mimas')) {
      mlog('LOGIN page is locked or online lock status is unavailable');
      return;
    }
    const U = $('__swpMUser').value.trim();
    const P = $('__swpMPass').value;
    if (!U) { mlog('Username தேவை'); return; }
    if (!P) { mlog('Password தேவை'); return; }
    const runBtn = $('__swpMimasRun');
    runBtn.disabled = true;
    runBtn.textContent = 'Working…';
    try {
      fillCaptcha();
      await doLogout(U, $('__swpOmit').checked);
      await new Promise(r => setTimeout(r, 800));
      await doLogin(U, P);
    } catch (e) {
      mlog('ERR', e.message);
    } finally {
      if (runBtn.__menuLockWasDisabled !== undefined) {
        runBtn.__menuLockWasDisabled = false;
      }
      runBtn.disabled = isPageLocked('mimas');
      runBtn.textContent = 'Logout → Login';
    }
  };

  $('__swpSignout').onclick = async () => {
    if (isPageLocked('mimas')) {
      mlog('LOGIN page is locked or online lock status is unavailable');
      return;
    }
    try {
      await endSwapActivitySession();
      await auth.signOut();
    } catch (e) {
      mlog('SIGNOUT ERR', e.message);
    }
  };

  $('__swpMPass').addEventListener('keydown', e => {
    if (e.key === 'Enter') $('__swpMimasRun').click();
  });

  mlog('Ready — drag header to move.');

  /* ═══════════════════════════════════════════════════════
     20. KEYBOARD
     ═══════════════════════════════════════════════════════ */
  panel.addEventListener('keydown', e => {
    if (
      e.key === 'Enter' &&
      e.target.tagName === 'INPUT' &&
      !['__swpSearch', '__swpMPass', '__swpDist', '__swpVeh', '__swpTn', '__swpDisp'].includes(e.target.id)
    ) {
      e.preventDefault();
      $('__swpApply').click();
    }
    if (e.key === 'Escape') $('__swpClear').click();
  });

  /* ═══════════════════════════════════════════════════════
     21. AUTH STATE
     ═══════════════════════════════════════════════════════ */
  auth.onAuthStateChanged(user => {
    isAuthed = !!user;
    startMenuLockSync(user);
    if (user) {
      showMainUI();
    } else {
      const btn = $('__swpLGo');
      if (btn) { btn.disabled = false; btn.textContent = 'Sign in'; }
      const passEl = $('__swpLPass');
      if (passEl) passEl.value = '';
      loginMsg('');
      showAuthUI();
      panel.classList.add('swp-hidden');
    }
  }); 

  if (auth.currentUser) {
    isAuthed = true;
    showMainUI();
  } else {
    showAuthUI();
  }
})();
