import { useLayoutEffect, useRef, useState } from 'react';

import { sendContact } from '../../sendContact';
import './Contact.scss';

const ContactForm = ({ copy, url }) => {
  const [status, setStatus] = useState('idle'); // idle, sending or sent
  const [error, setError] = useState('');
  const sentRef = useRef(null);

  // A layout effect, so that focus moves as soon as the confirmation appears.
  useLayoutEffect(() => {
    if (status === 'sent') sentRef.current.focus();
  }, [status]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (status === 'sending') return;
    const fields = new FormData(event.currentTarget);

    setStatus('sending');
    setError('');
    try {
      await sendContact(url, {
        name: fields.get('name'),
        email: fields.get('email'),
        message: fields.get('message')
      });
      setStatus('sent');
    } catch (err) {
      setError(err.message || copy.error);
      setStatus('idle');
    }
  };

  if (status === 'sent') {
    return (
      <p className="card contact__sent" tabIndex={-1} ref={sentRef}>
        {copy.success}
      </p>
    );
  }

  // The lengths match the limits in contact_api.
  return (
    <form className="card contact__form" onSubmit={handleSubmit}>
      <label>
        {copy.name}
        <input name="name" autoComplete="name" maxLength={100} required />
      </label>
      <label>
        {copy.email}
        <input
          name="email"
          type="email"
          autoComplete="email"
          maxLength={254}
          required
        />
      </label>
      <label>
        {copy.message}
        <textarea name="message" maxLength={5000} required />
      </label>
      {error && (
        <p className="contact__error" role="alert">
          {error}
        </p>
      )}
      <button
        className="button"
        type="submit"
        aria-disabled={status === 'sending'}
      >
        {status === 'sending' ? copy.sending : copy.submit}
      </button>
    </form>
  );
};

// Without a function to send to, visitors get an email button instead of a form.
const Contact = ({ copy }) => {
  const url = import.meta.env.VITE_CONTACT_API_URL;
  const mailto = `mailto:${copy.email}`;

  return (
    <section id="contact" className="band" aria-labelledby="contact-title">
      <div className={url ? 'wrap contact' : 'wrap'}>
        <div>
          <h2 id="contact-title">{copy.title}</h2>
          <p className="lead">{copy.intro}</p>
          {url ? (
            <p className="contact__email">
              <a href={mailto}>{copy.email}</a>
            </p>
          ) : (
            <a className="button contact__button" href={mailto}>
              {copy.emailButton}
            </a>
          )}
        </div>
        {url && <ContactForm copy={copy.form} url={url} />}
      </div>
    </section>
  );
};

export default Contact;
