/* ============================================================
   COLD CALL CRM - app.js
   ------------------------------------------------------------
   SETUP: Paste your Apps Script Web App URL below.
   It looks like:
   https://script.google.com/macros/s/XXXXXXXXXXXXXXXX/exec
   ============================================================ */

const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbyAz5lHH4gugyEcwnpcrP97dUhk7xjySNaXSaEj2A1uWhr8HcFeuB3ycGntIoCWBwZCUQ/exec';

/* ============================================================ */

const state = {
  clients: [],
  selectedClient: null,
};

// ---------- Helpers ----------

function todayISO() {
  const d = new Date();
  const off = d.getTimezoneOffset();
  const local = new Date(d.getTime() - off * 60000);
  return local.toISOString().slice(0, 10);
}

function nowTime() {
  const d = new Date();
  return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
}

function showToast(message, type = 'success') {
  const toast = document.getElementById('toast');
  const msg = document.getElementById('toastMsg');
  toast.className = 'toast ' + type;
  msg.textContent = message;
  requestAnimationFrame(() => toast.classList.add('show'));
  setTimeout(() => toast.classList.remove('show'), 3200);
}

function checkConfig() {
  if (!SCRIPT_URL || SCRIPT_URL.indexOf('PASTE_YOUR') !== -1) {
    document.getElementById('configBanner').style.display = 'block';
    return false;
  }
  return true;
}

// ---------- Tabs ----------

const tabs = document.querySelectorAll('.tab');
const panels = document.querySelectorAll('.panel');

