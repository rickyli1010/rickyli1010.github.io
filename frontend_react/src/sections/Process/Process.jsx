import './Process.scss';

const Process = ({ copy }) => (
  <section id="process" className="band" aria-labelledby="process-title">
    <div className="wrap">
      <h2 id="process-title">{copy.title}</h2>
      <ol className="process">
        {copy.steps.map(({ id, title, description }) => (
          <li key={id}>
            <h3>{title}</h3>
            <p>{description}</p>
          </li>
        ))}
      </ol>
    </div>
  </section>
);

export default Process;
