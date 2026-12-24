// Makes the text to paste into Vercel's settings. It all happens in this browser; nothing is sent or saved.
document.querySelector('form').onsubmit = async e => {
  e.preventDefault();
  const f = e.target, v = n => f.elements[n].value.trim(), out = f.querySelector('.error');
  out.textContent = v('password').length < 6 ? 'Use at least 6 characters for the first password.' : /["\\\s]/.test(v('password')) ? 'Leave out spaces, quotes and backslashes in the password.'
    : !/^[\w.-]+\.apps\.googleusercontent\.com$/.test(v('id')) ? 'The client ID should end in .apps.googleusercontent.com.' : !/^[\w-]{20,}$/.test(v('secret')) ? 'Check the client secret.' : '';
  if (out.textContent) return;
  const key = [...crypto.getRandomValues(new Uint8Array(32))].map(b => b.toString(16).padStart(2, '0')).join('');
  await navigator.clipboard.writeText(`SESSION_SECRET="${key}"\nADMIN_USERNAME="admin"\nADMIN_FIRST_PASSWORD="${v('password')}"\nGOOGLE_CLIENT_ID="${v('id')}"\nGOOGLE_CLIENT_SECRET="${v('secret')}"\n`);
  f.querySelector('.button').textContent = 'Copied. Paste it in Vercel.';
};
