import {
  createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged,
  deleteUser, reauthenticateWithCredential, EmailAuthProvider, sendPasswordResetEmail,
} from 'firebase/auth';
import {
  doc, getDoc, setDoc, updateDoc, deleteDoc, deleteField, writeBatch, serverTimestamp,
  collection, query, where, getDocs,
} from 'firebase/firestore';
import { auth, db } from './firebase.js';

const BOAT_NAMES = ['Little Lantern', 'Moonwake', 'Star Drifter', 'Silver Wren', 'Evening Star', 'Quiet Tide'];

export function friendlyError(err) {
  const map = {
    'auth/email-already-in-use': 'That email already has a page in the book. Try logging in instead.',
    'auth/invalid-email': "That email address doesn't look right.",
    'auth/weak-password': 'Please choose a longer password (at least 8 characters).',
    'auth/invalid-credential': 'Email or password not recognised.',
    'auth/wrong-password': 'Email or password not recognised.',
    'auth/user-not-found': 'Email or password not recognised.',
    'auth/too-many-requests': 'Too many tries. Please wait a little and try again.',
    'auth/network-request-failed': 'No connection to the sea. Check your internet and try again.',
    'auth/operation-not-allowed': 'Email/Password sign-in is not switched on in Firebase yet (see README).',
    'auth/requires-recent-login': 'Please log in again, then retry.',
    'permission-denied': 'The sky said no. Check that the Firestore rules are published (see README).',
    unavailable: 'The sea is unreachable right now. Please try again.',
  };
  return map[err?.code] || 'Something went wrong. Please try again.';
}

/* The auth listener fires as soon as the account exists, before its Firestore docs are written.
   We hold it back until sign-up has finished writing. */
let pending = null;
export function onUser(cb) {
  return onAuthStateChanged(auth, async (user) => {
    const wait = pending;
    if (wait) await wait;
    cb(user);
  });
}

export async function signUp({ email, password, wish, fields }) {
  let release;
  pending = new Promise((r) => { release = r; });
  try {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    const uid = cred.user.uid;
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'users', uid), {
        email,
        privateWish: wish,
        settings: { hidden: false, defaultWishVisibility: 'private' },
        createdAt: serverTimestamp(),
      });
      batch.set(doc(db, 'publicProfiles', uid), {
        displayName: fields.displayName,
        birthDay: fields.birthDay,
        birthMonth: fields.birthMonth,
        intro: fields.intro,
        lanternColor: fields.lanternColor,
        boatName: BOAT_NAMES[Math.floor(Math.random() * BOAT_NAMES.length)],
        avatar: fields.avatar,
        createdAt: serverTimestamp(),
      });
      await batch.commit();
    } catch (err) {
      await deleteUser(cred.user).catch(() => {}); // don't leave a half-made account behind
      throw err;
    }
    return uid;
  } finally {
    release();
    pending = null;
  }
}

export const logIn = (email, password) => signInWithEmailAndPassword(auth, email, password);
export const logOut = () => signOut(auth);
export const resetPassword = (email) => sendPasswordResetEmail(auth, email);

/** Loads private + public data. When the member is hidden, their profile lives in users/{uid}.settings.hiddenProfile. */
export async function loadMe(uid) {
  const [u, p] = await Promise.all([getDoc(doc(db, 'users', uid)), getDoc(doc(db, 'publicProfiles', uid))]);
  if (!u.exists()) return null;
  const priv = u.data();
  if (p.exists()) return { uid, priv, profile: p.data(), hidden: false };
  return { uid, priv, profile: priv.settings?.hiddenProfile || null, hidden: Boolean(priv.settings?.hiddenProfile) };
}

export async function updateProfile(uid, current, fields, hidden) {
  const merged = { ...current, ...fields };
  if (hidden) await updateDoc(doc(db, 'users', uid), { 'settings.hiddenProfile': merged });
  else await updateDoc(doc(db, 'publicProfiles', uid), fields);
  return merged;
}

export const setPrivateWish = (uid, text) => updateDoc(doc(db, 'users', uid), { privateWish: text });
export const setDefaultVisibility = (uid, v) => updateDoc(doc(db, 'users', uid), { 'settings.defaultWishVisibility': v });

export async function setHidden(uid, hide, profile) {
  if (hide) {
    await updateDoc(doc(db, 'users', uid), { 'settings.hidden': true, 'settings.hiddenProfile': profile });
    await deleteDoc(doc(db, 'publicProfiles', uid));
  } else {
    await setDoc(doc(db, 'publicProfiles', uid), profile);
    await updateDoc(doc(db, 'users', uid), { 'settings.hidden': false, 'settings.hiddenProfile': deleteField() });
  }
}

export async function getMyWishes(uid) {
  const snap = await getDocs(query(collection(db, 'wishes'), where('uid', '==', uid)));
  const ms = (w) => w.createdAt?.toMillis?.() ?? Date.now();
  return snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => ms(b) - ms(a));
}
export const deleteWish = (id) => deleteDoc(doc(db, 'wishes', id));

async function deleteMany(refs) {
  for (let i = 0; i < refs.length; i += 400) {
    const batch = writeBatch(db);
    refs.slice(i, i + 400).forEach((r) => batch.delete(r));
    await batch.commit();
  }
}

export async function deleteMyWishes(uid) {
  const snap = await getDocs(query(collection(db, 'wishes'), where('uid', '==', uid)));
  await deleteMany(snap.docs.map((d) => d.ref));
}

/** Re-checks the password first, then removes every Firestore doc, then the login itself. */
export async function deleteAccount(password) {
  const user = auth.currentUser;
  await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, password));
  const uid = user.uid;
  const [wishes, blocks, matches] = await Promise.all([
    getDocs(query(collection(db, 'wishes'), where('uid', '==', uid))),
    getDocs(collection(db, 'users', uid, 'blocks')),
    getDocs(query(collection(db, 'birthdayMatches'), where('members', 'array-contains', uid))),
  ]);
  await deleteMany([...wishes.docs, ...blocks.docs, ...matches.docs].map((d) => d.ref));
  await deleteDoc(doc(db, 'publicProfiles', uid)).catch(() => {});
  await deleteDoc(doc(db, 'users', uid));
  await deleteUser(user);
}
