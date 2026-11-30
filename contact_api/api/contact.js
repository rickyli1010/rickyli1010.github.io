// Vercel serverless function: stores a contact form message in Sanity.
// The Sanity token lives only in this function's environment, never in the
// browser bundle.

const LIMITS = { name: 100, email: 254, message: 5000 };
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const allowedOrigins = () =>
  (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

const readField = (body, field) =>
  typeof body[field] === 'string' ? body[field].trim() : '';

const validate = ({ name, email, message }) => {
  if (!name || !email || !message) {
    return 'Name, email and message are required.';
  }
  if (!EMAIL_PATTERN.test(email)) {
    return 'Please enter a valid email address.';
  }
  if (
    name.length > LIMITS.name ||
    email.length > LIMITS.email ||
    message.length > LIMITS.message
  ) {
    return 'One of the fields is too long.';
  }
  return null;
};

const readBody = (req) => {
  try {
    // Vercel's req.body getter throws when the JSON is malformed.
    const { body } = req;
    return body && typeof body === 'object' && !Array.isArray(body)
      ? body
      : null;
  } catch {
    return null;
  }
};

export default async function handler(req, res) {
  const { origin } = req.headers;
  const originAllowed = allowedOrigins().includes(origin);

  res.setHeader('Vary', 'Origin');
  if (originAllowed) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  }

  if (!originAllowed) {
    return res.status(403).json({ error: 'Origin not allowed.' });
  }
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST, OPTIONS');
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  const body = readBody(req);
  if (!body) {
    return res.status(400).json({ error: 'Invalid request body.' });
  }

  const contact = {
    name: readField(body, 'name'),
    email: readField(body, 'email'),
    message: readField(body, 'message')
  };
  const problem = validate(contact);
  if (problem) {
    return res.status(400).json({ error: problem });
  }

  const { SANITY_PROJECT_ID, SANITY_WRITE_TOKEN } = process.env;
  const dataset = process.env.SANITY_DATASET || 'production';
  if (!SANITY_PROJECT_ID || !SANITY_WRITE_TOKEN) {
    console.error('SANITY_PROJECT_ID or SANITY_WRITE_TOKEN is not set');
    return res.status(500).json({ error: 'Could not send your message.' });
  }

  try {
    const response = await fetch(
      `https://${SANITY_PROJECT_ID}.api.sanity.io/v2022-02-01/data/mutate/${dataset}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${SANITY_WRITE_TOKEN}`
        },
        body: JSON.stringify({
          // The dataset is publicly readable. An id containing a dot keeps the
          // message private; the trailing dot makes Sanity generate the rest.
          mutations: [{ create: { _id: 'contact.', _type: 'contact', ...contact } }]
        }),
        signal: AbortSignal.timeout(8000)
      }
    );

    if (!response.ok) {
      console.error(`Sanity rejected the message: HTTP ${response.status}`);
      return res.status(502).json({ error: 'Could not send your message.' });
    }
  } catch (error) {
    console.error(`Sanity request failed: ${error.name}`);
    return res.status(502).json({ error: 'Could not send your message.' });
  }

  return res.status(201).json({ ok: true });
}
