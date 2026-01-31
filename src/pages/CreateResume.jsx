import { useState, useEffect, useCallback } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { db, auth, storage } from "../components/firebase";
import { collection, doc, setDoc, getDoc } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import "./CreateResume.css";

export default function CreateResume() {
  const navigate = useNavigate();
  const location = useLocation();
  const resumeId = new URLSearchParams(location.search).get("id");

  const [resumeData, setResumeData] = useState({
    personal: { fullName: "", email: "", phone: "" },
    education: [{ degree: "", institute: "", year: "" }],
    work: [{ title: "", company: "", duration: "", description: "" }],
    skills: "",
    projects: [{ name: "", description: "", technologies: "" }],
    languages: "",
    summary: "",
    profileImage: "",
    title: "",
    description: "",
  });

  const [uploading, setUploading] = useState(false);
  const [previewImage, setPreviewImage] = useState("");
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

 
  useEffect(() => {
    const fetchResume = async () => {
      if (!resumeId) return;
      
      try {
        setLoading(true);
        const docRef = doc(db, "resumes", resumeId);
        const docSnap = await getDoc(docRef);
        
        if (docSnap.exists()) {
          const data = docSnap.data();
          // Ensure all arrays exist with at least one item
          const enhancedData = {
            ...data,
            education: data.education?.length > 0 ? data.education : [{ degree: "", institute: "", year: "" }],
            work: data.work?.length > 0 ? data.work : [{ title: "", company: "", duration: "", description: "" }],
            projects: data.projects?.length > 0 ? data.projects : [{ name: "", description: "", technologies: "" }],
          };
          setResumeData(enhancedData);
          setPreviewImage(data.profileImage || "");
        }
      } catch (err) {
        console.error("Error fetching resume:", err);
        alert("Failed to load resume for editing");
      } finally {
        setLoading(false);
      }
    };
    
    fetchResume();
  }, [resumeId]);

  // Handle input change
  const handleChange = (section, index, field, value) => {
    setErrors(prev => ({ ...prev, [section]: undefined }));
    
    if (index !== null) {
      const updatedArray = [...resumeData[section]];
      updatedArray[index][field] = value;
      setResumeData({ ...resumeData, [section]: updatedArray });
    } else if (field) {
      // For nested objects like personal
      setResumeData({
        ...resumeData,
        [section]: { ...resumeData[section], [field]: value }
      });
    } else {
      // For direct properties like skills, summary
      setResumeData({ ...resumeData, [section]: value });
    }
  };

  // Upload profile image
  const handleFileUpload = async (e) => {
    if (!e.target.files[0]) return;
    
    const file = e.target.files[0];
    // Validate file type and size
    const validTypes = ['image/jpeg', 'image/png', 'image/gif'];
    const maxSize = 5 * 1024 * 1024; // 5MB
    
    if (!validTypes.includes(file.type)) {
      alert("Please upload a valid image (JPEG, PNG, GIF)");
      return;
    }
    
    if (file.size > maxSize) {
      alert("Image size should be less than 5MB");
      return;
    }

    setUploading(true);
    try {
      const storageRef = ref(storage, `profiles/${auth.currentUser.uid}/${Date.now()}_${file.name}`);
      await uploadBytes(storageRef, file);
      const url = await getDownloadURL(storageRef);
      setResumeData({ ...resumeData, profileImage: url });
      setPreviewImage(url);
    } catch (err) {
      console.error("Error uploading image:", err);
      alert("Failed to upload image");
    } finally {
      setUploading(false);
    }
  };

  // Add item to array sections
  const addItem = (section) => {
    let newItem = {};
    if (section === "education") newItem = { degree: "", institute: "", year: "" };
    if (section === "work") newItem = { title: "", company: "", duration: "", description: "" };
    if (section === "projects") newItem = { name: "", description: "", technologies: "" };
    
    setResumeData({ 
      ...resumeData, 
      [section]: [...resumeData[section], newItem] 
    });
  };

  // Remove item
  const removeItem = (section, index) => {
    if (resumeData[section].length <= 1) {
      alert(`At least one ${section} item is required`);
      return;
    }
    
    const updated = [...resumeData[section]];
    updated.splice(index, 1);
    setResumeData({ ...resumeData, [section]: updated });
  };

  // Validate form
  const validateForm = () => {
    const newErrors = {};
    
    if (!resumeData.personal.fullName.trim()) {
      newErrors.personal = "Full name is required";
    }
    
    if (resumeData.personal.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(resumeData.personal.email)) {
      newErrors.email = "Invalid email format";
    }
    
    if (!resumeData.summary.trim()) {
      newErrors.summary = "Profile summary is required";
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Submit resume
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!auth.currentUser) {
      alert("You must be logged in!");
      return;
    }

    if (!validateForm()) {
      alert("Please fix the errors before submitting");
      return;
    }

    try {
      setLoading(true);
      const docRef = resumeId
        ? doc(db, "resumes", resumeId)
        : doc(collection(db, "resumes"));

      await setDoc(
        docRef,
        {
          ...resumeData,
          userId: auth.currentUser.uid,
          updatedAt: new Date(),
          createdAt: resumeId ? resumeData.createdAt : new Date(),
        },
        { merge: true }
      );

      navigate("/dashboard", { replace: true });
    } catch (err) {
      console.error("Error saving resume:", err);
      alert("Resume save failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Preview in new tab
  const handlePreview = () => {
    localStorage.setItem('resumeDraft', JSON.stringify(resumeData));
    window.open('/preview-draft', '_blank');
  };

  if (loading && resumeId) return <div className="loading">Loading resume data...</div>;

  return (
    <div className="create-resume-container">
      <h1 className="page-title">{resumeId ? "Edit Resume" : "Create New Resume"}</h1>
      
      <div className="form-actions-top">
        <button 
          type="button" 
          onClick={handlePreview}
          className="btn-preview"
          disabled={!resumeData.personal.fullName}
        >
          📄 Preview
        </button>
      </div>

      <form onSubmit={handleSubmit} className="resume-form">
        {/* Resume Title */}
        <section className="section">
          <h2 className="section-title">Resume Title</h2>
          <input
            type="text"
            placeholder="e.g., Senior Software Engineer Resume"
            value={resumeData.title}
            onChange={(e) => handleChange("title", null, null, e.target.value)}
            className="full-width-input"
          />
          <p className="hint">Give your resume a title for easy identification</p>
        </section>

        {/* Personal Info */}
        <section className="section">
          <h2 className="section-title">Personal Information</h2>
          
          <div className="profile-upload-section">
            <div className="profile-preview">
              {previewImage ? (
                <img src={previewImage} alt="Profile" className="profile-image" />
              ) : (
                <div className="placeholder">
                  <span>👤</span>
                  {/* <p>No Image</p> */}
                </div>
              )}
            </div>
            
            <div className="upload-controls">
              <label className="file-upload-btn">
                {uploading ? "Uploading..." : "📁 Upload Profile Photo"}
                <input 
                  type="file" 
                  onChange={handleFileUpload}
                  accept="image/*"
                  hidden
                />
              </label>
              {previewImage && (
                <button 
                  type="button" 
                  onClick={() => {
                    setPreviewImage("");
                    setResumeData({...resumeData, profileImage: ""});
                  }}
                  className="btn-remove"
                >
                  Remove
                </button>
              )}
            </div>
          </div>

          {errors.personal && <p className="error-message">{errors.personal}</p>}
          
          <div className="form-grid">
            <div className="form-group">
              <label>Full Name *</label>
              <input
                type="text"
                placeholder="John Doe"
                value={resumeData.personal.fullName}
                onChange={(e) => handleChange("personal", null, "fullName", e.target.value)}
                className={errors.personal ? "error" : ""}
                required
              />
            </div>
            
            <div className="form-group">
              <label>Email</label>
              <input
                type="email"
                placeholder="john@example.com"
                value={resumeData.personal.email}
                onChange={(e) => handleChange("personal", null, "email", e.target.value)}
                className={errors.email ? "error" : ""}
              />
              {errors.email && <p className="error-message">{errors.email}</p>}
            </div>
            
            <div className="form-group">
              <label>Phone</label>
              <input
                type="tel"
                placeholder="+1 (555) 123-4567"
                value={resumeData.personal.phone}
                onChange={(e) => handleChange("personal", null, "phone", e.target.value)}
              />
            </div>
          </div>
        </section>

        {/* Profile Summary */}
        <section className="section">
          <h2 className="section-title">Profile Summary *</h2>
          <textarea
            placeholder="Write a compelling summary of your professional background, skills, and career objectives..."
            value={resumeData.summary}
            onChange={(e) => handleChange("summary", null, null, e.target.value)}
            rows={5}
            className={errors.summary ? "error" : ""}
            required
          />
          {errors.summary && <p className="error-message">{errors.summary}</p>}
          <p className="hint">Minimum 50 characters recommended</p>
        </section>

        {/* Education */}
        <section className="section">
          <h2 className="section-title">Education</h2>
          {resumeData.education.map((edu, i) => (
            <div key={i} className="array-item">
              <div className="item-header">
                <h3>Education #{i + 1}</h3>
                {resumeData.education.length > 1 && (
                  <button 
                    type="button" 
                    onClick={() => removeItem("education", i)}
                    className="btn-remove-item"
                  >
                    ✕ Remove
                  </button>
                )}
              </div>
              <div className="form-grid">
                <div className="form-group">
                  <label>Degree</label>
                  <input
                    type="text"
                    placeholder="Bachelor of Science in Computer Science"
                    value={edu.degree}
                    onChange={(e) => handleChange("education", i, "degree", e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label>Institute</label>
                  <input
                    type="text"
                    placeholder="University of Technology"
                    value={edu.institute}
                    onChange={(e) => handleChange("education", i, "institute", e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label>Year</label>
                  <input
                    type="text"
                    placeholder="2015-2019"
                    value={edu.year}
                    onChange={(e) => handleChange("education", i, "year", e.target.value)}
                  />
                </div>
              </div>
            </div>
          ))}
          <button 
            type="button" 
            onClick={() => addItem("education")}
            className="btn-add"
          >
            + Add Education
          </button>
        </section>

        {/* Work Experience */}
        <section className="section">
          <h2 className="section-title">Work Experience</h2>
          {resumeData.work.map((work, i) => (
            <div key={i} className="array-item">
              <div className="item-header">
                <h3>Experience #{i + 1}</h3>
                {resumeData.work.length > 1 && (
                  <button 
                    type="button" 
                    onClick={() => removeItem("work", i)}
                    className="btn-remove-item"
                  >
                    ✕ Remove
                  </button>
                )}
              </div>
              <div className="form-grid">
                <div className="form-group">
                  <label>Job Title</label>
                  <input
                    type="text"
                    placeholder="Senior Developer"
                    value={work.title}
                    onChange={(e) => handleChange("work", i, "title", e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label>Company</label>
                  <input
                    type="text"
                    placeholder="Tech Solutions Inc."
                    value={work.company}
                    onChange={(e) => handleChange("work", i, "company", e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label>Duration</label>
                  <input
                    type="text"
                    placeholder="Jan 2020 - Present"
                    value={work.duration}
                    onChange={(e) => handleChange("work", i, "duration", e.target.value)}
                  />
                </div>
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea
                  placeholder="Describe your responsibilities and achievements..."
                  value={work.description}
                  onChange={(e) => handleChange("work", i, "description", e.target.value)}
                  rows={3}
                />
              </div>
            </div>
          ))}
          <button 
            type="button" 
            onClick={() => addItem("work")}
            className="btn-add"
          >
            + Add Work Experience
          </button>
        </section>

        {/* Skills */}
        <section className="section">
          <h2 className="section-title">Skills</h2>
          <div className="form-group">
            <input
              type="text"
              placeholder="e.g., JavaScript, React, Node.js, MongoDB, AWS"
              value={resumeData.skills}
              onChange={(e) => handleChange("skills", null, null, e.target.value)}
              className="full-width-input"
            />
            <p className="hint">Separate skills with commas</p>
          </div>
        </section>

        {/* Projects */}
        <section className="section">
          <h2 className="section-title">Projects</h2>
          {resumeData.projects.map((proj, i) => (
            <div key={i} className="array-item">
              <div className="item-header">
                <h3>Project #{i + 1}</h3>
                {resumeData.projects.length > 1 && (
                  <button 
                    type="button" 
                    onClick={() => removeItem("projects", i)}
                    className="btn-remove-item"
                  >
                    ✕ Remove
                  </button>
                )}
              </div>
              <div className="form-group">
                <label>Project Name</label>
                <input
                  type="text"
                  placeholder="E-commerce Website"
                  value={proj.name}
                  onChange={(e) => handleChange("projects", i, "name", e.target.value)}
                />
              </div>
              <div className="form-group">
                <label>Technologies Used</label>
                <input
                  type="text"
                  placeholder="React, Node.js, MongoDB"
                  value={proj.technologies}
                  onChange={(e) => handleChange("projects", i, "technologies", e.target.value)}
                />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea
                  placeholder="Describe the project, your role, and key achievements..."
                  value={proj.description}
                  onChange={(e) => handleChange("projects", i, "description", e.target.value)}
                  rows={3}
                />
              </div>
            </div>
          ))}
          <button 
            type="button" 
            onClick={() => addItem("projects")}
            className="btn-add"
          >
            + Add Project
          </button>
        </section>

        {/* Languages */}
        <section className="section">
          <h2 className="section-title">Languages</h2>
          <div className="form-group">
            <input
              type="text"
              placeholder="e.g., English (Fluent), Spanish (Intermediate), French (Basic)"
              value={resumeData.languages}
              onChange={(e) => handleChange("languages", null, null, e.target.value)}
              className="full-width-input"
            />
            <p className="hint">Specify proficiency levels in parentheses</p>
          </div>
        </section>

        {/* Description */}
        <section className="section">
          <h2 className="section-title">Resume Description</h2>
          <textarea
            placeholder="Add a brief description of this resume version..."
            value={resumeData.description}
            onChange={(e) => handleChange("description", null, null, e.target.value)}
            rows={3}
            className="full-width-input"
          />
        </section>

        {/* Form Actions */}
        <div className="form-actions">
          <button 
            type="button" 
            onClick={() => navigate("/Templates")}
            className="btn-cancel"
          >
            Cancel
          </button>
          <button 
            type="submit" 
            className="btn-submit"
            disabled={loading}
          >
            {loading ? "Saving..." : resumeId ? "Update Resume" : "Create Resume"}
          </button>

         
        </div>
      </form>
    </div>
  );
}