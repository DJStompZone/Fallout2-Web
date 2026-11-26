if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').then((registration) => {
      console.log('ServiceWorker registered with scope:', registration.scope);
    }).catch((error) => {
      console.error('ServiceWorker registration failed:', error);
    });
  });
}

/** @type {string} */
const DB_NAME = 'Fallout2WebDB';
/** @type {string} */
const STORE_NAME = 'files';
/** @type {string} */
const BUNDLE_BASE_URL = './DAT/chunks/';
/** @type {string} */
const BUNDLE_MANIFEST_URL = BUNDLE_BASE_URL + 'manifest.json';

/** @type {IDBDatabase | null} */
let _dbInstance = null;

/**
 * Open or reuse the singleton IndexedDB connection for storing game DAT files.
 *
 * @returns {Promise<IDBDatabase>} Open IndexedDB instance.
 */
async function openDB() {
  if (_dbInstance) return _dbInstance;
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = (e) => {
      _dbInstance = e.target.result;
      _dbInstance.onclose = () => { _dbInstance = null; };
      resolve(_dbInstance);
    };
    request.onerror = (e) => reject(e.target.error);
  });
}

/**
 * Read a stored Blob from IndexedDB by key.
 *
 * @param {string} key - Archive key ('master.dat' or 'critter.dat').
 * @returns {Promise<Blob | undefined>} Stored Blob if present.
 */
async function getFile(key) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readonly');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.get(key);
    request.onsuccess = (e) => resolve(e.target.result);
    request.onerror = (e) => reject(e.target.error);
  });
}

/**
 * Persist a Blob into IndexedDB under the specified key.
 *
 * @param {string} key - Archive key ('master.dat' or 'critter.dat').
 * @param {Blob} blob - Archive binary payload.
 * @returns {Promise<void>}
 */
async function saveFile(key, blob) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.put(blob, key);
    request.onsuccess = () => resolve();
    request.onerror = (e) => reject(e.target.error);
  });
}

const uploadZone = document.getElementById('upload-zone');
const fileInput = document.getElementById('file-input');
const statusText = document.getElementById('status');
const launchBtn = document.getElementById('launch-btn');
const resetBtn = document.getElementById('reset-btn');
const canvasEl = document.getElementById('canvas');
const fsBanner = document.getElementById('fs-banner');
const uploadProgress = document.getElementById('upload-progress');
const uploadProgressBar = document.getElementById('upload-progress-bar');

uploadZone.addEventListener('dragenter', (e) => { e.preventDefault(); uploadZone.classList.add('dragover'); }, false);
uploadZone.addEventListener('dragover', (e) => { e.preventDefault(); uploadZone.classList.add('dragover'); }, false);
uploadZone.addEventListener('dragleave', (e) => { e.preventDefault(); uploadZone.classList.remove('dragover'); }, false);
uploadZone.addEventListener('drop', (e) => {
  e.preventDefault();
  uploadZone.classList.remove('dragover');
  handleFiles(e.dataTransfer.files);
}, false);
fileInput.addEventListener('change', () => handleFiles(fileInput.files));

/** @type {Blob | null} */
var cachedMasterBlob = null;
/** @type {Blob | null} */
var cachedCritterBlob = null;
/** @type {ArrayBuffer | null} */
var masterArrayBuffer = null;
/** @type {ArrayBuffer | null} */
var critterArrayBuffer = null;

/**
 * Validate and store manually uploaded MASTER.DAT and CRITTER.DAT files in IndexedDB.
 *
 * @param {FileList} files - Files selected or dropped by the user.
 * @returns {Promise<void>}
 */
