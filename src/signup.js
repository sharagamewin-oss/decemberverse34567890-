import { h, field, group, msgEl, say, withCount, colorPicker, avatarPicker, birthdayFields, readProfileFields } from './ui.js';
import { signUp, logIn, resetPassword, friendlyError } from './auth.js';

const title = (text) => h('h2', { class: 'book-title', id: 'modalTitle', tabindex: '-1' }, text);

export function mountBook(root, { mode = 'signup', firebaseReady, close, done }) {
  const show = (...nodes) => {
    root.replaceChildren(...nodes);
    root.scrollTop = 0;
    root.querySelector('input:not([type=radio]), select, textarea, button')?.focus({ preventScroll: true });
  };
  const closeBtn = () => h('button', { class: 'btn btn-ghost btn-small', type: 'button', onclick: close }, 'Back to the sea');

  function unconfiguredView() {
    return [
      h('p', { class: 'book-kicker' }, 'Chapter One'),
      title('The Book of Travellers'),
      h('p', { class: 'notice' }, 'This site is not connected to Firebase yet, so nobody can sign up. The site owner needs to add the VITE_FIREBASE_* settings (see README).'),
      closeBtn(),
    ];
  }

  function welcomeView() {
    return [
      h('p', { class: 'book-kicker' }, 'Chapter Two'),
      title('Welcome aboard, traveller.'),
      h('p', { class: 'hand' }, 'Your boat is waiting, and its lantern is already lit.'),
      h('button', { class: 'btn btn-gold', type: 'button', onclick: done }, 'Set sail'),
    ];
  }

  function signUpView() {
    const error = msgEl();
    const intro = h('textarea', { name: 'intro', maxlength: 200, rows: 3, placeholder: 'A few words about you…' });
    const wish = h('textarea', { name: 'wish', maxlength: 280, rows: 3, placeholder: 'Only you can see this wish.' });
    const submit = h('button', { class: 'btn btn-gold', type: 'submit' }, 'Write my name');

    const form = h('form', { class: 'stack' },
      field('Display name', h('input', { type: 'text', name: 'displayName', required: true, minlength: 2, maxlength: 30, autocomplete: 'nickname', placeholder: 'A name or a pseudonym' }), 'This is the only name other travellers see.'),
      field('Email', h('input', { type: 'email', name: 'email', required: true, maxlength: 254, autocomplete: 'email' }), 'Never shown to anyone.'),
      field('Password', h('input', { type: 'password', name: 'password', required: true, minlength: 8, maxlength: 128, autocomplete: 'new-password' }), 'At least 8 characters.'),
      group('Birthday (day and month only)', birthdayFields()),
      field('A few words about you', intro, withCount(intro, 200)),
      group('Favourite lantern colour', colorPicker('lanternColor', null)),
      group('Your traveller', avatarPicker('avatar', null)),
      field('A personal wish (optional, private)', wish, withCount(wish, 280)),
      h('label', { class: 'check' },
        h('input', { type: 'checkbox', name: 'consent', required: true }),
        h('span', {}, 'I understand that my display name, birthday (day and month), introduction, avatar and lantern colour can be seen by other travellers. My email is never shown.')),
      error,
      submit,
      h('button', { class: 'link-btn', type: 'button', onclick: () => show(...loginView()) }, 'Already have a page? Log in'),
      closeBtn());

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      say(error, '');
      const fd = new FormData(form);
      const { error: msg, fields } = readProfileFields(fd);
      const email = String(fd.get('email') ?? '').trim();
      const password = String(fd.get('password') ?? '');
      const wishText = String(fd.get('wish') ?? '').trim();
      if (msg) return say(error, msg);
      if (password.length < 8) return say(error, 'Please choose a password with at least 8 characters.');
      if (wishText.length > 280) return say(error, 'Your wish can be at most 280 characters.');
      submit.disabled = true;
      submit.textContent = 'Writing…';
      try {
        await signUp({ email, password, wish: wishText, fields });
        show(...welcomeView());
      } catch (err) {
        console.error(err);
        say(error, friendlyError(err));
        submit.disabled = false;
        submit.textContent = 'Write my name';
      }
    });

    return [h('p', { class: 'book-kicker' }, 'Chapter One'), title('The Book of Travellers'),
      h('p', { class: 'hand' }, 'Write your name here, in ink that glows like lantern light.'), form];
  }

  function loginView() {
    const error = msgEl();
    const ok = msgEl();
    const email = h('input', { type: 'email', name: 'email', required: true, maxlength: 254, autocomplete: 'email' });
    const password = h('input', { type: 'password', name: 'password', required: true, maxlength: 128, autocomplete: 'current-password' });
    const submit = h('button', { class: 'btn btn-gold', type: 'submit' }, 'Log in');

    const form = h('form', { class: 'stack' },
      field('Email', email),
      field('Password', password),
      error, ok,
      submit,
      h('button', {
        class: 'link-btn', type: 'button',
        onclick: async () => {
          say(error, ''); say(ok, '');
          if (!email.value.trim() || !email.validity.valid) return say(error, 'Type your email above first.');
          try {
            await resetPassword(email.value.trim());
            say(ok, 'If that email has a page in the book, a letter is on its way.', true);
          } catch (err) { say(error, friendlyError(err)); }
        },
      }, 'Forgot your password?'),
      h('button', { class: 'link-btn', type: 'button', onclick: () => show(...signUpView()) }, 'New here? Write your name'),
      closeBtn());

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      say(error, '');
      submit.disabled = true;
      submit.textContent = 'Opening…';
      try {
        await logIn(email.value.trim(), password.value);
        done();
      } catch (err) {
        say(error, friendlyError(err));
        submit.disabled = false;
        submit.textContent = 'Log in';
      }
    });

    return [h('p', { class: 'book-kicker' }, 'Welcome back'), title('Open your page'), form];
  }

  if (!firebaseReady) show(...unconfiguredView());
  else show(...(mode === 'login' ? loginView() : signUpView()));
}
