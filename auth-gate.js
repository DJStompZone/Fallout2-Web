/**
 * Decode a base64 string into a Uint8Array byte buffer.
 *
 * @param {string} base64 - Base64-encoded string.
 * @returns {Uint8Array} Decoded byte array.
 */
function base64ToBuffer(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Determine whether the current page is served from a localhost address.
 *
 * @returns {boolean} True for localhost, 127.0.0.1, ::1, and *.localhost hostnames.
 */
function isLocalhost() {
  const host = (window.location && window.location.hostname || '').toLowerCase();
  return (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '::1' ||
    host === '[::1]' ||
    host.endsWith('.localhost')
  );
}

/**
 * Verify a plaintext password against the embedded PBKDF2-SHA256 digest.
 *
 * @param {string} password - Candidate password entered by the user.
 * @returns {Promise<boolean>} True when the password matches.
 */
function _0x3f76(){const _0x184029=['importKey','encode','22011YIDUMg','1931645rjeGId','PBKDF2','5990hLuOMH','deriveBits','600000:xaqF5/0ijwH0xQmcy1L7zA==:+8juhG6MzinosKQ7ea08c9JlujL7TmR7DrSOwdrqWH4=','1163822dTvHmH','SHA-256','120MXGNop','320463jzVPOn','3462795EgGXPE','raw','length','762323RzWygI','9032dLLgHe','6xAFBKW','783odEUjS','subtle'];_0x3f76=function(){return _0x184029;};return _0x3f76();}(function(_0x474f4d,_0x40504f){const _0x44a806=_0x30e1,_0x1ae05a=_0x474f4d();while(!![]){try{const _0x22f913=parseInt(_0x44a806(0x19c))/0x1+-parseInt(_0x44a806(0x1a9))/0x2+-parseInt(_0x44a806(0x19f))/0x3*(-parseInt(_0x44a806(0x19d))/0x4)+parseInt(_0x44a806(0x1a4))/0x5*(-parseInt(_0x44a806(0x19e))/0x6)+-parseInt(_0x44a806(0x199))/0x7+parseInt(_0x44a806(0x1ab))/0x8*(-parseInt(_0x44a806(0x198))/0x9)+-parseInt(_0x44a806(0x1a6))/0xa*(-parseInt(_0x44a806(0x1a3))/0xb);if(_0x22f913===_0x40504f)break;else _0x1ae05a['push'](_0x1ae05a['shift']());}catch(_0x410dc2){_0x1ae05a['push'](_0x1ae05a['shift']());}}}(_0x3f76,0x8710e));function _0x30e1(_0x4fcc8e,_0x3a3c36){_0x4fcc8e=_0x4fcc8e-0x198;const _0x3f765a=_0x3f76();let _0x30e1bd=_0x3f765a[_0x4fcc8e];return _0x30e1bd;}async function __CPW(_0x147ad2){const _0x1dd609=_0x30e1,[_0x5c41cf,_0x1dc60c,_0x9e24be]=_0x1dd609(0x1a8)['split'](':');if(!_0x5c41cf||!_0x1dc60c||!_0x9e24be)return![];const _0x553624=parseInt(_0x5c41cf,0xa),_0x16a044=base64ToBuffer(_0x1dc60c),_0x4a4941=base64ToBuffer(_0x9e24be),_0x2defd5=new TextEncoder(),_0x140dcf=await crypto[_0x1dd609(0x1a0)][_0x1dd609(0x1a1)](_0x1dd609(0x19a),_0x2defd5[_0x1dd609(0x1a2)](_0x147ad2),{'name':'PBKDF2'},![],[_0x1dd609(0x1a7)]),_0x473b93=await crypto[_0x1dd609(0x1a0)][_0x1dd609(0x1a7)]({'name':_0x1dd609(0x1a5),'salt':_0x16a044,'iterations':_0x553624,'hash':_0x1dd609(0x1aa)},_0x140dcf,0x100),_0x4e4ad0=new Uint8Array(_0x473b93);if(_0x4e4ad0['length']!==_0x4a4941[_0x1dd609(0x19b)])return![];let _0x374ca9=0x0;for(let _0x29db3e=0x0;_0x29db3e<_0x4e4ad0[_0x1dd609(0x19b)];_0x29db3e++){_0x374ca9|=_0x4e4ad0[_0x29db3e]^_0x4a4941[_0x29db3e];}return _0x374ca9===0x0;}

/**
 * Manages the retro terminal password gate modal before game launch.
 */
class PasswordGateModal {
  /**
   * @param {(password: string) => Promise<boolean>} verifier - Async password verification callback.
   */
  constructor(verifier) {
    this.verifier = verifier;
    this.authenticated = false;
    this.verifying = false;
    this.pendingResolve = null;

    this.overlay = document.getElementById('auth-modal');
    this.form = document.getElementById('auth-form');
    this.input = document.getElementById('auth-password');
    this.errorEl = document.getElementById('auth-error');
    this.submitBtn = document.getElementById('auth-submit-btn');
    this.cancelBtn = document.getElementById('auth-cancel-btn');

    this.bindEvents();
  }

  /**
   * Wire form submission, cancellation, and Escape key handling.
   */
  bindEvents() {
    if (!this.overlay || !this.form) return;

    this.form.addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleSubmit();
    });

    if (this.cancelBtn) {
      this.cancelBtn.addEventListener('click', () => this.close(false));
    }

    this.overlay.addEventListener('click', (e) => {
      if (e.target === this.overlay && !this.verifying) {
        this.close(false);
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.isOpen() && !this.verifying) {
        e.preventDefault();
        this.close(false);
      }
    });
  }

  /**
   * Check whether the password modal is currently visible.
   *
   * @returns {boolean} True when open.
   */
  isOpen() {
    return Boolean(this.overlay && this.overlay.classList.contains('open'));
  }

  /**
   * Prompt the user for the access password and resolve once verified or cancelled.
   *
   * @returns {Promise<boolean>} True if access is granted, false if cancelled.
   */
  prompt() {
    if (this.authenticated) return Promise.resolve(true);
    if (!this.overlay || !this.input) return Promise.resolve(false);

    this.errorEl.textContent = '';
    this.input.value = '';
    this.setBusy(false);
    this.overlay.classList.add('open');
    this.overlay.setAttribute('aria-hidden', 'false');

    setTimeout(() => {
      this.input.focus();
    }, 50);

    return new Promise((resolve) => {
      this.pendingResolve = resolve;
    });
  }

  /**
   * Update modal controls while PBKDF2 verification is running.
   *
   * @param {boolean} busy - True while verifying.
   */
  setBusy(busy) {
    this.verifying = busy;
    if (this.submitBtn) {
      this.submitBtn.disabled = busy;
      this.submitBtn.textContent = busy ? 'Verifying...' : 'Authorize';
    }
    if (this.cancelBtn) {
      this.cancelBtn.disabled = busy;
    }
    if (this.input) {
      this.input.disabled = busy;
    }
  }

  /**
   * Validate the entered password using the injected verifier.
   *
   * @returns {Promise<void>}
   */
  async handleSubmit() {
    if (this.verifying) return;
    const candidate = this.input ? this.input.value : '';
    if (!candidate) {
      this.errorEl.textContent = 'ACCESS CODE REQUIRED.';
      this.input.focus();
      return;
    }

    if (!isLocalhost() && window.location && window.location.protocol !== 'https:') {
      this.errorEl.textContent = 'HTTPS REQUIRED FOR VERIFICATION.';
      return;
    }

    if (!window.crypto || !window.crypto.subtle) {
      this.errorEl.textContent = 'WEB CRYPTO API UNAVAILABLE IN THIS BROWSER.';
      return;
    }

    this.errorEl.textContent = '';
    this.setBusy(true);

    try {
      const ok = await this.verifier(candidate);
      if (ok) {
        this.authenticated = true;
        this.close(true);
      } else {
        this.setBusy(false);
        this.errorEl.textContent = 'ACCESS DENIED. INVALID PASSCODE.';
        this.input.value = '';
        this.input.focus();
      }
    } catch (err) {
      console.error('Password verification error:', err);
      this.setBusy(false);
      this.errorEl.textContent = 'VERIFICATION ERROR. PLEASE TRY AGAIN.';
    }
  }

  /**
   * Hide the modal and resolve any pending authorization promise.
   *
   * @param {boolean} granted - Whether access was granted.
   */
  close(granted) {
    this.setBusy(false);
    if (this.input) {
      this.input.blur();
      this.input.value = '';
    }
    if (this.overlay) {
      this.overlay.classList.remove('open');
      this.overlay.setAttribute('aria-hidden', 'true');
    }
    if (this.pendingResolve) {
      const resolve = this.pendingResolve;
      this.pendingResolve = null;
      resolve(granted);
    }
  }
}

/** @type {PasswordGateModal | null} */
let _passwordGate = null;

/**
 * Open the terminal password gate modal if not yet authorized.
 *
 * @returns {Promise<boolean>} Resolves true when authorized.
 */
window.requestGameAccess = function requestGameAccess() {
  if (!_passwordGate) {
    _passwordGate = new PasswordGateModal(__CPW);
  }
  return _passwordGate.prompt();
};
