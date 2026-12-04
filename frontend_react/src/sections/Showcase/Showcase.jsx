import { useEffect, useRef, useState } from 'react';

import './Showcase.scss';

// The first and last project that are fully in view, or the nearest one if none
// are, such as while the row is moving.
const findInView = (row) => {
  const box = row.getBoundingClientRect();
  const cards = [...row.querySelectorAll('.showcase__card')];
  const distances = cards.map((card) =>
    Math.abs(card.getBoundingClientRect().left - box.left)
  );
  const nearest = distances.indexOf(Math.min(...distances));
  const full = cards.flatMap((card, i) => {
    const { left, right } = card.getBoundingClientRect();
    return left >= box.left - 2 && right <= box.right + 2 ? [i] : [];
  });
  return { cards, first: full[0] ?? nearest, last: full.at(-1) ?? nearest };
};

const Arrow = ({ path }) => (
  <svg
    viewBox="0 0 24 24"
    width="22"
    height="22"
    aria-hidden="true"
    focusable="false"
  >
    <path
      d={path}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

// One project. A makeover also has its old site: two buttons switch the
// screenshot between after and before, and a second link opens the old site.
const ShowcaseCard = ({ item, copy }) => {
  const [showBefore, setShowBefore] = useState(false);
  const { before } = item;
  const shown = before && showBefore ? before : item;

  return (
    <li className="card showcase__card">
      <div className="showcase__image">
        <img src={shown.image} alt={shown.alt} loading="lazy" />
        {before && (
          <div
            className="showcase__switch"
            role="group"
            aria-label={`${copy.view}: ${item.title}`}
          >
            <button
              type="button"
              aria-pressed={!showBefore}
              onClick={() => setShowBefore(false)}
            >
              {copy.afterLabel}
            </button>
            <button
              type="button"
              aria-pressed={showBefore}
              onClick={() => setShowBefore(true)}
            >
              {copy.beforeLabel}
            </button>
          </div>
        )}
      </div>
      <div className="showcase__text">
        <h3>{item.title}</h3>
        <p className="showcase__kind">
          <span>{item.label}</span> <span>{item.business}</span>
        </p>
        <p>{item.description}</p>
        {item.result && <p className="showcase__result">{item.result}</p>}
        <p className="showcase__links">
          <a href={item.href}>
            {copy.linkLabel}
            <span className="visually-hidden">: {item.title}</span>
          </a>
          {before && (
            <a href={before.href}>
              {copy.beforeLinkLabel}
              <span className="visually-hidden">: {item.title}</span>
            </a>
          )}
        </p>
      </div>
    </li>
  );
};

const Showcase = ({ copy }) => {
  const { items } = copy;
  const rowRef = useRef(null);
  const [view, setView] = useState({ first: 0, last: 0, scrolls: false });

  useEffect(() => {
    const row = rowRef.current;
    const update = () => {
      const { first, last } = findInView(row);
      const scrolls = row.scrollWidth > row.clientWidth + 2;
      setView((old) =>
        old.first === first && old.last === last && old.scrolls === scrolls
          ? old
          : { first, last, scrolls }
      );
    };

    // Waits for scrolling to pause, so the count is not announced on the way.
    let timer;
    const onScroll = () => {
      clearTimeout(timer);
      timer = setTimeout(update, 120);
    };
    const observer = new ResizeObserver(update);
    observer.observe(row);
    row.addEventListener('scroll', onScroll);
    update();

    return () => {
      clearTimeout(timer);
      observer.disconnect();
      row.removeEventListener('scroll', onScroll);
    };
  }, [items]);

  const move = (direction) => {
    const row = rowRef.current;
    const { cards, first, last } = findInView(row);
    const target = first + direction * (last - first + 1);
    const card = cards[Math.max(0, Math.min(cards.length - 1, target))];
    const inset = parseFloat(getComputedStyle(row).scrollPaddingLeft) || 0;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

    row.scrollTo({
      left:
        row.scrollLeft +
        card.getBoundingClientRect().left -
        row.getBoundingClientRect().left -
        inset,
      behavior: reduce ? 'auto' : 'smooth'
    });
  };

  const { first, last, scrolls } = view;
  const shown = first === last ? first + 1 : `${first + 1}–${last + 1}`;

  return (
    <section
      id="showcase"
      className="band showcase"
      aria-labelledby="showcase-title"
    >
      <div className="wrap">
        <div className="showcase__head">
          <div>
            <h2 id="showcase-title">{copy.title}</h2>
            <p className="lead">{copy.intro}</p>
          </div>
          {scrolls && (
            <div
              className="showcase__controls"
              role="group"
              aria-label={copy.browse}
            >
              <p aria-live="polite">
                {`${shown} ${copy.of} ${items.length}`}
              </p>
              {/* aria-disabled, not disabled, so the arrow keeps focus. */}
              <button
                type="button"
                aria-label={copy.previous}
                aria-controls="showcase-row"
                aria-disabled={first === 0}
                onClick={() => move(-1)}
              >
                <Arrow path="M15 5 8 12l7 7" />
              </button>
              <button
                type="button"
                aria-label={copy.next}
                aria-controls="showcase-row"
                aria-disabled={last === items.length - 1}
                onClick={() => move(1)}
              >
                <Arrow path="m9 5 7 7-7 7" />
              </button>
            </div>
          )}
        </div>
        <div
          id="showcase-row"
          className="showcase__row"
          role="region"
          aria-label={copy.rowLabel}
          tabIndex={scrolls ? 0 : undefined}
          ref={rowRef}
        >
          <ul className="showcase__list">
            {items.map((item) => (
              <ShowcaseCard key={item.id} item={item} copy={copy} />
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
};

export default Showcase;
