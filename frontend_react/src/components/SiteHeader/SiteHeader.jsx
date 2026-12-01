import { useEffect, useRef, useState } from 'react';

import Logo from '../Logo/Logo';
import './SiteHeader.scss';

const SiteHeader = ({ copy, nav }) => {
  const [open, setOpen] = useState(false);
  const navRef = useRef(null);
  const buttonRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    const onKeyDown = (event) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      buttonRef.current.focus();
    };
    const closeOutside = (event) => {
      if (!navRef.current.contains(event.target)) setOpen(false);
    };

    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('focusin', closeOutside);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('focusin', closeOutside);
    };
  }, [open]);

  return (
    <>
      <a className="skip" href="#main">
        {copy.skip}
      </a>
      <header className="site-header">
        <div className="wrap site-header__bar">
          <a className="site-header__logo" href="#main">
            <Logo />
            <span>{copy.name}</span>
            <span className="visually-hidden">, {copy.home}</span>
          </a>
          <nav aria-label={copy.navLabel} ref={navRef}>
            <button
              type="button"
              className="site-header__menu"
              aria-expanded={open}
              aria-controls="site-nav"
              ref={buttonRef}
              onClick={() => setOpen(!open)}
            >
              {copy.menu}
            </button>
            <ul id="site-nav" className={open ? 'is-open' : undefined}>
              {nav.map(({ id, label }) => (
                <li key={id}>
                  <a href={`#${id}`} onClick={() => setOpen(false)}>
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>
    </>
  );
};

export default SiteHeader;
