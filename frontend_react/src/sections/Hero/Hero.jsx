import './Hero.scss';

const Hero = ({ copy, name }) => {
  const { headline, highlight, portrait } = copy;
  const start = headline.indexOf(highlight);

  return (
    <section id="home" className="band hero" aria-labelledby="home-title">
      <div className="wrap hero__layout">
        <div className="hero__copy">
          <p className="hero__greeting">
            {copy.greeting} <strong>{name}</strong>
          </p>
          <h1 id="home-title">
            {headline.slice(0, start)}
            <span>{highlight}</span>
            {headline.slice(start + highlight.length)}
          </h1>
          <p className="hero__summary">{copy.summary}</p>
          <div className="hero__action">
            <a className="button" href={copy.cta.href}>
              {copy.cta.label}
            </a>
            <span>{copy.location}</span>
          </div>
        </div>
        <div className="hero__figure">
          <img
            src={portrait.src}
            alt={portrait.alt}
            width="896"
            height="1152"
            fetchPriority="high"
          />
          <ul className="hero__badges">
            {copy.badges.map(({ id, label, image }) => (
              <li key={id}>
                <img src={image} alt={label} width="96" height="96" />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
};

export default Hero;
