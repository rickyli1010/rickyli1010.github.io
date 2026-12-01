import { useEffect } from 'react';

import SiteFooter from './components/SiteFooter/SiteFooter';
import SiteHeader from './components/SiteHeader/SiteHeader';
import defaultSite from './content/site.json';
import About from './sections/About/About';
import Contact from './sections/Contact/Contact';
import Experience from './sections/Experience/Experience';
import Hero from './sections/Hero/Hero';
import Process from './sections/Process/Process';
import Services from './sections/Services/Services';
import Showcase from './sections/Showcase/Showcase';

// All text comes from content/site.json. Tests pass their own copy of it.
const App = ({ site = defaultSite }) => {
  const { header, showcase, contact } = site;
  const hasShowcase = showcase.items.length > 0;
  const nav = header.nav.filter(({ id }) => id !== 'showcase' || hasShowcase);

  // When the page opens at a link such as "/#about", the browser looks for the
  // section before it exists.
  useEffect(() => {
    document
      .getElementById(window.location.hash.slice(1))
      ?.scrollIntoView({ behavior: 'instant' });
  }, []);

  return (
    <>
      <SiteHeader copy={header} nav={nav} />
      <main id="main" tabIndex={-1}>
        <Hero copy={site.hero} name={header.name} />
        <Services copy={site.services} />
        {hasShowcase && <Showcase copy={showcase} />}
        <Experience copy={site.experience} />
        <Process copy={site.process} />
        <About copy={site.about} />
        <Contact copy={contact} />
      </main>
      <SiteFooter name={header.name} email={contact.email} links={site.links} />
    </>
  );
};

export default App;
