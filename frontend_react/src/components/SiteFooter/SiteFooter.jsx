import './SiteFooter.scss';

const SiteFooter = ({ name, email, links }) => (
  <footer className="site-footer">
    <div className="wrap">
      <p>
        © {new Date().getFullYear()} {name}
      </p>
      <ul>
        <li>
          <a href={`mailto:${email}`}>{email}</a>
        </li>
        {links.map(({ id, label, href }) => (
          <li key={id}>
            <a href={href}>{label}</a>
          </li>
        ))}
      </ul>
    </div>
  </footer>
);

export default SiteFooter;
