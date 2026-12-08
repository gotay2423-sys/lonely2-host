const logger = {
  verbose: false, // disable debug spam during exploit races
  _scrollScheduled: false,

  init() {
    this.console = document.getElementById('console');
  },
  info(msg) {
    this.log('[+]', `${msg}`);
  },
  error(msg) {
    this.log('[-]', `${msg}`);
  },
  debug(msg) {
    if (this.verbose) this.log('[*]', `${msg}`);
  },
  log(prefix, msg) {
    if (!this.console) return;

    this.console.append(`${prefix} ${String(msg).replace(/\n/g, `\n${prefix} `)}\n`);
    if (!this._scrollScheduled) {
      this._scrollScheduled = true;
      const con = this.console;
      const flushScroll = () => {
        this._scrollScheduled = false;
        con.scrollTop = con.scrollHeight;
      };
      if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(flushScroll);
      } else {
        setTimeout(flushScroll, 16);
      }
    }
  },
};

function setHostFailedStatus() {
  exploitStarted = false;
  const hostStatus = document.getElementById('hostStatus');
  if (hostStatus) {
    hostStatus.textContent = 'EXPLOIT: FAILED';
    hostStatus.style.color = '#e63946';
    hostStatus.style.borderColor = '#e63946';
  }
  const btn = document.getElementById('runBtn');
  if (btn) {
    btn.disabled = false;
    btn.textContent = 'RETRY EXPLOIT';
  }
}

window.onerror = function (message, source, line, column, error) {
  let msg = message;

  if (error && error.stack) {
    msg += `\n${error.stack}`;
  } else {
    msg += `\n@${source}:${line}:${column}`;
  }

  logger.error(msg);
  setHostFailedStatus();
  return true;
};

window.onunhandledrejection = function (event) {
  const err = event.reason;

  let msg = err && err.message ? err.message : String(err);

  if (err && err.stack) {
    msg += `\n${err.stack}`;
  }

  logger.error(msg);
  setHostFailedStatus();
};

const loadedScripts = new Set();

function load_script(src) {
  if (loadedScripts.has(src)) {
    return Promise.resolve();
  }
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.onload = () => {
      loadedScripts.add(src);
      resolve();
    };
    script.onerror = () => {
      reject(new Error(`Failed to load script: ${src}`));
    };
    document.head.appendChild(script);
  });
}

async function load_file(src) {
  const res = await fetch(src);

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: ${src}`);
  }

  const buf = await res.arrayBuffer();
  return new Uint8Array(buf);
}

async function main() {
  await load_script('src/misc.js');

  version.init();

  switch (version.console) {
    case 4:
      await load_script('src/ps4/impl.js');
      break;
    default:
      throw new Error(`Unsupported console ${version.console}`);
  }

  await load_script('src/userland.js');
  await userland_main();

  await load_script('src/kernel.js');
  await kernel_main();
}

logger.init();

const runBtn = document.getElementById('runBtn');
const autoJbToggle = document.getElementById('autoJbToggle');
let exploitStarted = false;

async function startExploit() {
  if (exploitStarted) return;

  if (window.isJailbroken) {
    logger.info('System is already jailbroken. Skipping kernel exploit to prevent panic.');
    if (typeof window.onJailbreakComplete === 'function') window.onJailbreakComplete();
    return;
  }

  if (typeof probePort === 'function') {
    const active9021 = await probePort(9021, 900);
    const active9090 = active9021 ? true : await probePort(9090, 900);
    if (active9021 || active9090) {
      window.isJailbroken = true;
      if (active9021) window.isElfldrReady = true;
      logger.info('Active payload daemon detected. Skipping kernel exploit to prevent panic.');
      if (typeof window.onJailbreakComplete === 'function') window.onJailbreakComplete();
      return;
    }
  }

  exploitStarted = true;

  if (runBtn) {
    runBtn.disabled = true;
    runBtn.textContent = 'EXPLOITING...';
    runBtn.classList.remove('btn-success');
  }

  const hostStatus = document.getElementById('hostStatus');
  if (hostStatus) {
    hostStatus.textContent = 'EXPLOIT: RUNNING...';
    hostStatus.style.color = '#f5d77f';
    hostStatus.style.borderColor = '#d4af37';
  }

  try {
    await main();
  } catch (err) {
    exploitStarted = false;
    logger.error(err && err.message ? err.message : String(err));
    setHostFailedStatus();
    if (runBtn) {
      runBtn.disabled = false;
      runBtn.textContent = 'RETRY EXPLOIT';
    }
  }
}

if (runBtn) {
  runBtn.addEventListener('click', () => {
    if (runBtn.textContent === 'JAILBROKEN') {
      logger.info('System is already jailbroken. Choose nexHEN or GoldHEN in the Armory below.');
      return;
    }
    if (runBtn.textContent === 'RETRY EXPLOIT') {
      window.location.reload();
      return;
    }
    startExploit();
  });
}

let autoRunTimer = null;
let isAutoRun = false;
try {
  isAutoRun = localStorage.getItem('lonely2_auto_run') === '1';
} catch (_) {}

if (autoJbToggle) {
  autoJbToggle.checked = isAutoRun;
  autoJbToggle.addEventListener('change', (e) => {
    const enabled = e.target.checked;
    try {
      localStorage.setItem('lonely2_auto_run', enabled ? '1' : '0');
    } catch (_) {}
    logger.info(enabled ? 'Auto-run enabled for future visits.' : 'Auto-run disabled.');
  });
}

if (isAutoRun && runBtn && !runBtn.disabled) {
  const beginAutoRunCountdown = () => {
    if (window.isJailbroken || exploitStarted) {
      logger.info('System is already jailbroken; skipping auto-run.');
      return;
    }

    let countdown = 3;
    logger.info(`Auto-run enabled. Starting in ${countdown}s... (Click button to cancel)`);
    runBtn.textContent = `STARTING IN ${countdown}s (CANCEL)`;

    const cancelAutoRun = () => {
      if (autoRunTimer) {
        clearInterval(autoRunTimer);
        autoRunTimer = null;
        runBtn.textContent = 'RUN EXPLOIT';
        logger.info('Auto-run cancelled by user.');
      }
    };

    runBtn.addEventListener('click', cancelAutoRun, { once: true });

    autoRunTimer = setInterval(() => {
      countdown--;
      if (countdown > 0) {
        runBtn.textContent = `STARTING IN ${countdown}s (CANCEL)`;
      } else {
        clearInterval(autoRunTimer);
        autoRunTimer = null;
        runBtn.removeEventListener('click', cancelAutoRun);
        startExploit();
      }
    }, 1000);
  };

  const waitForProbe = (attempts) => {
    if (window._daemonProbeDone || attempts <= 0) {
      beginAutoRunCountdown();
    } else {
      setTimeout(() => waitForProbe(attempts - 1), 250);
    }
  };
  setTimeout(() => waitForProbe(12), 500);
}
