// Sends the contact form to the contact_api function, which holds the Sanity
// token. Throws when sending fails. The error has a message only when there is
// one meant for the visitor.
export const sendContact = async (url, contact) => {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(contact)
  }).catch(() => {
    throw new Error();
  });

  if (response.ok) return;

  const data =
    response.status === 400 ? await response.json().catch(() => null) : null;
  throw new Error(data?.error || '');
};