async function handleFiles(files) {
  let masterFile = null;
  let critterFile = null;

  for (const file of files) {
    const name = file.name.toLowerCase();
    if (name === 'master.dat') masterFile = file;
    if (name === 'critter.dat') critterFile = file;
  }

  if (!masterFile && !critterFile) {
    statusText.innerHTML = "<span style='color:red;'>Error: No valid game files detected. Please drop MASTER.DAT or CRITTER.DAT.</span>";
    return;
  }

  if (masterFile && masterFile.size < 1000000) {
    statusText.innerHTML = "<span style='color:red;'>Error: MASTER.DAT seems too small. Please use the original game file.</span>";
    return;
  }
  if (critterFile && critterFile.size < 500000) {
    statusText.innerHTML = "<span style='color:red;'>Error: CRITTER.DAT seems too small. Please use the original game file.</span>";
    return;
  }

  uploadProgress.style.display = 'block';
  const totalFiles = (masterFile ? 1 : 0) + (critterFile ? 1 : 0);
  let done = 0;

  try {
    if (masterFile) {
      statusText.innerText = 'Saving MASTER.DAT to browser storage...';
      uploadProgressBar.style.width = '10%';
      await saveFile('master.dat', masterFile);
      done++;
      uploadProgressBar.style.width = Math.round((done / totalFiles) * 100) + '%';
    }
    if (critterFile) {
      statusText.innerText = 'Saving CRITTER.DAT to browser storage...';
      uploadProgressBar.style.width = (done > 0 ? '60%' : '10%');
      await saveFile('critter.dat', critterFile);
      done++;
      uploadProgressBar.style.width = '100%';
    }
    statusText.innerText = 'Files saved successfully!';
    setTimeout(() => { uploadProgress.style.display = 'none'; }, 800);
    checkFiles();
  } catch (err) {
    console.error(err);
    uploadProgress.style.display = 'none';
    statusText.innerHTML = "<span style='color:red;'>Storage failed. Browser storage might be full or restricted.</span>";
  }
}

/**
 * Download and reassemble a chunked DAT archive into a single Uint8Array.
 *
 * @param {string} label - Display name for progress status.
 * @param {{size: number, chunks: string[]}} fileInfo - Manifest entry for the archive.
 * @param {number} baseBytes - Bytes already downloaded across previous archives.
 * @param {number} grandTotalBytes - Combined byte size of all archives being downloaded.
 * @returns {Promise<ArrayBuffer>} Reassembled binary ArrayBuffer.
 */
async function fetchChunkedArchive(label, fileInfo, baseBytes, grandTotalBytes) {
  const assembled = new Uint8Array(fileInfo.size);
  let offset = 0;

  for (let i = 0; i < fileInfo.chunks.length; i++) {
    const chunkUrl = BUNDLE_BASE_URL + fileInfo.chunks[i];
    const response = await fetch(chunkUrl);
    if (!response.ok) {
      throw new Error('Failed to fetch chunk ' + fileInfo.chunks[i] + ' (' + response.status + ')');
    }
    const chunkBuf = await response.arrayBuffer();
    assembled.set(new Uint8Array(chunkBuf), offset);
    offset += chunkBuf.byteLength;

    const currentTotal = baseBytes + offset;
    const pct = Math.min(100, Math.round((currentTotal / grandTotalBytes) * 100));
    const dlMb = (offset / 1048576).toFixed(1);
    const fileMb = (fileInfo.size / 1048576).toFixed(1);
    uploadProgressBar.style.width = pct + '%';
    statusText.innerHTML = 'Downloading ' + label + ' (' + dlMb + ' / ' + fileMb + ' MB)... ' + pct + '%';
  }

  return assembled.buffer;
}

/**
 * Attempt to fetch bundled chunked DAT files from ./DAT/chunks/manifest.json and cache them in IndexedDB.
 *
 * @param {boolean} needMaster - True if master.dat is missing from IndexedDB.
 * @param {boolean} needCritter - True if critter.dat is missing from IndexedDB.
 * @returns {Promise<boolean>} True if bundled archives were fetched and prepared successfully.
 */
