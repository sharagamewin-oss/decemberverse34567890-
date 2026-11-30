export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const DAYS_IN_MONTH = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

export const COLORS = [
  { hex: '#F5C66A', name: 'Lantern Gold' },
  { hex: '#B6A3E8', name: 'Dreamy Lavender' },
  { hex: '#E8BBD0', name: 'Soft Pink' },
  { hex: '#DCE7F5', name: 'Moonlight Silver' },
  { hex: '#8FB8D8', name: 'Sea Glass' },
];

export const AVATARS = { moon: '🌙', star: '⭐', owl: '🦉', whale: '🐋', fox: '🦊', shell: '🐚', dove: '🕊️', fish: '🐠' };
export const avatarOf = (key) => (Object.prototype.hasOwnProperty.call(AVATARS, key) ? AVATARS[key] : AVATARS.moon);

/** Tiny DOM builder. Text is always inserted as text (never HTML), so user content is safe. */
export function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, String(v));
  }
  for (const kid of kids.flat()) {
    if (kid == null || kid === false) continue;
    el.append(kid.nodeType ? kid : String(kid));
  }
  return el;
}

export const msgEl = () => h('p', { class: 'form-msg', role: 'status', 'aria-live': 'polite' });
export function say(el, text, ok = false) {
  el.textContent = text;
  el.classList.toggle('ok', Boolean(text) && ok);
  el.classList.toggle('err', Boolean(text) && !ok);
}

export const field = (label, control, hint) =>
  h('label', { class: 'field' },
    h('span', { class: 'field-label' }, label),
    control,
    hint ? (typeof hint === 'string' ? h('span', { class: 'field-hint' }, hint) : hint) : null);

export const group = (label, ...kids) =>
  h('fieldset', { class: 'field' }, h('legend', { class: 'field-label' }, label), ...kids);

export function withCount(textarea, max) {
  const out = h('span', { class: 'count' }, `${textarea.value.length}/${max}`);
  textarea.addEventListener('input', () => { out.textContent = `${textarea.value.length}/${max}`; });
  return out;
}

export function colorPicker(name, selected) {
  return h('div', { class: 'swatches', role: 'radiogroup' },
    COLORS.map((c, i) =>
      h('label', { class: 'swatch', title: c.name },
        h('input', {
          type: 'radio', name, value: c.hex, required: true,
          checked: selected ? c.hex.toLowerCase() === String(selected).toLowerCase() : i === 0,
        }),
        h('span', { style: `--c:${c.hex}` }),
        h('span', { class: 'sr' }, c.name))));
}

export function avatarPicker(name, selected) {
  return h('div', { class: 'avatars', role: 'radiogroup' },
    Object.entries(AVATARS).map(([key, emoji], i) =>
      h('label', { class: 'avatar-opt', title: key },
        h('input', { type: 'radio', name, value: key, required: true, checked: selected ? key === selected : i === 0 }),
        h('span', { 'aria-hidden': 'true' }, emoji),
        h('span', { class: 'sr' }, key))));
}

export function birthdayFields(day, month) {
  const d = h('select', { name: 'birthDay', required: true, 'aria-label': 'Birth day' },
    h('option', { value: '' }, 'Day'),
    Array.from({ length: 31 }, (_, i) => h('option', { value: String(i + 1) }, String(i + 1))));
  const m = h('select', { name: 'birthMonth', required: true, 'aria-label': 'Birth month' },
    MONTHS.map((n, i) => h('option', { value: String(i + 1) }, n)));
  d.value = day ? String(day) : '';
  m.value = String(month || 12);
  return h('div', { class: 'row' }, d, m);
}

/** Reads + validates the public-profile fields from a form. Birth year is never collected. */
export function readProfileFields(fd, { boat = false } = {}) {
  const clean = (v) => String(v ?? '').trim().replace(/\s+/g, ' ');
  const fields = {
    displayName: clean(fd.get('displayName')),
    birthDay: Number(fd.get('birthDay')),
    birthMonth: Number(fd.get('birthMonth')),
    intro: String(fd.get('intro') ?? '').trim(),
    lanternColor: String(fd.get('lanternColor') ?? ''),
    avatar: String(fd.get('avatar') ?? ''),
  };
  if (boat) fields.boatName = clean(fd.get('boatName'));
  const { birthDay: d, birthMonth: m } = fields;
  let error = '';
  if (fields.displayName.length < 2 || fields.displayName.length > 30) error = 'Your name should be 2 to 30 characters.';
  else if (!Number.isInteger(m) || m < 1 || m > 12 || !Number.isInteger(d) || d < 1 || d > DAYS_IN_MONTH[m - 1]) error = 'Please choose a real birthday (day and month).';
  else if (fields.intro.length > 200) error = 'Your introduction can be at most 200 characters.';
  else if (!/^#[0-9A-Fa-f]{6}$/.test(fields.lanternColor)) error = 'Please choose a lantern colour.';
  else if (!Object.prototype.hasOwnProperty.call(AVATARS, fields.avatar)) error = 'Please choose an avatar.';
  else if (boat && (fields.boatName.length < 1 || fields.boatName.length > 30)) error = 'Your boat name should be 1 to 30 characters.';
  return { error, fields };
}
