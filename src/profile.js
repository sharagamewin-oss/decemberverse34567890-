import { h, field, group, msgEl, say, withCount, avatarOf, COLORS, colorPicker, avatarPicker, birthdayFields, readProfileFields } from './ui.js';
import {
  logOut, updateProfile, setPrivateWish, setHidden, setDefaultVisibility,
  getMyWishes, deleteWish, deleteMyWishes, deleteAccount, friendlyError,
} from './auth.js';
import { daysUntil, formatBirthday } from './birthday.js';

const STATUS = { private: 'Private, only you can see it', pending: 'Waiting for moonlight review', approved: 'Shining in the public sky' };
const HEX = /^#[0-9A-Fa-f]{6}$/;
const section = (name, ...body) => h('details', {}, h('summary', {}, name), h('div', { class: 'details-body' }, ...body));
const textInput = (name, value, max, min = 1) => {
  const i = h('input', { type: 'text', name, required: true, maxlength: max, minlength: min });
  i.value = value;
  return i;
};

export function createProfilePage(root, hooks) {
  let notice = '';

  function render(session) {
    if (!session.configured) {
      root.replaceChildren(h('p', { class: 'notice center' }, 'Profiles need Firebase to be connected. See the README.'));
    } else if (session.status === 'loading') {
      root.replaceChildren(h('p', { class: 'hand center' }, 'Opening your page in the Book of Travellers…'));
    } else if (session.status === 'out') {
      root.replaceChildren(
        h('p', { class: 'hand center' }, 'Your name, your boat, your lantern, your story.'),
        h('p', { class: 'notice center' }, 'Sign in to see your page in the Book of Travellers.'),
        h('div', { class: 'actions center' },
          h('button', { class: 'btn btn-gold btn-small', type: 'button', onclick: () => hooks.openAuth('signup') }, 'Write my name'),
          h('button', { class: 'btn btn-ghost btn-small', type: 'button', onclick: () => hooks.openAuth('login') }, 'Log in')));
    } else if (!session.me?.profile) {
      const denied = session.error?.code === 'permission-denied';
      root.replaceChildren(
        h('p', { class: 'notice center' }, denied
          ? "We couldn't open your page. Check that the Firestore rules are published (see README)."
          : "Your page isn't in the book yet, or couldn't be loaded."),
        h('div', { class: 'actions center' },
          h('button', { class: 'btn btn-gold btn-small', type: 'button', onclick: () => hooks.reload() }, 'Try again'),
          h('button', { class: 'btn btn-ghost btn-small', type: 'button', onclick: () => logOut() }, 'Log out')));
    } else {
      loaded(session);
    }
  }

  function loaded(session) {
    const { me, user } = session;
    const p = me.profile;
    const uid = user.uid;
    const color = HEX.test(p.lanternColor) ? p.lanternColor : '#F5C66A';
    const colorName = COLORS.find((c) => c.hex.toLowerCase() === color.toLowerCase())?.name ?? 'Custom';
    const { days } = daysUntil(p.birthDay, p.birthMonth);
    const countdownText = days === 0 ? 'Today is your birthday. Happy birthday!'
      : days === 1 ? 'Your birthday is tomorrow.' : `${days} days until your birthday.`;

    const banner = notice ? h('p', { class: 'form-msg ok' }, notice) : null;
    notice = '';

    const head = h('div', { class: 'profile-head' },
      h('div', { class: 'avatar-big', style: `--c:${color}`, 'aria-hidden': 'true' }, avatarOf(p.avatar)),
      h('div', {},
        h('h3', { class: 'profile-name' }, p.displayName),
        h('ul', { class: 'facts' },
          h('li', {}, 'Born on ', formatBirthday(p.birthDay, p.birthMonth)),
          h('li', {}, 'Boat: ', p.boatName),
          h('li', {}, h('span', { class: 'dot', style: `--c:${color}` }), `${colorName} lantern`))));

    const countdown = h('div', { class: 'countdown' }, countdownText,
      p.birthMonth === 2 && p.birthDay === 29
        ? h('small', {}, 'In years without a 29 February, your birthday is celebrated on 28 February.') : null);

    /* ----- own wishes ----- */
    const wishMsg = msgEl();
    const list = h('ul', { class: 'wish-list' }, h('li', { class: 'muted' }, 'Gathering your lanterns…'));
    const delAll = h('button', {
      class: 'btn btn-small btn-danger', type: 'button', hidden: true,
      onclick: async () => {
        if (!confirm('Delete ALL of your wishes? This cannot be undone.')) return;
        delAll.disabled = true;
        try { await deleteMyWishes(uid); say(wishMsg, 'All your wishes were deleted.', true); await fill(); }
        catch (err) { say(wishMsg, friendlyError(err)); }
        delAll.disabled = false;
      },
    }, 'Delete all my wishes');

    function wishItem(w) {
      const c = HEX.test(w.color) ? w.color : '#F5C66A';
      const btn = h('button', {
        class: 'btn btn-ghost btn-small', type: 'button', 'aria-label': 'Delete this wish',
        onclick: async () => {
          if (!confirm('Delete this wish?')) return;
          btn.disabled = true;
          try { await deleteWish(w.id); await fill(); }
          catch (err) { say(wishMsg, friendlyError(err)); btn.disabled = false; }
        },
      }, 'Delete');
      return h('li', { class: 'wish-item' },
        h('span', { class: 'dot', style: `--c:${c}`, 'aria-hidden': 'true' }),
        h('span', { class: 'wish-text' }, w.text, h('span', { class: 'wish-meta' }, STATUS[w.status] ?? '')),
        btn);
    }

    async function fill() {
      try {
        const wishes = await getMyWishes(uid);
        list.replaceChildren(...(wishes.length
          ? wishes.map(wishItem)
          : [h('li', { class: 'muted' }, 'No lanterns yet. ', h('a', { href: '#/wishes' }, 'Light your first wish.'))]));
        delAll.hidden = wishes.length === 0;
      } catch (err) {
        console.error(err);
        list.replaceChildren(h('li', { class: 'muted' }, "Your lanterns couldn't be loaded right now."));
      }
    }
    fill();

    /* ----- edit profile ----- */
    const editErr = msgEl();
    const intro = h('textarea', { name: 'intro', maxlength: 200, rows: 3 });
    intro.value = p.intro;
    const wish = h('textarea', { name: 'wish', maxlength: 280, rows: 3 });
    wish.value = me.priv.privateWish || '';
    const saveBtn = h('button', { class: 'btn btn-small', type: 'submit' }, 'Save changes');
    const editForm = h('form', { class: 'stack' },
      field('Display name', textInput('displayName', p.displayName, 30, 2)),
      field('Boat name', textInput('boatName', p.boatName, 30)),
      group('Birthday (day and month only)', birthdayFields(p.birthDay, p.birthMonth)),
      field('A few words about you', intro, withCount(intro, 200)),
      group('Lantern colour', colorPicker('lanternColor', color)),
      group('Your traveller', avatarPicker('avatar', p.avatar)),
      field('Private wish (only you can see it)', wish, withCount(wish, 280)),
      editErr, saveBtn);
    editForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      say(editErr, '');
      const fd = new FormData(editForm);
      const { error, fields } = readProfileFields(fd, { boat: true });
      const wishText = String(fd.get('wish') ?? '').trim();
      if (error) return say(editErr, error);
      if (wishText.length > 280) return say(editErr, 'Your private wish can be at most 280 characters.');
      saveBtn.disabled = true;
      try {
        await updateProfile(uid, p, fields, me.hidden);
        if (wishText !== (me.priv.privateWish || '')) await setPrivateWish(uid, wishText);
        notice = 'Your page has been updated.';
        hooks.reload();
      } catch (err) {
        console.error(err);
        say(editErr, friendlyError(err));
        saveBtn.disabled = false;
      }
    });

    /* ----- privacy ----- */
    const privErr = msgEl();
    const visible = h('input', { type: 'checkbox', name: 'visible' });
    visible.checked = !me.hidden;
    const vis = h('select', { name: 'vis' },
      h('option', { value: 'private' }, 'Private (only me)'),
      h('option', { value: 'public' }, 'Public (shown after review)'));
    const currentVis = me.priv.settings?.defaultWishVisibility === 'public' ? 'public' : 'private';
    vis.value = currentVis;
    const privSave = h('button', { class: 'btn btn-small', type: 'submit' }, 'Save preferences');
    const privForm = h('form', { class: 'stack' },
      h('label', { class: 'check' }, visible, h('span', {}, 'Let other travellers find me in Find My Twin and the Star Map')),
      field('Default for new wishes', vis, 'Public wishes are always reviewed before they appear in the sky.'),
      h('p', { class: 'muted' }, 'Your email and full birth date are never shown to anyone.'),
      privErr, privSave);
    privForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      say(privErr, '');
      privSave.disabled = true;
      try {
        if (!visible.checked !== me.hidden) await setHidden(uid, !visible.checked, p);
        if (vis.value !== currentVis) await setDefaultVisibility(uid, vis.value);
        notice = 'Privacy preferences saved.';
        hooks.reload();
      } catch (err) {
        console.error(err);
        say(privErr, friendlyError(err));
        privSave.disabled = false;
      }
    });

    /* ----- account ----- */
    const accErr = msgEl();
    const pw = h('input', { type: 'password', name: 'password', required: true, autocomplete: 'current-password' });
    const delBtn = h('button', { class: 'btn btn-small btn-danger', type: 'submit' }, 'Delete my account');
    const delForm = h('form', { class: 'stack' },
      h('p', { class: 'muted' }, 'This permanently removes your public page, private details, wishes and blocks, then deletes your login. It cannot be undone.'),
      field('Confirm with your password', pw),
      accErr, delBtn);
    delForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      say(accErr, '');
      if (!confirm('Delete your account forever?')) return;
      delBtn.disabled = true;
      try {
        await deleteAccount(pw.value);
        hooks.accountDeleted();
      } catch (err) {
        console.error(err);
        const wrong = ['auth/invalid-credential', 'auth/wrong-password'].includes(err?.code);
        say(accErr, wrong ? "That password isn't right." : friendlyError(err));
        delBtn.disabled = false;
      }
    });

    root.replaceChildren(...[
      banner,
      me.hidden ? h('p', { class: 'notice' }, "You are hidden: other travellers can't see your page. Change this under Privacy.") : null,
      head,
      p.intro ? h('p', { class: 'hand' }, p.intro) : h('p', { class: 'muted' }, "You haven't written an introduction yet."),
      countdown,
      me.priv.privateWish ? h('h3', { class: 'section-title' }, 'Your private wish') : null,
      me.priv.privateWish ? h('p', { class: 'hand' }, me.priv.privateWish) : null,
      h('h3', { class: 'section-title' }, 'Your wish lanterns'),
      list, wishMsg, delAll,
      section('Edit profile', editForm),
      section('Privacy', privForm),
      section('Account', h('div', { class: 'stack' },
        h('button', { class: 'btn btn-ghost btn-small', type: 'button', onclick: () => logOut() }, 'Log out'),
        delForm)),
    ].filter(Boolean));
  }

  return { render };
}
