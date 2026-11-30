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
  const hostStatus = document.getElementById('hostStatus');
  if (hostStatus) {
    hostStatus.textContent = 'EXPLOIT: FAILED';
    hostStatus.style.color = '#e63946';
    hostStatus.style.borderColor = '#e63946';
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

function load_script(src) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.onload = resolve;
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
    case 5:
      await load_script('src/ps5/impl.js');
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
main();
