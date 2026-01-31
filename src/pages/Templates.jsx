import { useState, useEffect } from "react";
import { collection, getDocs, query, where } from "firebase/firestore";
import { db, auth } from "../components/firebase";
import { useNavigate } from "react-router-dom";
import { FiSearch, FiFilter, FiEye, FiDownload, FiCopy, FiCheck, FiStar, FiClock, FiTrendingUp, FiUsers } from "react-icons/fi";
import { TbTemplate } from "react-icons/tb";
import "./Template.css";

export default function Templates() {
  const navigate = useNavigate();
  const [resumes, setResumes] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedTemplate, setSelectedTemplate] = useState("all");
  const [sortBy, setSortBy] = useState("newest");
  const [loading, setLoading] = useState(true);
  const [copiedResumeId, setCopiedResumeId] = useState(null);

  // Professional Resume Templates
  const templates = [
    {
      id: "modern",
      name: "Modern Professional",
      category: "Professional",
      description: "Clean, contemporary design perfect for tech and corporate roles",
      color: "#4361ee",
      icon: "💼",
      features: ["Clean Layout", "Skills Section", "Project Highlights"],
      popularity: 95,
      previewImage: "https://images.unsplash.com/photo-1586281380349-632531db7ed4?w=400&h=500&fit=crop"
    },
    {
      id: "creative",
      name: "Creative Portfolio",
      category: "Creative",
      description: "Bold and artistic design for designers, artists, and creatives",
      color: "#f72585",
      icon: "🎨",
      features: ["Visual Focus", "Portfolio Grid", "Color Customization"],
      popularity: 88,
      previewImage: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=400&h=500&fit=crop"
    },
    {
      id: "minimal",
      name: "Minimalist",
      category: "Simple",
      description: "Simple and elegant design that focuses on content",
      color: "#4cc9f0",
      icon: "📄",
      features: ["Clean Typography", "Two-Column Layout", "Focus on Content"],
      popularity: 92,
      previewImage: "https://images.unsplash.com/photo-1586281380117-5a6271d6d34a?w=400&h=500&fit=crop"
    },
    {
      id: "executive",
      name: "Executive",
      category: "Professional",
      description: "Sophisticated design for senior-level positions",
      color: "#7209b7",
      icon: "👔",
      features: ["Professional Header", "Experience Focus", "Leadership Section"],
      popularity: 87,
      previewImage: "https://images.unsplash.com/photo-1611224923853-80b023f02d71?w=400&h=500&fit=crop"
    },
    {
      id: "academic",
      name: "Academic",
      category: "Education",
      description: "Structured design for academic and research positions",
      color: "#3a0ca3",
      icon: "📚",
      features: ["Publications Section", "Research Focus", "Academic Format"],
      popularity: 82,
      previewImage: "https://images.unsplash.com/photo-1532094349884-543bc11b234d?w=400&h=500&fit=crop"
    },
    {
      id: "tech",
      name: "Tech Focused",
      category: "Technology",
      description: "Designed specifically for software developers and engineers",
      color: "#4895ef",
      icon: "💻",
      features: ["Skills Matrix", "GitHub Integration", "Project Showcase"],
      popularity: 96,
      previewImage: "https://images.unsplash.com/photo-1555066931-b40607ab64e0?w=400&h=500&fit=crop"
    }
  ];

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
      setResumes(resumesData);
    } catch (err) {
      console.error("Error fetching resumes:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (term) => {
    setSearchTerm(term);
  };

  const handleUseTemplate = (templateId) => {
    navigate(`/create?template=${templateId}`);
  };

  const handleDuplicateResume = async (resumeId) => {
    try {
      const resumeToDuplicate = resumes.find(r => r.id === resumeId);
      if (!resumeToDuplicate) return;

      const newResume = {
        ...resumeToDuplicate,
        title: `${resumeToDuplicate.title} (Copy)`,
        template: resumeToDuplicate.template || "modern",
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      delete newResume.id;

      const docRef = doc(collection(db, "resumes"));
      await setDoc(docRef, newResume);
      
      setCopiedResumeId(resumeId);
      setTimeout(() => setCopiedResumeId(null), 2000);
      
      fetchResumes(); // Refresh list
    } catch (err) {
      console.error("Error duplicating resume:", err);
    }
  };

  const handleDownloadTemplate = (templateId) => {
    // This would typically generate and download the resume
    alert(`Downloading template: ${templateId}`);
  };

  const handlePreviewTemplate = (templateId) => {
    navigate(`/template-preview/${templateId}`);
  };

  const filteredResumes = resumes.filter(resume => {
    const matchesSearch = 
      resume.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      resume.skills?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      resume.personal?.fullName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      resume.description?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesTemplate = 
      selectedTemplate === "all" || 
      resume.template === selectedTemplate ||
      (!resume.template && selectedTemplate === "modern");

    return matchesSearch && matchesTemplate;
  });

  const sortedResumes = [...filteredResumes].sort((a, b) => {
    switch (sortBy) {
      case "newest":
        return new Date(b.createdDate) - new Date(a.createdDate);
      case "oldest":
        return new Date(a.createdDate) - new Date(b.createdDate);
      case "title":
        return (a.title || "").localeCompare(b.title || "");
      case "popular":
        // Sort by template popularity if available
        return 0;
      default:
        return 0;
    }
  });

  const getTemplateStats = () => {
    const stats = {
      modern: resumes.filter(r => r.template === "modern" || !r.template).length,
      creative: resumes.filter(r => r.template === "creative").length,
      minimal: resumes.filter(r => r.template === "minimal").length,
      executive: resumes.filter(r => r.template === "executive").length,
      academic: resumes.filter(r => r.template === "academic").length,
      tech: resumes.filter(r => r.template === "tech").length,
      total: resumes.length
    };
    return stats;
  };

  const templateStats = getTemplateStats();

  if (loading) {
    return (
      <div className="templates-loading">
        <div className="spinner"></div>
        <p>Loading templates and resumes...</p>
      </div>
    );
  }

  return (
    <div className="templates-container">
      {/* Header */}
      <div className="templates-header">
        <div className="header-content">
          <h1 className="page-title">
            <TbTemplate className="title-icon" />
            Resume Templates
          </h1>
          <p className="page-subtitle">
            Choose from professional templates or manage your existing resumes
          </p>
        </div>
        
        <div className="header-stats">
          <div className="stat-item">
            <FiUsers className="stat-icon" />
            <div className="stat-content">
              <span className="stat-number">{resumes.length}</span>
              <span className="stat-label">Total Resumes</span>
            </div>
          </div>
          <div className="stat-item">
            <FiTrendingUp className="stat-icon" />
            <div className="stat-content">
              <span className="stat-number">{templates.length}</span>
              <span className="stat-label">Templates</span>
            </div>
          </div>
        </div>
      </div>

      {/* Search and Filter Section */}
      <div className="search-filter-section">
        <div className="search-box">
          <FiSearch className="search-icon" />
          <input
            type="text"
            placeholder="Search resumes by title, skills, or name..."
            value={searchTerm}
            onChange={(e) => handleSearch(e.target.value)}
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

        <div className="filter-controls">
          <div className="filter-group">
            <FiFilter className="filter-icon" />
            <select 
              value={selectedTemplate}
              onChange={(e) => setSelectedTemplate(e.target.value)}
              className="filter-select"
            >
              <option value="all">All Templates</option>
              {templates.map(template => (
                <option key={template.id} value={template.id}>
                  {template.name}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label className="filter-label">Sort by:</label>
            <select 
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="filter-select"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="title">Title (A-Z)</option>
              <option value="popular">Most Popular</option>
            </select>
          </div>
        </div>
      </div>

      {/* Template Stats */}
      <div className="template-stats">
        <h3 className="stats-title">Template Usage</h3>
        <div className="stats-grid">
          {templates.map(template => (
            <div key={template.id} className="stat-card">
              <div 
                className="stat-color" 
                style={{ backgroundColor: template.color }}
              ></div>
              <div className="stat-info">
                <span className="stat-template">{template.name}</span>
                <span className="stat-count">{templateStats[template.id]} resumes</span>
              </div>
              <div className="stat-popularity">
                <FiStar className="popularity-icon" />
                <span>{template.popularity}%</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Professional Templates Section */}
      <section className="templates-section">
        <div className="section-header">
          <h2 className="section-title">Professional Templates</h2>
          <p className="section-subtitle">
            Choose a template that matches your industry and personality
          </p>
        </div>

        <div className="templates-grid">
          {templates.map(template => (
            <div key={template.id} className="template-card">
              <div className="template-preview">
                <img 
                  src={template.previewImage} 
                  alt={template.name}
                  className="template-image"
                  onError={(e) => {
                    e.target.style.display = 'none';
                    e.target.parentElement.innerHTML = `
                      <div class="template-placeholder" style="background: ${template.color}20">
                        <span style="font-size: 3rem;">${template.icon}</span>
                        <h3>${template.name}</h3>
                      </div>
                    `;
                  }}
                />
                <div className="template-overlay">
                  <button 
                    className="preview-button"
                    onClick={() => handlePreviewTemplate(template.id)}
                  >
                    <FiEye /> Preview
                  </button>
                  <button 
                    className="use-button"
                    onClick={() => handleUseTemplate(template.id)}
                  >
                    Use Template
                  </button>
                </div>
              </div>
              
              <div className="template-content">
                <div className="template-header">
                  <span 
                    className="template-category"
                    style={{ backgroundColor: template.color }}
                  >
                    {template.category}
                  </span>
                  <div className="template-rating">
                    <FiStar className="star-icon" />
                    <span>{template.popularity}%</span>
                  </div>
                </div>
                
                <h3 className="template-name">{template.name}</h3>
                <p className="template-description">{template.description}</p>
                
                <div className="template-features">
                  {template.features.map((feature, index) => (
                    <span key={index} className="feature-tag">
                      {feature}
                    </span>
                  ))}
                </div>
                
                <div className="template-actions">
                  <button 
                    className="action-btn secondary"
                    onClick={() => handlePreviewTemplate(template.id)}
                  >
                    <FiEye /> Preview
                  </button>
                  <button 
                    className="action-btn primary"
                    onClick={() => handleUseTemplate(template.id)}
                  >
                    Use Template
                  </button>
                  <button 
                    className="action-btn download"
                    onClick={() => handleDownloadTemplate(template.id)}
                  >
                    <FiDownload /> PDF
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Your Resumes Section */}
      <section className="resumes-section">
        <div className="section-header">
          <h2 className="section-title">Your Resumes</h2>
          <p className="section-subtitle">
            {filteredResumes.length} resume{filteredResumes.length !== 1 ? 's' : ''} found
          </p>
        </div>

        {sortedResumes.length === 0 ? (
          <div className="no-resumes">
            <div className="empty-state">
              <div className="empty-icon">📄</div>
              <h3>No resumes found</h3>
              <p>
                {searchTerm || selectedTemplate !== "all" 
                  ? "Try adjusting your search or filter criteria"
                  : "Get started by choosing a template above"}
              </p>
              {searchTerm && (
                <button 
                  onClick={() => {
                    setSearchTerm("");
                    setSelectedTemplate("all");
                  }}
                  className="clear-filters-btn"
                >
                  Clear Filters
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="resumes-grid">
            {sortedResumes.map(resume => {
              const template = templates.find(t => t.id === resume.template) || templates[0];
              
              return (
                <div key={resume.id} className="resume-item">
                  <div className="resume-header">
                    <div 
                      className="resume-template-badge"
                      style={{ backgroundColor: template.color }}
                    >
                      {template.icon}
                    </div>
                    <div className="resume-info">
                      <h3 className="resume-title">{resume.title || "Untitled Resume"}</h3>
                      <p className="resume-personal">{resume.personal?.fullName || "No Name"}</p>
                    </div>
                    <div className="resume-meta">
                      <span className="resume-date">
                        <FiClock />
                        {new Date(resume.createdDate).toLocaleDateString()}
                      </span>
                      <span className="resume-template">
                        {template.name}
                      </span>
                    </div>
                  </div>
                  
                  <div className="resume-content">
                    <p className="resume-description">
                      {resume.description || "No description provided."}
                    </p>
                    
                    <div className="resume-skills">
                      {resume.skills?.split(',').slice(0, 4).map((skill, index) => (
                        <span key={index} className="skill-tag">
                          {skill.trim()}
                        </span>
                      ))}
                      {resume.skills?.split(',').length > 4 && (
                        <span className="more-skills">
                          +{resume.skills.split(',').length - 4} more
                        </span>
                      )}
                    </div>
                  </div>
                  
                  <div className="resume-actions">
                    <button 
                      className="resume-action-btn view"
                      onClick={() => navigate(`/preview/${resume.id}`)}
                    >
                      <FiEye /> Preview
                    </button>
                    <button 
                      className="resume-action-btn edit"
                      onClick={() => navigate(`/create?id=${resume.id}`)}
                    >
                      Edit
                    </button>
                    <button 
                      className="resume-action-btn duplicate"
                      onClick={() => handleDuplicateResume(resume.id)}
                      disabled={copiedResumeId === resume.id}
                    >
                      {copiedResumeId === resume.id ? (
                        <>
                          <FiCheck /> Copied
                        </>
                      ) : (
                        <>
                          <FiCopy /> Duplicate
                        </>
                      )}
                    </button>
                    <button 
                      className="resume-action-btn template"
                      onClick={() => navigate(`/create?template=${resume.template || "modern"}`)}
                    >
                      Use Template
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Template Comparison */}
      <section className="comparison-section">
        <div className="section-header">
          <h2 className="section-title">Template Comparison</h2>
          <p className="section-subtitle">
            Find the perfect template for your needs
          </p>
        </div>
        
        <div className="comparison-table">
          <div className="table-header">
            <div className="header-cell feature">Features</div>
            {templates.slice(0, 4).map(template => (
              <div key={template.id} className="header-cell template">
                <span 
                  className="template-dot"
                  style={{ backgroundColor: template.color }}
                ></span>
                {template.name}
              </div>
            ))}
          </div>
          
          <div className="table-body">
            <div className="table-row">
              <div className="row-cell feature">Best For</div>
              {templates.slice(0, 4).map(template => (
                <div key={template.id} className="row-cell">{template.category}</div>
              ))}
            </div>
            <div className="table-row">
              <div className="row-cell feature">Skills Section</div>
              {templates.slice(0, 4).map(template => (
                <div key={template.id} className="row-cell">
                  <span className="feature-check">✓</span>
                </div>
              ))}
            </div>
            <div className="table-row">
              <div className="row-cell feature">Projects Showcase</div>
              {templates.slice(0, 4).map(template => (
                <div key={template.id} className="row-cell">
                  {template.features.includes("Project Showcase") || 
                   template.features.includes("Project Highlights") ? (
                    <span className="feature-check">✓</span>
                  ) : "—"}
                </div>
              ))}
            </div>
            <div className="table-row">
              <div className="row-cell feature">Color Customization</div>
              {templates.slice(0, 4).map(template => (
                <div key={template.id} className="row-cell">
                  {template.features.includes("Color Customization") ? (
                    <span className="feature-check">✓</span>
                  ) : "—"}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Tips Section */}
      <div className="tips-section">
        <h3 className="tips-title">💡 Tips for Choosing a Template</h3>
        <div className="tips-grid">
          <div className="tip-card">
            <div className="tip-icon">🎯</div>
            <h4>Industry Match</h4>
            <p>Choose templates that align with your industry standards</p>
          </div>
          <div className="tip-card">
            <div className="tip-icon">🎨</div>
            <h4>Visual Appeal</h4>
            <p>Select designs that highlight your strengths visually</p>
          </div>
          <div className="tip-card">
            <div className="tip-icon">📊</div>
            <h4>Content Focus</h4>
            <p>Ensure the template emphasizes your key achievements</p>
          </div>
          <div className="tip-card">
            <div className="tip-icon">🔄</div>
            <h4>Easy Updates</h4>
            <p>Pick templates that are easy to modify and update</p>
          </div>
        </div>
      </div>
    </div>
  );
}