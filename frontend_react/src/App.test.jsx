import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import App from './App';
import site from './content/site.json';

const cafe = {
  id: 'cafe',
  title: 'Corner Cafe',
  business: 'Restaurant',
  label: 'Sample project',
  description: 'A menu that is easy to read on a phone.',
  image: '/showcase/cafe.webp',
  alt: 'Home page of the Corner Cafe sample site',
  href: '/samples/cafe/'
};
const withShowcase = (...items) => ({
  ...site,
  showcase: { ...site.showcase, items }
});
const sectionIds = () =>
  [...screen.getByRole('main').children].map(({ id }) => id);

afterEach(() => {
  window.location.hash = '';
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('sections', () => {
  test('the hero', () => {
    render(<App />);
    const hero = screen.getByRole('region', { name: site.hero.headline });

    expect(within(hero).getByRole('heading', { level: 1 })).toHaveTextContent(
      site.hero.headline
    );
    expect(within(hero).getByText(site.hero.location)).toBeInTheDocument();
    expect(within(hero).getAllByRole('link')).toHaveLength(1);
    expect(
      within(hero).getByRole('img', { name: site.hero.portrait.alt })
    ).toBeInTheDocument();
  });

  test.each([
    ['services', site.services.items.map((item) => item.title)],
    ['experience', site.experience.items.map((item) => item.employer)],
    ['process', site.process.steps.map((step) => step.title)]
  ])('%s', (id, headings) => {
    render(<App />);
    const section = screen.getByRole('region', { name: site[id].title });

    expect(
      within(section)
        .getAllByRole('heading', { level: 3 })
        .map((heading) => heading.textContent)
    ).toEqual(headings);
  });

  test('about', () => {
    const photo = { src: '', alt: 'Ricky', initials: 'RL' };
    render(<App site={{ ...site, about: { ...site.about, photo } }} />);
    const about = screen.getByRole('region', { name: site.about.title });

    expect(within(about).getByText(site.about.paragraph)).toBeInTheDocument();
    expect(within(about).getByText(site.about.education[0])).toBeInTheDocument();
    expect(within(about).getByText('RL')).toBeInTheDocument();
  });

  test('about with a photo', () => {
    const photo = { src: '/images/me.webp', alt: 'Ricky at a desk', initials: 'RL' };
    render(<App site={{ ...site, about: { ...site.about, photo } }} />);

    expect(screen.getByRole('img', { name: photo.alt })).toBeInTheDocument();
    expect(screen.queryByText('RL')).not.toBeInTheDocument();
  });

  test('the footer', () => {
    render(<App />);
    const footer = screen.getByRole('contentinfo');

    expect(footer).toHaveTextContent(String(new Date().getFullYear()));
    for (const { label, href } of site.links) {
      expect(within(footer).getByRole('link', { name: label })).toHaveAttribute(
        'href',
        href
      );
    }
  });
});

describe('navigation', () => {
  test.each([
    ['without samples', withShowcase()],
    ['with a sample', withShowcase(cafe)]
  ])('every link has a section, in the same order, %s', (_, copy) => {
    render(<App site={copy} />);
    const links = within(screen.getByRole('navigation'))
      .getAllByRole('link', { hidden: true })
      .map((link) => link.getAttribute('href').slice(1));

    expect(['home', ...links]).toEqual(sectionIds());
  });

  test('a link to a section opens the page there', () => {
    const scrolled = [];
    Element.prototype.scrollIntoView = function () {
      scrolled.push(this.id);
    };
    window.location.hash = '#about';
    render(<App />);
    window.location.hash = '';
    render(<App />);
    delete Element.prototype.scrollIntoView;

    expect(scrolled).toEqual(['about']);
  });

  test('the menu opens, and Escape closes it and returns focus', () => {
    render(<App />);
    const menu = screen.getByRole('button', { name: site.header.menu });
    expect(menu).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(menu);
    expect(menu).toHaveAttribute('aria-expanded', 'true');

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(menu).toHaveAttribute('aria-expanded', 'false');
    expect(menu).toHaveFocus();
  });

  test('the menu closes when a link is chosen or the page is pressed', () => {
    render(<App />);
    const menu = screen.getByRole('button', { name: site.header.menu });

    fireEvent.click(menu);
    fireEvent.click(screen.getByRole('link', { name: site.about.title }));
    expect(menu).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(menu);
    fireEvent.pointerDown(screen.getByRole('main'));
    expect(menu).toHaveAttribute('aria-expanded', 'false');
  });
});

describe('showcase', () => {
  test('is hidden while there are no samples', () => {
    render(<App site={withShowcase()} />);
    expect(sectionIds()).not.toContain('showcase');
  });

  test('shows each sample with its label and a named link', () => {
    render(<App site={withShowcase(cafe)} />);
    const section = screen.getByRole('region', { name: site.showcase.title });

    expect(within(section).getByText('Sample project')).toBeInTheDocument();
    expect(within(section).getByRole('img', { name: cafe.alt })).toHaveAttribute(
      'src',
      cafe.image
    );
    expect(
      within(section).getByRole('link', { name: 'View site: Corner Cafe' })
    ).toHaveAttribute('href', cafe.href);
  });

  // One card fits at a time, and the row is halfway from the third to the fourth.
  test.each([
    ['next', 'forward', 1],
    ['previous', 'back', -1]
  ])('%s keeps going %s while the row is still moving', (button, _, direction) => {
    const width = 300;
    const scrollLeft = 2.5 * width;
    const scrollTo = vi.fn();
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(6 * width);
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(width);
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function () {
      const card = [...document.querySelectorAll('.showcase__card')].indexOf(this);
      const left = card < 0 ? 0 : card * width - scrollLeft;
      return { left, right: left + width };
    });
    const items = [1, 2, 3, 4, 5, 6].map((n) => ({ ...cafe, id: `cafe-${n}` }));
    render(<App site={withShowcase(...items)} />);
    const row = document.getElementById('showcase-row');
    Object.assign(row, { scrollTo, scrollLeft });

    fireEvent.click(screen.getByRole('button', { name: site.showcase[button] }));

    const { left } = scrollTo.mock.calls[0][0];
    expect(Math.sign(left - scrollLeft)).toBe(direction);
    expect(Math.abs(left - scrollLeft)).toBeLessThanOrEqual(1.5 * width);
  });

  const makeover = {
    ...cafe,
    id: 'salon',
    title: 'Corner Salon',
    label: 'Makeover',
    image: '/showcase/salon.webp',
    alt: 'The new Corner Salon site',
    href: 'https://example.com/',
    before: { image: '/showcase/salon-before.webp', alt: 'The old Corner Salon site', href: 'https://example.com/before/' },
    result: 'Loads in 2 seconds instead of 9.'
  };

  test('a makeover switches between the new and the old site', () => {
    render(<App site={withShowcase(makeover)} />);
    const section = screen.getByRole('region', { name: site.showcase.title });
    const group = within(section).getByRole('group', { name: `${site.showcase.view}: Corner Salon` });
    const after = within(group).getByRole('button', { name: site.showcase.afterLabel });
    const before = within(group).getByRole('button', { name: site.showcase.beforeLabel });

    expect(after).toHaveAttribute('aria-pressed', 'true');
    expect(within(section).getByRole('img')).toHaveAttribute('src', makeover.image);

    fireEvent.click(before);
    expect(before).toHaveAttribute('aria-pressed', 'true');
    expect(after).toHaveAttribute('aria-pressed', 'false');
    expect(within(section).getByRole('img', { name: makeover.before.alt })).toHaveAttribute(
      'src',
      makeover.before.image
    );

    fireEvent.click(after);
    expect(within(section).getByRole('img', { name: makeover.alt })).toBeInTheDocument();
    expect(within(section).getByText(makeover.result)).toBeInTheDocument();
    expect(
      within(section).getByRole('link', { name: `${site.showcase.beforeLinkLabel}: Corner Salon` })
    ).toHaveAttribute('href', makeover.before.href);
  });

  test('a sample without an old site has no switch and one link', () => {
    render(<App site={withShowcase(cafe)} />);
    const section = screen.getByRole('region', { name: site.showcase.title });
    expect(within(section).queryByRole('group')).not.toBeInTheDocument();
    expect(within(section).getAllByRole('link')).toHaveLength(1);
  });

  test('has no arrows while everything fits', () => {
    render(<App site={withShowcase(cafe)} />);
    expect(
      screen.queryByRole('button', { name: site.showcase.next })
    ).not.toBeInTheDocument();
  });
});

describe('contact', () => {
  const { form, email, emailButton } = site.contact;
  const url = 'https://example.com/api/contact';

  const fillAndSend = () => {
    for (const [label, value] of [
      [form.name, 'Ann'],
      [form.email, 'ann@example.com'],
      [form.message, 'Hello']
    ]) {
      fireEvent.change(screen.getByLabelText(label), { target: { value } });
    }
    fireEvent.click(screen.getByRole('button', { name: form.submit }));
  };
  const renderForm = (fetch) => {
    vi.stubEnv('VITE_CONTACT_API_URL', url);
    vi.stubGlobal('fetch', fetch);
    render(<App />);
  };

  test('shows an email button instead of the form without a function', () => {
    vi.stubEnv('VITE_CONTACT_API_URL', '');
    render(<App />);

    expect(screen.getByRole('link', { name: emailButton })).toHaveAttribute(
      'href',
      `mailto:${email}`
    );
    expect(screen.queryByLabelText(form.name)).not.toBeInTheDocument();
  });

  test.each([
    ['only in the footer, below the button', '', false],
    ['next to the form too', url, true]
  ])('shows the email address %s', (_, value, inSection) => {
    vi.stubEnv('VITE_CONTACT_API_URL', value);
    render(<App />);
    const address = (role) =>
      within(screen.getByRole(role)).queryAllByRole('link', { name: email });

    expect(address('contentinfo')).toHaveLength(1);
    expect(address('main')).toHaveLength(inSection ? 1 : 0);
  });

  test('sends the message and moves focus to the confirmation', async () => {
    const fetch = vi.fn().mockResolvedValue({ ok: true, status: 201 });
    renderForm(fetch);
    fillAndSend();

    expect(await screen.findByText(form.success)).toHaveFocus();
    expect(fetch).toHaveBeenCalledOnce();
    expect(fetch.mock.calls[0][0]).toBe(url);
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({
      name: 'Ann',
      email: 'ann@example.com',
      message: 'Hello'
    });
  });

  test('does not send twice while sending', async () => {
    const fetch = vi.fn(() => new Promise(() => {}));
    renderForm(fetch);
    fillAndSend();
    fireEvent.submit(screen.getByLabelText(form.name).form);

    await waitFor(() =>
      expect(screen.getByRole('button', { name: form.sending })).toBeInTheDocument()
    );
    expect(fetch).toHaveBeenCalledOnce();
  });

  test.each([
    ['an invalid field', { status: 400, json: async () => ({ error: 'Bad email.' }) }, 'Bad email.'],
    ['an unreadable reply', { status: 400, json: async () => JSON.parse('{') }, form.error],
    ['a server failure', { status: 502, json: async () => ({ error: 'secret' }) }, form.error],
    ['no connection', new TypeError('Failed to fetch'), form.error]
  ])('keeps the text and explains %s', async (_, reply, message) => {
    renderForm(
      reply instanceof Error
        ? vi.fn().mockRejectedValue(reply)
        : vi.fn().mockResolvedValue({ ok: false, ...reply })
    );
    fillAndSend();

    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expect(screen.getByLabelText(form.message)).toHaveValue('Hello');
    expect(screen.getByRole('button', { name: form.submit })).toBeInTheDocument();
  });

  test('requires every field', () => {
    renderForm(vi.fn());
    for (const label of [form.name, form.email, form.message]) {
      expect(screen.getByLabelText(label)).toBeRequired();
    }
  });
});
