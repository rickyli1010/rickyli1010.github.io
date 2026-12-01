import './Services.scss';

const Services = ({ copy }) => (
  <section id="services" className="band" aria-labelledby="services-title">
    <div className="wrap">
      <h2 id="services-title">{copy.title}</h2>
      <ul className="services">
        {copy.items.map(({ id, title, description }) => (
          <li key={id} className="card">
            <h3>{title}</h3>
            <p>{description}</p>
          </li>
        ))}
      </ul>
    </div>
  </section>
);

export default Services;
