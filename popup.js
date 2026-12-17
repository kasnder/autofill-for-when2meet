var urlsEl = document.getElementById('urls');
var statusEl = document.getElementById('status');
var say = function (msg) { statusEl.textContent = msg; };

const fill = document.getElementById('fill');
const start = document.getElementById('start');
const end = document.getElementById('end');
const days = document.getElementById('days');
document.getElementById('zone').textContent = 'Browser time zone: ' + Intl.DateTimeFormat().resolvedOptions().timeZone;

chrome.storage.local.get(['urls', 'schedule'], function (saved) {
  urlsEl.value = saved.urls || '';
  const schedule = saved.schedule || { days: [1, 2, 3, 4, 5], start: '09:00', end: '17:00' };
  start.value = schedule.start;
  end.value = schedule.end;
  ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].forEach(function (name, index) {
    const label = document.createElement('label');
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.value = (index + 1) % 7;
    box.checked = schedule.days.includes(Number(box.value));
    label.append(name, box);
    days.append(label);
  });
  fill.disabled = false;
});

// Runs in the when2meet page (MAIN world) so it can see the page's own globals.
function readPage() {
  if (typeof TimeOfSlot === 'undefined') return null;
  return { slots: TimeOfSlot, user: UserID };
}

// Runs in the page. Mirrors the site's SelectStop() save, but for arbitrary (non-rectangular) slot sets.
async function applyFree(free, expectedUser) {
  if (UserID !== expectedUser) return { error: true };
  try {
    var want = new Set(free), add = [], remove = [], bits = '';
    for (var i = 0; i < TimeOfSlot.length; i++) {
      if (!document.getElementById('YouTime' + TimeOfSlot[i])) continue; // SelectStop skips these too
      var has = AvailableAtSlot[i].indexOf(UserID) !== -1, should = want.has(TimeOfSlot[i]);
      if (should && !has) { add.push(TimeOfSlot[i]); AvailableAtSlot[i].push(UserID); }
      if (!should && has) { remove.push(TimeOfSlot[i]); AvailableAtSlot[i].splice(AvailableAtSlot[i].indexOf(UserID), 1); }
      bits += should ? '1' : '0';
    }
    var batches = [[add, true], [remove, false]];
    for (var b = 0; b < batches.length; b++) {
      if (!batches[b][0].length) continue;
      var res = await fetch('SaveTimes.php', { method: 'POST', body: new URLSearchParams({
        person: UserID,
        event: location.search.slice(1).split('-')[0],
        slots: batches[b][0].join(','),
        availability: bits,
        password: document.getElementById('password').value,
        ChangeToAvailable: batches[b][1],
      }) });
      if (!res.ok) throw new Error('SaveTimes.php ' + res.status);
    }
    ReColorIndividual();
    ReColorGroup();
    return { add: add.length, remove: remove.length };
  } catch (e) {
    return { error: String(e) };
  }
}

async function update() {
  const schedule = {
    days: Array.from(days.querySelectorAll(':checked'), box => Number(box.value)),
    start: start.value,
    end: end.value
  };
  if (!schedule.days.length) return say('Choose at least one working day.');
  if (!start.validity.valid || !end.validity.valid || schedule.start >= schedule.end) {
    return say('Choose a start time and a later end time on the same day.');
  }
  const urls = urlsEl.value.split('\n').map(line => line.trim().replace(/^webcal:/, 'https:')).filter(Boolean);
  if (!urls.length) return say('Enter a public or private iCal link.');
  let origins;
  try {
    origins = urls.map(link => {
      const url = new URL(link);
      if (url.protocol !== 'https:') throw new Error();
      return url.origin + '/*';
    });
  } catch {
    return say('Use an https:// or webcal:// link for each calendar.');
  }
  if (!(await chrome.permissions.request({ origins }))) return say('Allow access to the calendar host to continue.');
  await chrome.storage.local.set({ urls: urlsEl.value, schedule });
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!/^https:\/\/(www\.)?when2meet\.com\//.test(tab.url || '')) return say('Open the extension on a When2meet poll.');
  const target = { tabId: tab.id };
  const [poll] = await chrome.scripting.executeScript({ target, world: 'MAIN', func: readPage });
  const page = poll.result;
  if (!page?.slots?.length) return say('Open a When2meet poll first.');
  if (!page.user) return say('Enter your name on When2meet and sign in first.');
  const weekdays = page.slots[0] < Date.UTC(2000, 0, 1) / 1000;
  say('Reading calendars…');
  const texts = await Promise.all(urls.map(async link => {
    const response = await fetch(link);
    if (!response.ok) throw new Error('Calendar request failed (' + response.status + '). Check the link.');
    const text = await response.text();
    if (!text.trimStart().startsWith('BEGIN:VCALENDAR')) throw new Error('Check your iCal links. A calendar could not be read.');
    return text;
  }));
  const free = freeSlots(texts, page.slots, { weekdays, schedule });
  say('Updating availability…');
  const [save] = await chrome.scripting.executeScript({
    target: { tabId: tab.id, documentIds: [poll.documentId] },
    world: 'MAIN', func: applyFree, args: [free, page.user]
  });
  const result = save.result;
  if (result.error) return say('Save failed. Refresh the poll and try again.');
  say('Updated ' + free.length + ' available slots. Added ' + result.add + ', cleared ' + result.remove + '.');
}

fill.addEventListener('click', async () => {
  fill.disabled = true;
  try {
    await update();
  } catch (error) {
    say(error.message);
  } finally {
    fill.disabled = false;
  }
});
