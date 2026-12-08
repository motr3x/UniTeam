import { Link } from 'react-router-dom';
import { PROJECT_STATUS_LABEL } from '../utils.js';

export default function ProjectCard({ project }) {
  return (
    <div className="card">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <Link to={`/projects/${project.id}`}><h2 style={{ margin: 0 }}>{project.title}</h2></Link>
        <span className={`tag ${project.status}`}>{PROJECT_STATUS_LABEL[project.status] || project.status}</span>
      </div>
      <p style={{ margin: '8px 0' }}>{project.description}</p>
      <div className="muted">Требуются: {project.required_roles}</div>
      <div className="muted" style={{ marginTop: 6 }}>ID проекта: {project.id}</div>
    </div>
  );
}
