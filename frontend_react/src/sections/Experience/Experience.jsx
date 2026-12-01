import './Experience.scss';

const Experience = ({ copy }) => (
  <section id="experience" className="band" aria-labelledby="experience-title">
    <div className="wrap">
      <h2 id="experience-title">{copy.title}</h2>
      <p className="lead">{copy.intro}</p>
      <ul className="experience">
        {copy.items.map(({ id, employer, role, description }) => (
          <li key={id} className="card">
            <div>
              <h3>{employer}</h3>
              <p className="experience__role">{role}</p>
            </div>
            <p>{description}</p>
          </li>
        ))}
      </ul>
    </div>
  </section>
);

export default Experience;