async function tryFetchBundledFiles(needMaster, needCritter) {
  let manifest;
  try {
    const res = await fetch(BUNDLE_MANIFEST_URL, { cache: 'no-cache' });
    if (!res.ok) return false;
    manifest = await res.json();
  } catch (_err) {
    return false;
  }

  if (!manifest || !manifest.files || !manifest.files['master.dat'] || !manifest.files['critter.dat']) {
    return false;
  }

  const masterInfo = manifest.files['master.dat'];
  const critterInfo = manifest.files['critter.dat'];
  const grandTotal = (needMaster ? masterInfo.size : 0) + (needCritter ? critterInfo.size : 0);
  let downloadedBase = 0;

  uploadZone.style.display = 'none';
  uploadProgress.style.display = 'block';
  uploadProgressBar.style.width = '0%';

  try {
    if (needMaster) {
      masterArrayBuffer = await fetchChunkedArchive('MASTER.DAT', masterInfo, downloadedBase, grandTotal);
      downloadedBase += masterInfo.size;
      statusText.innerText = 'Caching MASTER.DAT to device storage...';
      try {
        await saveFile('master.dat', new Blob([masterArrayBuffer]));
      } catch (storageErr) {
        console.warn('IndexedDB cache skipped for MASTER.DAT:', storageErr);
      }
    } else if (cachedMasterBlob) {
      masterArrayBuffer = await cachedMasterBlob.arrayBuffer();
      cachedMasterBlob = null;
    }

    if (needCritter) {
      critterArrayBuffer = await fetchChunkedArchive('CRITTER.DAT', critterInfo, downloadedBase, grandTotal);
      statusText.innerText = 'Caching CRITTER.DAT to device storage...';
      try {
        await saveFile('critter.dat', new Blob([critterArrayBuffer]));
      } catch (storageErr) {
        console.warn('IndexedDB cache skipped for CRITTER.DAT:', storageErr);
      }
    } else if (cachedCritterBlob) {
      critterArrayBuffer = await cachedCritterBlob.arrayBuffer();
      cachedCritterBlob = null;
    }

    uploadProgress.style.display = 'none';
    statusText.innerHTML = 'SYSTEM READY.<br>Game databanks downloaded and loaded into memory!';
    launchBtn.style.display = 'block';
    launchBtn.innerText = 'Initialize Game Runtime';
    launchBtn.disabled = false;
    resetBtn.style.display = 'block';
    return true;
  } catch (err) {
    console.error('Bundled DAT fetch failed:', err);
    uploadProgress.style.display = 'none';
    return false;
  }
}

/**
 * Inspect IndexedDB for cached DAT files, auto-fetch bundled chunks if available, or show the upload fallback.
 *
 * @returns {Promise<void>}
 */
async function checkFiles() {
  try {
    cachedMasterBlob = await getFile('master.dat');
    cachedCritterBlob = await getFile('critter.dat');

    if (cachedMasterBlob && cachedCritterBlob) {
      statusText.innerHTML = 'SYSTEM READY.<br>MASTER.DAT (' + (cachedMasterBlob.size / 1024 / 1024).toFixed(1) + ' MB) and CRITTER.DAT (' + (cachedCritterBlob.size / 1024 / 1024).toFixed(1) + " MB) loaded from local databanks.<br><span style='color:yellow'>Pre-extracting assets to memory...</span>";

      launchBtn.style.display = 'block';
      launchBtn.disabled = true;
      launchBtn.innerText = 'Extracting... (Wait)';
      resetBtn.style.display = 'block';
      uploadZone.style.display = 'none';

      const [mBuf, cBuf] = await Promise.all([
        cachedMasterBlob.arrayBuffer(),
        cachedCritterBlob.arrayBuffer()
      ]);
      masterArrayBuffer = mBuf;
      critterArrayBuffer = cBuf;
      cachedMasterBlob = null;
      cachedCritterBlob = null;

      statusText.innerHTML = 'SYSTEM READY.<br>Assets successfully pre-extracted to RAM!';
      launchBtn.innerText = 'Initialize Game Runtime';
      launchBtn.disabled = false;
    } else {
      const loadedFromBundle = await tryFetchBundledFiles(!cachedMasterBlob, !cachedCritterBlob);
      if (!loadedFromBundle) {
        statusText.innerHTML = 'WARNING: Game databanks missing.<br>Please select or drag & drop MASTER.DAT and CRITTER.DAT from your local GOG or Steam installation folder to compile.';
        launchBtn.style.display = 'none';
        resetBtn.style.display = 'none';
        uploadZone.style.display = 'block';
      }
    }
  } catch (err) {
    console.error(err);
  }
}

