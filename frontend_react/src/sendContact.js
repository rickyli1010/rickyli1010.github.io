const GENERIC_ERROR =
  'Sorry, your message could not be sent. Please email me instead.';

// Sends the contact form to the contact_api function, which holds the Sanity
// token. Throws an Error with a user-facing message when sending fails.
export const sendContact = async (contact) => {
  const url = process.env.REACT_APP_CONTACT_API_URL;
  if (!url) {
    console.error('REACT_APP_CONTACT_API_URL is not set');
    throw new Error(GENERIC_ERROR);
  }

  let response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(contact)
    });
  } catch {
    throw new Error(GENERIC_ERROR);
  }

  if (response.ok) return;

  // Only validation errors carry a message meant for the visitor.
  if (response.status === 400) {
    const data = await response.json().catch(() => null);
    throw new Error(data?.error || GENERIC_ERROR);
  }
  throw new Error(GENERIC_ERROR);
};