tabs.forEach(tab => {
  tab.addEventListener('click', () => {
    tabs.forEach(t => t.classList.remove('active'));
    panels.forEach(p => p.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById('panel-' + tab.dataset.panel).classList.add('active');
    updateSubmitLabel();
  });
});

function updateSubmitLabel() {
  const active = document.querySelector('.tab.active').dataset.panel;
  document.getElementById('submitBtn').textContent =
    active === 'prospect' ? 'Save Prospect' : 'Save Follow-up';
}

// ---------- More fields toggle ----------

const moreToggle = document.getElementById('moreToggle');
const moreFields = document.getElementById('moreFields');
moreToggle.addEventListener('click', () => {
  moreToggle.classList.toggle('open');
  moreFields.classList.toggle('open');
});

// ---------- Checkbox cards ----------

function setupCheckCard(el) {
  el.addEventListener('click', () => {
    el.classList.toggle('checked');
  });
}
['p-coldcall-card', 'p-meeting-card', 'f-coldcall-card', 'f-meeting-card'].forEach(id => {
  const el = document.getElementById(id);
  if (el) setupCheckCard(el);
});

// ---------- Default date/time ----------

document.getElementById('p-date').value = todayISO();
document.getElementById('p-time').value = nowTime();
document.getElementById('f-date').value = todayISO();
document.getElementById('f-time').value = nowTime();

// ---------- Load clients for autocomplete ----------

async function loadClients() {
  const hint = document.getElementById('f-load-hint');
  if (!checkConfig()) {
    hint.textContent = 'Set up SCRIPT_URL in app.js to load your client list.';
    return;
  }
  try {
    const res = await fetch(SCRIPT_URL + '?action=getClients');
    const data = await res.json();
    if (data.status === 'ok') {
      state.clients = data.clients || [];
      hint.textContent = state.clients.length + ' clients loaded';
      setTimeout(() => { hint.textContent = ''; }, 1500);
    } else {
      hint.textContent = 'Could not load client list.';
    }
  } catch (err) {
    hint.textContent = 'Could not load client list (check connection).';
  }
}

// ---------- Autocomplete ----------

const fSearch = document.getElementById('f-search');
const fResults = document.getElementById('f-results');
const fSelected = document.getElementById('f-selected');
const fSelectedName = document.getElementById('f-selected-name');
const fSelectedId = document.getElementById('f-selected-id');
const fClear = document.getElementById('f-clear');

fSearch.addEventListener('input', () => {
  const q = fSearch.value.trim().toLowerCase();
  if (!q) {
    fResults.classList.remove('open');
    fResults.innerHTML = '';
    return;
  }
  const matches = state.clients
    .filter(c => c.name.toLowerCase().includes(q))
    .slice(0, 30);

  if (matches.length === 0) {
    fResults.innerHTML = '<div class="autocomplete-empty">No matching clients</div>';
  } else {
    fResults.innerHTML = matches.map(c =>
      `<div class="autocomplete-item" data-id="${escapeHtml(c.id)}" data-name="${escapeHtml(c.name)}">
        <span class="name">${escapeHtml(c.name)}</span>
        <span class="id">${escapeHtml(c.id)}</span>
      </div>`
    ).join('');
  }
  fResults.classList.add('open');
});

fResults.addEventListener('click', (e) => {
  const item = e.target.closest('.autocomplete-item');
  if (!item || !item.dataset.id) return;
  selectClient(item.dataset.id, item.dataset.name);
});

fClear.addEventListener('click', () => {
  state.selectedClient = null;
  fSelected.classList.remove('show');
  fSearch.value = '';
  fSearch.style.display = '';
});

function selectClient(id, name) {
  state.selectedClient = { id, name };
  fSelectedName.textContent = name;
  fSelectedId.textContent = id;
  fSelected.classList.add('show');
  fResults.classList.remove('open');
  fSearch.value = '';
  fSearch.style.display = 'none';
}

document.addEventListener('click', (e) => {
  if (!e.target.closest('.autocomplete-wrap')) {
    fResults.classList.remove('open');
  }
});

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// ---------- Submit ----------

const submitBtn = document.getElementById('submitBtn');

submitBtn.addEventListener('click', async () => {
  const active = document.querySelector('.tab.active').dataset.panel;
  if (active === 'prospect') {
    await submitProspect();
  } else {
    await submitFollowup();
  }
});

async function submitProspect() {
  const name = document.getElementById('p-name').value.trim();
  const status = document.getElementById('p-status').value;
  const contact = document.getElementById('p-contact').value.trim();
  const comments = document.getElementById('p-comments').value.trim();

  if (!name || !status || !contact || !comments) {
    showToast('Please fill in all required fields', 'error');
    return;
  }

  const data = {
    'Name': name,
    'Status': status,
    'Contact Number': contact,
    'Comments': comments,
    'Title': document.getElementById('p-title').value,
    'Responsivel': document.getElementById('p-responsivel').value.trim(),
    'Phone Number': document.getElementById('p-phone').value.trim(),
    'Concelho': document.getElementById('p-concelho').value.trim(),
    'Location': document.getElementById('p-location').value.trim(),
    'Call Time': document.getElementById('p-calltime').value.trim(),
    'Website': document.getElementById('p-website').value,
    'Rate': document.getElementById('p-rate').value,
    'Cold Call': document.getElementById('p-coldcall-card').classList.contains('checked'),
    'Meeting': document.getElementById('p-meeting-card').classList.contains('checked'),
    'Date': document.getElementById('p-date').value,
    'Time': document.getElementById('p-time').value,
  };

  await sendRequest('addProspect', data, () => {
    resetProspectForm();
    loadClients();
  }, 'Prospect saved');
}

async function submitFollowup() {
  if (!state.selectedClient) {
    showToast('Select a client first', 'error');
    return;
  }
  const status = document.getElementById('f-status').value;
  const comments = document.getElementById('f-comments').value.trim();

  if (!status || !comments) {
    showToast('Please fill in all required fields', 'error');
    return;
  }

  const data = {
    'ID': state.selectedClient.id,
    'Name': state.selectedClient.name,
    'Date': document.getElementById('f-date').value,
    'Time': document.getElementById('f-time').value,
    'Status': status,
    'Cold Call': document.getElementById('f-coldcall-card').classList.contains('checked'),
    'Meeting': document.getElementById('f-meeting-card').classList.contains('checked'),
    'Comments': comments,
  };

  await sendRequest('addFollowup', data, () => {
    resetFollowupForm();
  }, 'Follow-up saved');
}

async function sendRequest(action, data, onSuccess, successMsg) {
  if (!checkConfig()) {
    showToast('App not configured yet — see setup instructions', 'error');
    return;
  }

  submitBtn.classList.add('loading');
  submitBtn.disabled = true;

  try {
    const res = await fetch(SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action, data }),
    });
    const result = await res.json();

    if (result.status === 'ok') {
      showToast(successMsg);
      onSuccess();
    } else {
      showToast(result.message || 'Something went wrong', 'error');
    }
  } catch (err) {
    showToast('Network error — try again', 'error');
  } finally {
    submitBtn.classList.remove('loading');
    submitBtn.disabled = false;
  }
}

// ---------- Reset forms ----------

function resetProspectForm() {
  document.getElementById('prospectForm').reset();
  document.getElementById('p-coldcall-card').classList.remove('checked');
  document.getElementById('p-meeting-card').classList.remove('checked');
  document.getElementById('p-date').value = todayISO();
  document.getElementById('p-time').value = nowTime();
  moreFields.classList.remove('open');
  moreToggle.classList.remove('open');
  document.getElementById('p-name').focus();
}

function resetFollowupForm() {
  document.getElementById('followupForm').reset();
  document.getElementById('f-coldcall-card').classList.remove('checked');
  document.getElementById('f-meeting-card').classList.remove('checked');
  document.getElementById('f-date').value = todayISO();
  document.getElementById('f-time').value = nowTime();
  state.selectedClient = null;
  fSelected.classList.remove('show');
  fSearch.value = '';
  fSearch.style.display = '';
}

// ---------- Init ----------

checkConfig();
updateSubmitLabel();
loadClients();
