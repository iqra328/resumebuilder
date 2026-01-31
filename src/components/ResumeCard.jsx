import { Link } from "react-router-dom";
import "./ResumeCard.css";

export default function ResumeCard({ resume }) {
  return (
    <div className="resume-card">
      <div className="card-header">
        <h2>{resume.name || "Unnamed Resume"}</h2>
        <p className="role">{resume.role || "Professional"}</p>
      </div>

      <div className="skills">
        {resume.skills
          ? resume.skills.split(",").map((skill, i) => (
              <span key={i} className="skill-badge">
                {skill.trim()}
              </span>
            ))
          : null}
      </div>

      <p className="summary">
        {resume.summary
          ? resume.summary.length > 120
            ? resume.summary.slice(0, 120) + "..."
            : resume.summary
          : "No summary provided."}
      </p>

      <div className="card-footer">
        <Link
          to={`/preview/${resume.id}`}
          className="btn preview-btn"
        >
          Preview
        </Link>
        <Link
          to={`/create?id=${resume.id}`}
          className="btn edit-btn"
        >
          Edit
        </Link>
      </div>
    </div>
  );
}
