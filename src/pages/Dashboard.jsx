import { useEffect, useState } from "react";
import { collection, getDocs, query, where, deleteDoc, doc } from "firebase/firestore";
import { db, auth } from "../components/firebase";
import { Link, useNavigate } from "react-router-dom";
import { FiEye, FiEdit, FiTrash2, FiCopy, FiShare2, FiDownload, FiPlus } from "react-icons/fi";
import { MdContentCopy } from "react-icons/md";
import "./Dashboard.css";

export default function Dashboard() {
  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    fetchResumes();
  }, []);

  const fetchResumes = async () => {
    if (!auth.currentUser) {
      navigate("/login");
      return;
    }

    try {
      setLoading(true);
      const q = query(
        collection(db, "resumes"),
        where("userId", "==", auth.currentUser.uid)
      );
      const snap = await getDocs(q);
      const resumesData = snap.docs.map((doc) => ({ 
        id: doc.id, 
        ...doc.data(),
        createdDate: doc.data().createdAt?.toDate() || new Date()
      }));
      // Sort by most recent first
      resumesData.sort((a, b) => b.createdDate - a.createdDate);
      setResumes(resumesData);
    } catch (err) {
      console.error("Error fetching resumes:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirmDelete) {
      setConfirmDelete(id);
      setTimeout(() => setConfirmDelete(null), 3000); 
      return;
    }

    try {
      await deleteDoc(doc(db, "resumes", id));
      setResumes(resumes.filter(r => r.id !== id));
      setConfirmDelete(null);
    } catch (err) {
      console.error("Error deleting resume:", err);
      alert("Failed to delete resume");
    }
  };

  const handleDuplicate = async (resume) => {
    try {
      const newResume = {
        ...resume,
        title: `${resume.title} (Copy)`,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      delete newResume.id;

      const docRef = doc(collection(db, "resumes"));
      await setDoc(docRef, newResume);
      
      // Refresh list
      fetchResumes();
      alert("Resume duplicated successfully!");
    } catch (err) {
      console.error("Error duplicating resume:", err);
      alert("Failed to duplicate resume");
    }
  };

  const handleShare = (id) => {
    const shareUrl = `${window.location.origin}/preview/${id}`;
    navigator.clipboard.writeText(shareUrl)
      .then(() => alert("Share link copied to clipboard!"))
      .catch(() => {
        // Fallback for older browsers
        const tempInput = document.createElement('input');
        tempInput.value = shareUrl;
        document.body.appendChild(tempInput);
        tempInput.select();
        document.execCommand('copy');
        document.body.removeChild(tempInput);
        alert("Share link copied to clipboard!");
      });
  };

  const filteredResumes = resumes.filter(resume =>
    resume.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    resume.personal?.fullName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    resume.description?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  if (loading) {
    return (
      <div className="dashboard-loading">
        <div className="spinner"></div>
        <p>Loading your resumes...</p>
      </div>
    );
  }

  return (
    <div className="dashboard-container">
      <header className="dashboard-header">
        <div className="header-content">
          <h1>My Resumes</h1>
          <p className="subtitle">Manage and edit your resumes</p>
        </div>
        <Link to="/create" className="btn-create">
          <FiPlus /> Create New Resume
        </Link>
      </header>

      {/* Stats */}
      <div className="dashboard-stats">
        <div className="stat-card">
          <h3>{resumes.length}</h3>
          <p>Total Resumes</p>
        </div>
          <div className="stat-card">
          <h3>{resumes.length}</h3>
          <p>Total Resumes</p>
<Link to="/templates" className="btn-templates">
            View Templates
          </Link>        </div>
        
        <div className="stat-card">
          <h3>{resumes.filter(r => new Date() - r.createdDate < 7 * 24 * 60 * 60 * 1000).length}</h3>
          <p>Created This Week</p>
        </div>
        <div className="stat-card">
          <h3>{resumes.filter(r => r.updatedAt).length}</h3>
          <p>Recently Updated</p>
        </div>
      </div>

      {/* Search and Filter */}
      <div className="dashboard-controls">
        <div className="search-box">
          <input
            type="text"
            placeholder="Search resumes..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
          {searchTerm && (
            <button 
              onClick={() => setSearchTerm("")}
              className="clear-search"
            >
              ✕
            </button>
          )}
        </div>
        
        <div className="filter-options">
          <select className="filter-select">
            <option value="all">All Resumes</option>
            <option value="recent">Recently Updated</option>
            <option value="oldest">Oldest First</option>
          </select>
        </div>
      </div>

      {resumes.length === 0 ? (
        <div className="no-resumes">
          <div className="empty-state">
            <div className="empty-icon">📄</div>
            <h2>No resumes yet</h2>
            <p>Create your first professional resume to get started</p>
            <Link to="/create" className="btn-create-alt">
              <FiPlus /> Create Your First Resume
            </Link>
          </div>
        </div>
      ) : filteredResumes.length === 0 ? (
        <div className="no-results">
          <p>No resumes found matching your search.</p>
          <button 
            onClick={() => setSearchTerm("")}
            className="btn-clear-search"
          >
            Clear Search
          </button>
        </div>
      ) : (
        <>
          <div className="resume-count">
            Showing {filteredResumes.length} of {resumes.length} resumes
          </div>

          <div className="resume-grid">
            {filteredResumes.map((r) => (
              <div key={r.id} className="resume-card">
                <div className="card-header">
                  {r.profileImage ? (
                    <img src={r.profileImage} alt="Profile" className="card-profile-img" />
                  ) : (
                    <div className="card-profile-placeholder">
                      {r.personal?.fullName?.charAt(0) || "R"}
                    </div>
                  )}
                  <div className="card-title-section">
                    <h2 className="card-title">{r.title || "Untitled Resume"}</h2>
                    <p className="card-subtitle">{r.personal?.fullName || "No Name"}</p>
                  </div>
                  <div className="card-badge">
                    {new Date() - r.createdDate < 7 * 24 * 60 * 60 * 1000 && (
                      <span className="badge-new">NEW</span>
                    )}
                  </div>
                </div>

                <div className="card-content">
                  <p className="card-description">
                    {r.description || "No description provided."}
                  </p>
                  
                  <div className="card-meta">
                    <div className="meta-item">
                      <span className="meta-label">Created:</span>
                      <span className="meta-value">{formatDate(r.createdDate)}</span>
                    </div>
                    {r.updatedAt && (
                      <div className="meta-item">
                        <span className="meta-label">Updated:</span>
                        <span className="meta-value">
                          {formatDate(r.updatedAt.seconds * 1000)}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="card-tags">
                    {r.skills?.split(',').slice(0, 3).map((skill, index) => (
                      <span key={index} className="tag">{skill.trim()}</span>
                    ))}
                    {r.skills?.split(',').length > 3 && (
                      <span className="tag-more">+{r.skills.split(',').length - 3} more</span>
                    )}
                  </div>
                </div>

                <div className="card-actions">
                  <div className="primary-actions">
                    <Link to={`/preview/${r.id}`} className="action-btn view" title="Preview">
                      <FiEye /> <span>Preview</span>
                    </Link>
                    <Link to={`/create?id=${r.id}`} className="action-btn edit" title="Edit">
                      <FiEdit /> <span>Edit</span>
                    </Link>
                  </div>
                  
                  <div className="secondary-actions">
                    <button 
                      onClick={() => handleDuplicate(r)}
                      className="action-btn-icon" 
                      title="Duplicate"
                    >
                      <FiCopy />
                    </button>
                    <button 
                      onClick={() => handleShare(r.id)}
                      className="action-btn-icon" 
                      title="Share"
                    >
                      <FiShare2 />
                    </button>
                    <button 
                      onClick={() => handleDelete(r.id)}
                      className="action-btn-icon delete" 
                      title={confirmDelete === r.id ? "Confirm Delete" : "Delete"}
                    >
                      {confirmDelete === r.id ? "✓" : <FiTrash2 />}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Quick Tips */}
      <div className="quick-tips">
        <h3>💡 Quick Tips</h3>
        <ul>
          <li>Keep your resume updated with recent experiences</li>
          <li>Use keywords relevant to your target industry</li>
          <li>Proofread for spelling and grammar errors</li>
          <li>Customize your resume for different job applications</li>
        </ul>
      </div>
    </div>
  );
}