/**
 * Clear stored MASTER.DAT and CRITTER.DAT blobs from IndexedDB and reload the page.
 *
 * @returns {Promise<void>}
 */
async function resetFiles() {
  if (confirm('Clear stored MASTER.DAT and CRITTER.DAT from your browser storage?')) {
    try {
      const db = await openDB();
      const transaction = db.transaction(STORE_NAME, 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      store.clear();
      transaction.oncomplete = () => {
        _dbInstance = null;
        location.reload();
      };
    } catch (err) {
      console.error(err);
      alert('Failed to reset storage: ' + err.message);
    }
  }
}

checkFiles();

/**
 * Retrieve the active Emscripten SDL audio context if initialized.
 *
 * @returns {AudioContext | null} Active AudioContext or null.
 */
function getGameAudioContext() {
  if (typeof SDL2 !== 'undefined' && SDL2.audioContext) return SDL2.audioContext;
  if (typeof SDL !== 'undefined' && SDL.audioContext) return SDL.audioContext;
  return null;
}

/**
 * Resume suspended WebAudio context inside a user gesture (required by iOS Safari).
 */
function resumeGameAudio() {
  const ctx = getGameAudioContext();
  if (ctx && ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
}

var Module = {
  canvas: (function() {
    canvasEl.addEventListener('webglcontextlost', function(e) {
      alert('WebGL context lost. You will need to reload the page.');
      e.preventDefault();
    }, false);
    canvasEl.addEventListener('webglcontextrestored', function() {
      console.log('WebGL context restored.');
    }, false);
    return canvasEl;
  })(),
  print: function(text) { if (typeof console !== 'undefined') console.log(text); },
  printErr: function(text) { if (typeof console !== 'undefined') console.error(text); },
  INITIAL_MEMORY: 268435456,
  MAXIMUM_MEMORY: 536870912,
  mouseState: { dx: 0, dy: 0, lb: 0, rb: 0 },
  preRun: [function() {
    Module.addRunDependency('load_dat');

    var checkInterval = setInterval(function() {
      if (masterArrayBuffer && critterArrayBuffer) {
        clearInterval(checkInterval);

        try {
          FS.mkdir('/home'); FS.mkdir('/home/web_user'); FS.mkdir('/home/web_user/.config'); FS.mkdir('/home/web_user/.config/fallout2-ce');
          FS.mount(IDBFS, {}, '/home/web_user/.config/fallout2-ce');
        } catch (_e) {}

        FS.writeFile('master.dat', new Uint8Array(masterArrayBuffer), { canOwn: true });
        FS.writeFile('critter.dat', new Uint8Array(critterArrayBuffer), { canOwn: true });
        masterArrayBuffer = null;
        critterArrayBuffer = null;
        cachedMasterBlob = null;
        cachedCritterBlob = null;

        FS.writeFile('ddraw.ini', '[Misc]\nSkipOpeningMovies=1\n');
        FS.writeFile('f2_res.ini', '[MAIN]\nWINDOWED=1\n');

        const cfgContent = '[sound]\nmusic_path2=sound\\music\\\nsound_path2=sound\\sfx\\\n\n[system]\ncritter_dat=critter.dat\ncritter_patches=data\nmaster_dat=master.dat\nmaster_patches=data\n';
        FS.writeFile('fallout2.cfg', cfgContent);

        try { FS.mkdir('data'); } catch (_e) {}
        try { FS.mkdir('data/savegame'); FS.mount(IDBFS, {}, 'data/savegame'); } catch (_e) {}
        try { FS.mkdir('sound'); FS.mkdir('sound/music'); FS.mkdir('sound/sfx'); } catch (_e) {}

        FS.syncfs(true, function() {
          Module.removeRunDependency('load_dat');
        });
      }
    }, 100);
  }],
  onRuntimeInitialized: function() {
    window.engineReady = true;
    if (typeof checkBoot === 'function') checkBoot();
  }
};

window.cinematicFinished = false;
window.engineReady = false;

/**
 * Hide the boot overlay and resize the canvas once both runtime and UI sequence complete.
 */
function checkBoot() {
  if (window.cinematicFinished && window.engineReady) {
    const loadingOverlay = document.getElementById('loading-overlay');
    if (loadingOverlay) loadingOverlay.style.display = 'none';
    if (typeof resizeCanvas === 'function') resizeCanvas();
  }
}

var virtualX = 320;
var virtualY = 240;

document.addEventListener('mousemove', function(e) {
  if (!canvasEl.getBoundingClientRect) return;
  var rect = canvasEl.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return;

  var normX = (e.clientX - rect.left) / rect.width;
  var normY = (e.clientY - rect.top) / rect.height;
  var targetX = Math.round(normX * 640);
  var targetY = Math.round(normY * 480);

  targetX = Math.max(0, Math.min(639, targetX));
  targetY = Math.max(0, Math.min(479, targetY));

  Module.mouseState.dx += (targetX - virtualX);
  Module.mouseState.dy += (targetY - virtualY);

  virtualX = targetX;
  virtualY = targetY;
}, { passive: true });

document.addEventListener('mousedown', function(e) {
  if (e.button === 0) Module.mouseState.lb = 1;
  if (e.button === 2) Module.mouseState.rb = 1;
}, { passive: false });

document.addEventListener('mouseup', function(e) {
  if (e.button === 0) Module.mouseState.lb = 0;
  if (e.button === 2) Module.mouseState.rb = 0;
}, { passive: true });

/**
 * Request pointer lock on the game canvas when supported.
 */
function requestPointerLock() {
  if (canvasEl.requestPointerLock) {
    canvasEl.requestPointerLock();
  }
}

/**
 * Request browser fullscreen mode if supported by the platform.
 */
function goFullscreen() {
  var el = document.documentElement;
  var rfs = el.requestFullscreen || el.webkitRequestFullscreen || el.msRequestFullscreen;
  if (rfs) {
    try {
      var result = rfs.call(el);
      if (result && typeof result.catch === 'function') {
        result.catch(() => {});
      }
    } catch (_err) {}
  }
  fsBanner.style.display = 'none';
}

/**
 * Check whether the document is currently in fullscreen mode.
 *
 * @returns {boolean} True if fullscreen is active.
 */
function isFullscreen() {
  return !!(document.fullscreenElement || document.webkitFullscreenElement);
}

var gameStarted = false;

var mobileControls = typeof window.initMobileControls === 'function'
  ? window.initMobileControls({
    canvas: canvasEl,
    container: document.getElementById('mobile-controls'),
    isGameActive: function() { return gameStarted; },
    getMouseState: function() { return Module.mouseState; },
    getVirtualCursor: function() { return { x: virtualX, y: virtualY }; },
    setVirtualCursor: function(x, y) { virtualX = x; virtualY = y; },
    onLayoutChange: function() { resizeCanvas(); },
    onUserGesture: resumeGameAudio
  })
  : { enabled: false, show: function() {}, getReservedBottomHeight: function() { return 0; } };

/**
 * Update fullscreen banner visibility and canvas layout when fullscreen state changes.
 */
function onFsChange() {
  if (!gameStarted) return;
  if (isFullscreen() || mobileControls.enabled) {
    fsBanner.style.display = 'none';
  } else {
    fsBanner.style.display = 'block';
  }
  resizeCanvas();
}
document.addEventListener('fullscreenchange', onFsChange);
document.addEventListener('webkitfullscreenchange', onFsChange);

let _resizeTimer = null;

/**
 * Scale the 640x480 game canvas to fit the viewport while preserving aspect ratio and mobile bar space.
 */
function resizeCanvas() {
  if (!canvasEl || !canvasEl.width) return;
  var gameW = 640;
  var gameH = 480;
  var reservedBottom = mobileControls.getReservedBottomHeight();
  var winW = window.innerWidth;
  var winH = Math.max(120, window.innerHeight - reservedBottom);
  var scale = Math.min(winW / gameW, winH / gameH);
  canvasEl.style.width = Math.floor(gameW * scale) + 'px';
  canvasEl.style.height = Math.floor(gameH * scale) + 'px';
  canvasEl.style.marginBottom = reservedBottom > 0 ? reservedBottom + 'px' : '';
}

window.addEventListener('resize', function() {
  if (_resizeTimer) cancelAnimationFrame(_resizeTimer);
  _resizeTimer = requestAnimationFrame(resizeCanvas);
});
window.addEventListener('orientationchange', function() {
  setTimeout(resizeCanvas, 120);
});

const BLOCKED_CTRL_KEYS = new Set(['s', 'o', 'p', 'w', 'n', 't', 'f', 'g', 'h', 'l', 'd', 'u', 'j', 'k', 'x']);

document.addEventListener('keydown', function(e) {
  if (!gameStarted) return;

  if (e.ctrlKey && BLOCKED_CTRL_KEYS.has(e.key.toLowerCase())) {
    e.preventDefault();
    return;
  }
  if (e.key === 'F11') {
    e.preventDefault();
    if (isFullscreen()) {
      var eFS = document.exitFullscreen || document.webkitExitFullscreen;
      if (eFS) eFS.call(document);
    } else {
      goFullscreen();
    }
    return;
  }
  if (e.key === 'Tab') e.preventDefault();
  if (e.key === 'Backspace' && e.target === document.body) e.preventDefault();
}, { capture: true });

document.addEventListener('contextmenu', function(e) { e.preventDefault(); });

canvasEl.addEventListener('wheel', function(e) {
  if (gameStarted) e.preventDefault();
}, { passive: false });

document.addEventListener('visibilitychange', function() {
  if (!gameStarted) return;
  const ctx = getGameAudioContext();
  if (ctx) {
    if (document.hidden) {
      ctx.suspend();
    } else {
      ctx.resume();
    }
  }
});

/**
 * Verify access passcode, boot the Fallout 2 WebAssembly engine, mount filesystems, and activate mobile controls when applicable.
 *
 * @returns {Promise<void>}
 */
async function launchGame() {
  if (!masterArrayBuffer || !critterArrayBuffer) return;

  if (typeof window.requestGameAccess === 'function') {
    const granted = await window.requestGameAccess();
    if (!granted) return;
  }

  launchBtn.disabled = true;
  launchBtn.innerText = 'LAUNCHING...';

  if (!mobileControls.enabled) {
    goFullscreen();
  }

  setInterval(function() {
    if (gameStarted && typeof FS !== 'undefined') {
      FS.syncfs(false, function() {});
    }
  }, 5000);

  document.getElementById('start-screen').style.display = 'none';
  gameStarted = true;
  document.body.classList.add('game-running');
  document.documentElement.classList.add('game-running');
  mobileControls.show();

  const loadingOverlay = document.getElementById('loading-overlay');
  const loadingText = document.getElementById('loading-text');

  if (loadingOverlay && loadingText) {
    loadingOverlay.style.display = 'flex';
    loadingText.innerHTML = 'Initializing WASM Runtime...';

    var script = document.createElement('script');
    script.src = 'fallout2-ce.js';
    script.async = true;
    document.body.appendChild(script);

    setTimeout(() => { loadingText.innerHTML = 'Mounting MASTER.DAT... <span style="color: #4ade80">[OK]</span>'; }, 600);
    setTimeout(() => { loadingText.innerHTML = 'Mounting CRITTER.DAT... <span style="color: #4ade80">[OK]</span>'; }, 1200);
    setTimeout(() => { loadingText.innerHTML = 'Linking Virtual Filesystem... <span style="color: #4ade80">[OK]</span>'; }, 1800);
    setTimeout(() => { loadingText.innerHTML = 'Booting Fallout 2 engine...'; }, 2400);

    setTimeout(() => {
      window.cinematicFinished = true;
      checkBoot();
    }, 3000);
  } else {
    var script = document.createElement('script');
    script.src = 'fallout2-ce.js';
    script.async = true;
    document.body.appendChild(script);

    window.cinematicFinished = true;
    checkBoot();
  }
}
