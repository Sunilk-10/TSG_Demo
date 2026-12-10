import Breadcrumb from '../Breadcrumb/Breadcrumb.jsx';

export default function PageBanner({ eyebrow, title, lead, image, crumbs = [] }) {
  return (
    <section className={`page-banner ${image ? 'page-banner--image' : ''}`}>
      {image ? (
        <img className="page-banner__media" src={image} alt="" />
      ) : (
        <div className="page-banner__media page-banner__media--placeholder" aria-hidden="true" />
      )}
      <div className="wrap page-banner__content">
        <Breadcrumb items={crumbs} />
        {eyebrow && <p className="eyebrow eyebrow--light">{eyebrow}</p>}
        <h1 className="page-banner__title">{title}</h1>
        {lead && <p className="page-banner__lead">{lead}</p>}
      </div>
    </section>
  );
}
