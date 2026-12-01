// Estimate requests are emailed to Ryan through FormSubmit (https://formsubmit.co).
// The very first request from the live site sends Ryan a one-time activation email;
// nothing is delivered until he clicks the link in it. After activating, FormSubmit
// gives a random alias you can paste here instead of the email address, to keep it
// away from spam bots, e.g. 'https://formsubmit.co/ajax/a1b2c3d4e5...'.
// Set to '' to go back to text messages on phones and a copy/call box on computers.
const FORM_ENDPOINT = 'https://formsubmit.co/ajax/ryanhinckley25@gmail.com';
const PHONE = '+15175051821';

document.getElementById('year').textContent = new Date().getFullYear();

/* ---------- Ryan's hero video ---------- */
// Browsers only autoplay muted video, so it starts silent with a "Sound on" button.
const video = document.getElementById('ryan-video');
const soundBtn = document.querySelector('.sound-toggle');
if (video) {
  const p = video.play();
  if (p && p.catch) p.catch(() => {});
  soundBtn.addEventListener('click', () => {
    const on = video.muted;
    video.muted = !on;
    if (on) { video.currentTime = 0; video.play().catch(() => {}); }
    soundBtn.setAttribute('aria-pressed', String(on));
    soundBtn.querySelector('span').textContent = on ? 'Sound off' : 'Sound on';
  });
}

/* ---------- Mobile menu ---------- */
const toggle = document.querySelector('.menu-toggle');
const links = document.getElementById('nav-links');

function setMenu(open) {
  links.classList.toggle('open', open);
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
}
toggle.addEventListener('click', () => setMenu(!links.classList.contains('open')));
links.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && links.classList.contains('open')) { setMenu(false); toggle.focus(); }
});

/* ---------- Estimate form ---------- */
const form = document.getElementById('estimate-form');
const formBody = document.getElementById('form-body');
const statusEl = document.getElementById('form-status');
const done = document.getElementById('form-done');
const receipt = document.getElementById('form-receipt');
const fallback = document.getElementById('form-fallback');
const fallbackMsg = document.getElementById('fallback-msg');
const copyBtn = document.getElementById('copy-request');
const submitBtn = form.querySelector('button[type="submit"]');

const canText = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

function setStatus(msg, kind) {
  statusEl.className = 'form-status' + (kind ? ' is-' + kind : '');
  statusEl.textContent = msg;
}

function setError(input, msg) {
  const err = document.getElementById(input.id + '-err');
  if (msg) {
    input.setAttribute('aria-invalid', 'true');
    err.textContent = msg;
    err.hidden = false;
  } else {
    input.removeAttribute('aria-invalid');
    err.textContent = '';
    err.hidden = true;
  }
}

function phoneDigits(v) {
  const d = v.replace(/\D/g, '');
  return d.length === 11 && d[0] === '1' ? d.slice(1) : d;
}

function validate() {
  const name = form.elements.name;
  const phone = form.elements.phone;
  let firstBad = null;

  if (!name.value.trim()) { setError(name, 'Please enter your name.'); firstBad = firstBad || name; }
  else setError(name, '');

  if (!phone.value.trim()) { setError(phone, 'Please enter a phone number so Ryan can reach you.'); firstBad = firstBad || phone; }
  else if (phoneDigits(phone.value).length !== 10) { setError(phone, 'Enter a 10-digit phone number, like (517) 555-0123.'); firstBad = firstBad || phone; }
  else setError(phone, '');

  if (firstBad) firstBad.focus();
  return !firstBad;
}

// Clear a field's error as soon as it's fixed.
['name', 'phone'].forEach(n => {
  form.elements[n].addEventListener('input', e => {
    if (e.target.getAttribute('aria-invalid') === 'true') validate();
  });
});

// The request as [label, value] pairs, skipping empty optional fields.
function requestFields() {
  const f = form.elements;
  return [
    ['Name', f.name.value.trim()],
    ['Phone', f.phone.value.trim()],
    ['Service', f.service.value],
    ['Location', f.area.value.trim()],
    ['Details', f.details.value.trim()]
  ].filter(([, v]) => v);
}

function requestText() {
  return ['Estimate request from the Finer Edges website']
    .concat(requestFields().map(([k, v]) => k + ': ' + v))
    .join('\n');
}

function showFallback(msg) {
  fallbackMsg.textContent = msg;
  fallback.hidden = false;
}

// Swap the form for a confirmation that shows exactly what was sent.
function showDone(fields) {
  receipt.replaceChildren(...fields.map(([k, v]) => {
    const row = document.createElement('div');
    const dt = document.createElement('dt');
    const dd = document.createElement('dd');
    dt.textContent = k;
    dd.textContent = v;
    row.append(dt, dd);
    return row;
  }));
  formBody.hidden = true;
  fallback.hidden = true;
  setStatus('');
  done.hidden = false;
  done.focus();
}

async function sendToEndpoint() {
  const f = form.elements;
  const fields = requestFields();
  const payload = Object.fromEntries(fields);
  payload._subject = 'Estimate request: ' + f.name.value.trim() + ' (' + f.service.value + ')';
  payload._template = 'table';
  payload._captcha = 'false';

  submitBtn.disabled = true;
  submitBtn.textContent = 'Sending…';
  setStatus('Sending your request…');
  try {
    const res = await fetch(FORM_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || String(data.success) !== 'true') throw new Error(data.message || res.status);
    form.reset();
    showDone(fields);
  } catch (err) {
    const reason = String(err && err.message || err);
    console.warn('Estimate form error:', reason);
    if (/activat/i.test(reason)) {
      // FormSubmit holds every request until Ryan clicks the one-time activation email.
      setStatus("The request form isn't switched on yet: Ryan needs to click the activation email FormSubmit sent him (check spam). Your details are still filled in.", 'error');
    } else {
      setStatus("Your request didn't go through. Your details are still filled in.", 'error');
    }
    showFallback('Try again in a minute, or send it as a text instead: copy your request and text it to (517) 505-1821, or just call.');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Send Estimate Request';
  }
}

form.addEventListener('submit', e => {
  e.preventDefault();
  fallback.hidden = true;
  if (!validate()) {
    setStatus('Please fix the highlighted fields.', 'error');
    return;
  }

  // Bots fill the hidden field; act as if it worked and send nothing.
  if (form.elements._honey.value) { showDone(requestFields()); form.reset(); return; }

  // FormSubmit rejects pages opened straight from disk, so explain instead of failing silently.
  if (FORM_ENDPOINT && location.protocol === 'file:') {
    setStatus('Email sending only works once the site is online (http/https). This page was opened as a file on this computer, so nothing was sent.', 'error');
    showFallback('For now, copy your request and text it to (517) 505-1821, or just call.');
    return;
  }

  if (FORM_ENDPOINT) { sendToEndpoint(); return; }

  if (canText) {
    setStatus('Your messages app should open with your request filled in. Press send to finish.');
    window.location.href = 'sms:' + PHONE + '?&body=' + encodeURIComponent(requestText());
  } else {
    setStatus('');
    showFallback("This computer can't send text messages. Copy your request and text it to (517) 505-1821, or just call.");
    copyBtn.focus();
  }
});

copyBtn.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(requestText());
    setStatus('Copied. Paste it into a text to (517) 505-1821.', 'success');
  } catch (err) {
    setStatus("Couldn't copy automatically. Please call or text (517) 505-1821.", 'error');
  }
});

document.getElementById('send-another').addEventListener('click', () => {
  done.hidden = true;
  formBody.hidden = false;
  form.elements.name.focus();
});
