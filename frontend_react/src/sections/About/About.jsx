import './About.scss';

const About = ({ copy }) => {
  const { photo } = copy;

  return (
    <section id="about" className="band" aria-labelledby="about-title">
      <div className="wrap about">
        <div className="about__photo">
          {photo.src ? (
            <img src={photo.src} alt={photo.alt} />
          ) : (
            <span aria-hidden="true">{photo.initials}</span>
          )}
        </div>
        <div>
          <h2 id="about-title">{copy.title}</h2>
          <p className="about__text">{copy.paragraph}</p>
          <div className="about__facts">
            <div>
              <h3>{copy.skillsTitle}</h3>
              <p>{copy.skills.join(', ')}</p>
            </div>
            <div>
              <h3>{copy.educationTitle}</h3>
              {copy.education.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </div>
          </div>
          <p className="about__earlier">{copy.earlier}</p>
        </div>
      </div>
    </section>
  );
};

export default About;
