import { useParams } from "react-router-dom";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../components/firebase";
import { useEffect, useState, useRef } from "react";
import { jsPDF } from "jspdf";
import html2canvas from "html2canvas";
import { FiDownload, FiPrinter, FiFileText } from "react-icons/fi";
import "./PreviewResume.css";

export default function Preview() {
  const { id } = useParams();
  const [resume, setResume] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [downloadLoading, setDownloadLoading] = useState(false);
  const resumeRef = useRef(null);

  useEffect(() => {
    const fetchResume = async () => {
      try {
        setLoading(true);
        const docRef = doc(db, "resumes", id);
        const snap = await getDoc(docRef);
        
        if (snap.exists()) {
          setResume(snap.data());
        } else {
          setError("Resume not found");
        }
      } catch (err) {
        console.error("Error fetching resume:", err);
        setError("Failed to load resume");
      } finally {
        setLoading(false);
      }
    };
    
    if (id) {
      fetchResume();
    } else {
      setError("No resume ID provided");
      setLoading(false);
    }
  }, [id]);

  // Generate PDF from the resume preview
  const generatePDF = async () => {
    if (!resumeRef.current) return;
    
    setDownloadLoading(true);
    try {
      // Create a temporary div for PDF generation
      const pdfDiv = document.createElement('div');
      pdfDiv.style.cssText = `
        position: absolute;
        left: -9999px;
        top: -9999px;
        width: 210mm;
        min-height: 297mm;
        padding: 20mm;
        font-family: 'Arial', sans-serif;
        background: white;
        color: black;
      `;

      // Build the resume HTML for PDF based on template
      const template = resume.template || 'modern';
      
      if (template === 'modern') {
        pdfDiv.innerHTML = generateModernPDF();
      } else if (template === 'creative') {
        pdfDiv.innerHTML = generateCreativePDF();
      } else if (template === 'minimal') {
        pdfDiv.innerHTML = generateMinimalPDF();
      } else if (template === 'executive') {
        pdfDiv.innerHTML = generateExecutivePDF();
      } else {
        pdfDiv.innerHTML = generateModernPDF(); // Default
      }

      document.body.appendChild(pdfDiv);

      // Generate PDF
      const canvas = await html2canvas(pdfDiv, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff'
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      
      // Clean up
      document.body.removeChild(pdfDiv);
      
      // Save PDF
      const fileName = `${resume.personal?.fullName?.replace(/\s+/g, '_') || 'Resume'}_${new Date().getTime()}.pdf`;
      pdf.save(fileName);
      
      alert('PDF resume downloaded successfully!');
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Failed to generate PDF. Please try again.');
    } finally {
      setDownloadLoading(false);
    }
  };

  // Modern Template PDF Generator
  const generateModernPDF = () => {
    return `
      <div style="font-family: 'Arial', sans-serif; line-height: 1.6;">
        <!-- Header -->
        <div style="border-bottom: 2px solid #4361ee; padding-bottom: 20px; margin-bottom: 30px;">
          ${
            resume.profileImage ? 
            `<div style="display: flex; align-items: center; gap: 20px;">
              <img src="${resume.profileImage}" alt="Profile" style="width: 80px; height: 80px; border-radius: 50%; object-fit: cover; border: 2px solid #4361ee;" />
              <div>
                <h1 style="margin: 0; color: #333; font-size: 28px;">${resume.personal?.fullName || "Your Name"}</h1>
                <p style="margin: 5px 0; color: #666;">${resume.personal?.email || ""} ${resume.personal?.phone ? ' | ' + resume.personal.phone : ''}</p>
                <p style="margin: 5px 0; color: #666;">${resume.personal?.address || ""}</p>
              </div>
            </div>` :
            `<h1 style="margin: 0; color: #333; font-size: 28px;">${resume.personal?.fullName || "Your Name"}</h1>
            <p style="margin: 5px 0; color: #666;">${resume.personal?.email || ""} ${resume.personal?.phone ? ' | ' + resume.personal.phone : ''}</p>
            <p style="margin: 5px 0; color: #666;">${resume.personal?.address || ""}</p>`
          }
        </div>

        <!-- Summary -->
        ${resume.summary ? `
          <div style="margin-bottom: 20px;">
            <h2 style="color: #4361ee; border-bottom: 1px solid #e2e8f0; padding-bottom: 5px; font-size: 18px; text-transform: uppercase; letter-spacing: 1px;">PROFESSIONAL SUMMARY</h2>
            <p style="color: #555;">${resume.summary}</p>
          </div>
        ` : ''}

        <!-- Work Experience -->
        ${resume.work?.length > 0 ? `
          <div style="margin-bottom: 20px;">
            <h2 style="color: #4361ee; border-bottom: 1px solid #e2e8f0; padding-bottom: 5px; font-size: 18px; text-transform: uppercase; letter-spacing: 1px;">WORK EXPERIENCE</h2>
            ${resume.work.map((job, index) => `
              <div style="margin-bottom: 15px;">
                <div style="display: flex; justify-content: space-between; align-items: flex-start;">
                  <div>
                    <h3 style="margin: 0; color: #333; font-size: 16px;">${job.title || ""}</h3>
                    <p style="margin: 5px 0; color: #4361ee; font-weight: bold;">${job.company || ""}</p>
                  </div>
                  <span style="color: #666; font-size: 14px;">${job.duration || ""}</span>
                </div>
                ${job.description ? `<p style="margin: 10px 0 0 0; color: #555; line-height: 1.5;">${job.description}</p>` : ''}
              </div>
            `).join('')}
          </div>
        ` : ''}

        <!-- Education -->
        ${resume.education?.length > 0 ? `
          <div style="margin-bottom: 20px;">
            <h2 style="color: #4361ee; border-bottom: 1px solid #e2e8f0; padding-bottom: 5px; font-size: 18px; text-transform: uppercase; letter-spacing: 1px;">EDUCATION</h2>
            ${resume.education.map((edu, index) => `
              <div style="margin-bottom: 15px;">
                <div style="display: flex; justify-content: space-between; align-items: flex-start;">
                  <div>
                    <h3 style="margin: 0; color: #333; font-size: 16px;">${edu.degree || ""}</h3>
                    <p style="margin: 5px 0; color: #4361ee; font-weight: bold;">${edu.institute || ""}</p>
                  </div>
                  <span style="color: #666; font-size: 14px;">${edu.year || ""}</span>
                </div>
                ${edu.gpa ? `<p style="margin: 5px 0 0 0; color: #555;">GPA: ${edu.gpa}</p>` : ''}
              </div>
            `).join('')}
          </div>
        ` : ''}

        <!-- Skills -->
        ${resume.skills ? `
          <div style="margin-bottom: 20px;">
            <h2 style="color: #4361ee; border-bottom: 1px solid #e2e8f0; padding-bottom: 5px; font-size: 18px; text-transform: uppercase; letter-spacing: 1px;">SKILLS</h2>
            <div style="display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px;">
              ${resume.skills.split(',').map(skill => `
                <span style="background: #e2e8f0; color: #333; padding: 5px 12px; border-radius: 15px; font-size: 13px;">${skill.trim()}</span>
              `).join('')}
            </div>
          </div>
        ` : ''}

        <!-- Projects -->
        ${resume.projects?.length > 0 ? `
          <div style="margin-bottom: 20px;">
            <h2 style="color: #4361ee; border-bottom: 1px solid #e2e8f0; padding-bottom: 5px; font-size: 18px; text-transform: uppercase; letter-spacing: 1px;">PROJECTS</h2>
            ${resume.projects.map((project, index) => `
              <div style="margin-bottom: 15px;">
                <h3 style="margin: 0 0 5px 0; color: #333; font-size: 16px;">${project.name || ""}</h3>
                ${project.technologies ? `<p style="margin: 0 0 10px 0; color: #4361ee; font-size: 14px;">${project.technologies}</p>` : ''}
                ${project.description ? `<p style="margin: 0; color: #555; line-height: 1.5;">${project.description}</p>` : ''}
              </div>
            `).join('')}
          </div>
        ` : ''}

        <!-- Languages -->
        ${resume.languages ? `
          <div style="margin-bottom: 20px;">
            <h2 style="color: #4361ee; border-bottom: 1px solid #e2e8f0; padding-bottom: 5px; font-size: 18px; text-transform: uppercase; letter-spacing: 1px;">LANGUAGES</h2>
            <p style="color: #555;">${resume.languages}</p>
          </div>
        ` : ''}

        <!-- Footer -->
        <div style="margin-top: 40px; padding-top: 20px; border-top: 1px solid #e2e8f0; color: #666; font-size: 12px; text-align: center;">
          Generated with ResumeCraft • ${new Date().toLocaleDateString()} • ${resume.template ? resume.template.charAt(0).toUpperCase() + resume.template.slice(1) + ' Template' : ''}
        </div>
      </div>
    `;
  };

  // Creative Template PDF Generator
  const generateCreativePDF = () => {
    return `
      <div style="font-family: 'Arial', sans-serif; line-height: 1.6; color: #333;">
        <!-- Header -->
        <div style="background: linear-gradient(135deg, #f72585 0%, #7209b7 100%); color: white; padding: 30px; border-radius: 10px; margin-bottom: 30px;">
          ${
            resume.profileImage ? 
            `<div style="display: flex; align-items: center; gap: 20px;">
              <img src="${resume.profileImage}" alt="Profile" style="width: 100px; height: 100px; border-radius: 50%; object-fit: cover; border: 4px solid white;" />
              <div>
                <h1 style="margin: 0; font-size: 32px;">${resume.personal?.fullName || "Your Name"}</h1>
                <p style="margin: 10px 0; opacity: 0.9;">${resume.personal?.email || ""} ${resume.personal?.phone ? ' | ' + resume.personal.phone : ''}</p>
                <p style="margin: 0; opacity: 0.9;">${resume.personal?.address || ""}</p>
              </div>
            </div>` :
            `<h1 style="margin: 0; font-size: 32px;">${resume.personal?.fullName || "Your Name"}</h1>
            <p style="margin: 10px 0; opacity: 0.9;">${resume.personal?.email || ""} ${resume.personal?.phone ? ' | ' + resume.personal.phone : ''}</p>
            <p style="margin: 0; opacity: 0.9;">${resume.personal?.address || ""}</p>`
          }
        </div>

        <!-- Summary -->
        ${resume.summary ? `
          <div style="margin-bottom: 25px;">
            <h2 style="color: #f72585; border-left: 4px solid #f72585; padding-left: 15px; margin-bottom: 15px;">About Me</h2>
            <p style="background: #f8f9fa; padding: 20px; border-radius: 8px; color: #555;">${resume.summary}</p>
          </div>
        ` : ''}

        <!-- Two Column Layout -->
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 30px; margin-bottom: 30px;">
          <!-- Left Column -->
          <div>
            <!-- Work Experience -->
            ${resume.work?.length > 0 ? `
              <div style="margin-bottom: 25px;">
                <h2 style="color: #f72585; border-left: 4px solid #f72585; padding-left: 15px; margin-bottom: 15px;">Experience</h2>
                ${resume.work.map((job, index) => `
                  <div style="margin-bottom: 20px; padding-left: 15px;">
                    <h3 style="margin: 0; color: #333; font-size: 16px;">${job.title || ""}</h3>
                    <p style="margin: 5px 0; color: #f72585; font-weight: bold;">${job.company || ""}</p>
                    <p style="margin: 5px 0 10px 0; color: #666; font-size: 14px;">${job.duration || ""}</p>
                    ${job.description ? `<p style="margin: 0; color: #555;">${job.description}</p>` : ''}
                  </div>
                `).join('')}
              </div>
            ` : ''}

            <!-- Education -->
            ${resume.education?.length > 0 ? `
              <div style="margin-bottom: 25px;">
                <h2 style="color: #f72585; border-left: 4px solid #f72585; padding-left: 15px; margin-bottom: 15px;">Education</h2>
                ${resume.education.map((edu, index) => `
                  <div style="margin-bottom: 15px; padding-left: 15px;">
                    <h3 style="margin: 0; color: #333; font-size: 16px;">${edu.degree || ""}</h3>
                    <p style="margin: 5px 0; color: #f72585;">${edu.institute || ""}</p>
                    <p style="margin: 0; color: #666;">${edu.year || ""} ${edu.gpa ? '• GPA: ' + edu.gpa : ''}</p>
                  </div>
                `).join('')}
              </div>
            ` : ''}
          </div>

          <!-- Right Column -->
          <div>
            <!-- Skills -->
            ${resume.skills ? `
              <div style="margin-bottom: 25px;">
                <h2 style="color: #f72585; border-left: 4px solid #f72585; padding-left: 15px; margin-bottom: 15px;">Skills</h2>
                <div style="display: flex; flex-wrap: wrap; gap: 8px; padding-left: 15px;">
                  ${resume.skills.split(',').map(skill => `
                    <span style="background: #f72585; color: white; padding: 6px 15px; border-radius: 20px; font-size: 13px;">${skill.trim()}</span>
                  `).join('')}
                </div>
              </div>
            ` : ''}

            <!-- Projects -->
            ${resume.projects?.length > 0 ? `
              <div style="margin-bottom: 25px;">
                <h2 style="color: #f72585; border-left: 4px solid #f72585; padding-left: 15px; margin-bottom: 15px;">Projects</h2>
                ${resume.projects.map((project, index) => `
                  <div style="margin-bottom: 15px; padding-left: 15px;">
                    <h3 style="margin: 0; color: #333; font-size: 16px;">${project.name || ""}</h3>
                    ${project.technologies ? `<p style="margin: 5px 0; color: #f72585; font-size: 14px;">${project.technologies}</p>` : ''}
                    ${project.description ? `<p style="margin: 0; color: #555;">${project.description}</p>` : ''}
                  </div>
                `).join('')}
              </div>
            ` : ''}

            <!-- Languages -->
            ${resume.languages ? `
              <div style="margin-bottom: 25px;">
                <h2 style="color: #f72585; border-left: 4px solid #f72585; padding-left: 15px; margin-bottom: 15px;">Languages</h2>
                <p style="padding-left: 15px; color: #555;">${resume.languages}</p>
              </div>
            ` : ''}
          </div>
        </div>

        <!-- Footer -->
        <div style="margin-top: 40px; padding-top: 20px; border-top: 2px dashed #e2e8f0; color: #666; font-size: 12px; text-align: center;">
          Portfolio Resume • Generated ${new Date().toLocaleDateString()}
        </div>
      </div>
    `;
  };

  // Minimal Template PDF Generator
  const generateMinimalPDF = () => {
    return `
      <div style="font-family: 'Arial', sans-serif; line-height: 1.6; color: #333;">
        <!-- Header -->
        <div style="text-align: center; margin-bottom: 40px;">
          ${
            resume.profileImage ? 
            `<img src="${resume.profileImage}" alt="Profile" style="width: 120px; height: 120px; border-radius: 50%; object-fit: cover; margin-bottom: 20px;" />` : ''
          }
          <h1 style="margin: 0; color: #333; font-size: 32px; font-weight: 300;">${resume.personal?.fullName || "Your Name"}</h1>
          <p style="margin: 10px 0; color: #666;">${resume.personal?.email || ""} ${resume.personal?.phone ? ' | ' + resume.personal.phone : ''}</p>
          <p style="margin: 0; color: #666;">${resume.personal?.address || ""}</p>
        </div>

        <!-- Summary -->
        ${resume.summary ? `
          <div style="margin-bottom: 30px; text-align: center;">
            <p style="color: #555; max-width: 600px; margin: 0 auto; font-size: 16px; line-height: 1.8;">${resume.summary}</p>
          </div>
        ` : ''}

        <!-- Two Column Layout -->
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 40px;">
          <!-- Left Column -->
          <div>
            <!-- Work Experience -->
            ${resume.work?.length > 0 ? `
              <div style="margin-bottom: 30px;">
                <h2 style="color: #333; font-weight: 300; font-size: 20px; margin-bottom: 20px; border-bottom: 1px solid #e2e8f0; padding-bottom: 10px;">Work Experience</h2>
                ${resume.work.map((job, index) => `
                  <div style="margin-bottom: 25px;">
                    <div style="display: flex; justify-content: space-between; margin-bottom: 5px;">
                      <h3 style="margin: 0; color: #333; font-size: 16px; font-weight: 400;">${job.title || ""}</h3>
                      <span style="color: #666; font-size: 14px;">${job.duration || ""}</span>
                    </div>
                    <p style="margin: 0 0 10px 0; color: #666;">${job.company || ""}</p>
                    ${job.description ? `<p style="margin: 0; color: #555; font-size: 14px;">${job.description}</p>` : ''}
                  </div>
                `).join('')}
              </div>
            ` : ''}

            <!-- Education -->
            ${resume.education?.length > 0 ? `
              <div style="margin-bottom: 30px;">
                <h2 style="color: #333; font-weight: 300; font-size: 20px; margin-bottom: 20px; border-bottom: 1px solid #e2e8f0; padding-bottom: 10px;">Education</h2>
                ${resume.education.map((edu, index) => `
                  <div style="margin-bottom: 20px;">
                    <div style="display: flex; justify-content: space-between; margin-bottom: 5px;">
                      <h3 style="margin: 0; color: #333; font-size: 16px; font-weight: 400;">${edu.degree || ""}</h3>
                      <span style="color: #666; font-size: 14px;">${edu.year || ""}</span>
                    </div>
                    <p style="margin: 0; color: #666;">${edu.institute || ""} ${edu.gpa ? '• ' + edu.gpa : ''}</p>
                  </div>
                `).join('')}
              </div>
            ` : ''}
          </div>

          <!-- Right Column -->
          <div>
            <!-- Skills -->
            ${resume.skills ? `
              <div style="margin-bottom: 30px;">
                <h2 style="color: #333; font-weight: 300; font-size: 20px; margin-bottom: 20px; border-bottom: 1px solid #e2e8f0; padding-bottom: 10px;">Skills</h2>
                <div style="color: #555; line-height: 1.8;">
                  ${resume.skills.split(',').map(skill => `
                    <div>• ${skill.trim()}</div>
                  `).join('')}
                </div>
              </div>
            ` : ''}

            <!-- Projects -->
            ${resume.projects?.length > 0 ? `
              <div style="margin-bottom: 30px;">
                <h2 style="color: #333; font-weight: 300; font-size: 20px; margin-bottom: 20px; border-bottom: 1px solid #e2e8f0; padding-bottom: 10px;">Projects</h2>
                ${resume.projects.map((project, index) => `
                  <div style="margin-bottom: 20px;">
                    <h3 style="margin: 0 0 5px 0; color: #333; font-size: 16px; font-weight: 400;">${project.name || ""}</h3>
                    ${project.technologies ? `<p style="margin: 0 0 10px 0; color: #666; font-size: 14px;">${project.technologies}</p>` : ''}
                    ${project.description ? `<p style="margin: 0; color: #555; font-size: 14px;">${project.description}</p>` : ''}
                  </div>
                `).join('')}
              </div>
            ` : ''}

            <!-- Languages -->
            ${resume.languages ? `
              <div style="margin-bottom: 30px;">
                <h2 style="color: #333; font-weight: 300; font-size: 20px; margin-bottom: 20px; border-bottom: 1px solid #e2e8f0; padding-bottom: 10px;">Languages</h2>
                <p style="color: #555;">${resume.languages}</p>
              </div>
            ` : ''}
          </div>
        </div>

        <!-- Footer -->
        <div style="margin-top: 50px; padding-top: 20px; border-top: 1px solid #e2e8f0; color: #999; font-size: 12px; text-align: center;">
          Minimal Resume • ${new Date().toLocaleDateString()}
        </div>
      </div>
    `;
  };

  // Executive Template PDF Generator
  const generateExecutivePDF = () => {
    return `
      <div style="font-family: 'Georgia', serif; line-height: 1.6; color: #333;">
        <!-- Header -->
        <div style="border-bottom: 2px solid #2c3e50; padding-bottom: 20px; margin-bottom: 30px;">
          <h1 style="margin: 0; color: #2c3e50; font-size: 32px; font-weight: normal;">${resume.personal?.fullName || "Your Name"}</h1>
          <div style="display: flex; justify-content: space-between; margin-top: 15px;">
            <div>
              ${resume.personal?.email ? `<p style="margin: 5px 0; color: #666;">${resume.personal.email}</p>` : ''}
              ${resume.personal?.phone ? `<p style="margin: 5px 0; color: #666;">${resume.personal.phone}</p>` : ''}
              ${resume.personal?.address ? `<p style="margin: 5px 0; color: #666;">${resume.personal.address}</p>` : ''}
            </div>
            ${
              resume.profileImage ? 
              `<img src="${resume.profileImage}" alt="Profile" style="width: 80px; height: 80px; border-radius: 2px; object-fit: cover; border: 2px solid #2c3e50;" />` : ''
            }
          </div>
        </div>

        <!-- Summary -->
        ${resume.summary ? `
          <div style="margin-bottom: 30px;">
            <h2 style="color: #2c3e50; font-size: 18px; text-transform: uppercase; letter-spacing: 2px; margin-bottom: 15px;">Executive Summary</h2>
            <p style="color: #555; line-height: 1.8;">${resume.summary}</p>
          </div>
        ` : ''}

        <!-- Work Experience -->
        ${resume.work?.length > 0 ? `
          <div style="margin-bottom: 30px;">
            <h2 style="color: #2c3e50; font-size: 18px; text-transform: uppercase; letter-spacing: 2px; margin-bottom: 15px;">Professional Experience</h2>
            ${resume.work.map((job, index) => `
              <div style="margin-bottom: 25px;">
                <div style="display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 10px;">
                  <div>
                    <h3 style="margin: 0; color: #333; font-size: 17px; font-weight: bold;">${job.title || ""}</h3>
                    <p style="margin: 5px 0; color: #2c3e50; font-style: italic;">${job.company || ""}</p>
                  </div>
                  <span style="color: #666; font-size: 14px;">${job.duration || ""}</span>
                </div>
                ${job.description ? `<p style="margin: 0; color: #555; line-height: 1.7;">${job.description}</p>` : ''}
              </div>
            `).join('')}
          </div>
        ` : ''}

        <!-- Two Column Layout -->
        <div style="display: grid; grid-template-columns: 2fr 1fr; gap: 40px; margin-bottom: 30px;">
          <!-- Left Column -->
          <div>
            <!-- Education -->
            ${resume.education?.length > 0 ? `
              <div style="margin-bottom: 25px;">
                <h2 style="color: #2c3e50; font-size: 18px; text-transform: uppercase; letter-spacing: 2px; margin-bottom: 15px;">Education</h2>
                ${resume.education.map((edu, index) => `
                  <div style="margin-bottom: 20px;">
                    <h3 style="margin: 0; color: #333; font-size: 16px;">${edu.degree || ""}</h3>
                    <p style="margin: 5px 0; color: #2c3e50;">${edu.institute || ""}</p>
                    <p style="margin: 0; color: #666;">${edu.year || ""} ${edu.gpa ? '• GPA: ' + edu.gpa : ''}</p>
                  </div>
                `).join('')}
              </div>
            ` : ''}

            <!-- Projects -->
            ${resume.projects?.length > 0 ? `
              <div style="margin-bottom: 25px;">
                <h2 style="color: #2c3e50; font-size: 18px; text-transform: uppercase; letter-spacing: 2px; margin-bottom: 15px;">Key Projects</h2>
                ${resume.projects.map((project, index) => `
                  <div style="margin-bottom: 20px;">
                    <h3 style="margin: 0; color: #333; font-size: 16px;">${project.name || ""}</h3>
                    ${project.technologies ? `<p style="margin: 5px 0; color: #2c3e50; font-size: 14px;">${project.technologies}</p>` : ''}
                    ${project.description ? `<p style="margin: 0; color: #555; line-height: 1.6;">${project.description}</p>` : ''}
                  </div>
                `).join('')}
              </div>
            ` : ''}
          </div>

          <!-- Right Column -->
          <div>
            <!-- Skills -->
            ${resume.skills ? `
              <div style="margin-bottom: 25px;">
                <h2 style="color: #2c3e50; font-size: 18px; text-transform: uppercase; letter-spacing: 2px; margin-bottom: 15px;">Core Competencies</h2>
                <div style="color: #555; line-height: 1.8;">
                  ${resume.skills.split(',').map(skill => `
                    <div style="margin-bottom: 8px;">• ${skill.trim()}</div>
                  `).join('')}
                </div>
              </div>
            ` : ''}

            <!-- Languages -->
            ${resume.languages ? `
              <div style="margin-bottom: 25px;">
                <h2 style="color: #2c3e50; font-size: 18px; text-transform: uppercase; letter-spacing: 2px; margin-bottom: 15px;">Languages</h2>
                <p style="color: #555;">${resume.languages}</p>
              </div>
            ` : ''}

            <!-- Awards/Certifications -->
            ${resume.description ? `
              <div style="margin-bottom: 25px;">
                <h2 style="color: #2c3e50; font-size: 18px; text-transform: uppercase; letter-spacing: 2px; margin-bottom: 15px;">Additional Information</h2>
                <p style="color: #555;">${resume.description}</p>
              </div>
            ` : ''}
          </div>
        </div>

        <!-- Footer -->
        <div style="margin-top: 40px; padding-top: 20px; border-top: 1px solid #e2e8f0; color: #666; font-size: 12px; text-align: right;">
          Executive Resume • ${new Date().toLocaleDateString()} • Page 1 of 1
        </div>
      </div>
    `;
  };

  // Print the resume
  const handlePrint = () => {
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <html>
        <head>
          <title>${resume.personal?.fullName || "Resume"} - Print</title>
          <style>
            @media print {
              @page { margin: 0.5in; }
              body { -webkit-print-color-adjust: exact; }
            }
            body { 
              font-family: Arial, sans-serif; 
              line-height: 1.6; 
              max-width: 800px; 
              margin: 0 auto; 
              color: #333;
            }
            .print-header { 
              border-bottom: 2px solid #4361ee; 
              padding-bottom: 20px; 
              margin-bottom: 30px; 
            }
            .section { 
              margin-bottom: 25px; 
              page-break-inside: avoid;
            }
            .section-title { 
              color: #4361ee; 
              border-bottom: 1px solid #e2e8f0; 
              padding-bottom: 5px; 
              margin-bottom: 15px;
              font-size: 18px;
            }
            .skill-tag { 
              background: #e2e8f0; 
              padding: 4px 12px; 
              border-radius: 15px; 
              margin-right: 8px; 
              margin-bottom: 8px; 
              display: inline-block;
              font-size: 14px;
            }
            .print-footer { 
              margin-top: 40px; 
              padding-top: 20px; 
              border-top: 1px solid #e2e8f0; 
              text-align: center; 
              color: #666; 
              font-size: 12px; 
            }
            .profile-image { 
              width: 80px; 
              height: 80px; 
              border-radius: 50%; 
              object-fit: cover; 
              border: 2px solid #4361ee;
            }
          </style>
        </head>
        <body>
          <div class="print-header">
            ${
              resume.profileImage ? 
              `<div style="display: flex; align-items: center; gap: 20px;">
                <img src="${resume.profileImage}" alt="Profile" class="profile-image" />
                <div>
                  <h1 style="margin: 0; font-size: 28px;">${resume.personal?.fullName || "No Name Provided"}</h1>
                  <div style="color: #666; margin-top: 10px;">
                    ${resume.personal?.email ? `<p style="margin: 5px 0;">📧 ${resume.personal.email}</p>` : ''}
                    ${resume.personal?.phone ? `<p style="margin: 5px 0;">📱 ${resume.personal.phone}</p>` : ''}
                    ${resume.personal?.address ? `<p style="margin: 5px 0;">📍 ${resume.personal.address}</p>` : ''}
                  </div>
                </div>
              </div>` :
              `<h1 style="margin: 0; font-size: 28px;">${resume.personal?.fullName || "No Name Provided"}</h1>
              <div style="color: #666; margin-top: 10px;">
                ${resume.personal?.email ? `<p style="margin: 5px 0;">📧 ${resume.personal.email}</p>` : ''}
                ${resume.personal?.phone ? `<p style="margin: 5px 0;">📱 ${resume.personal.phone}</p>` : ''}
                ${resume.personal?.address ? `<p style="margin: 5px 0;">📍 ${resume.personal.address}</p>` : ''}
              </div>`
            }
          </div>

          ${resume.summary ? `
            <div class="section">
              <h2 class="section-title">Profile Summary</h2>
              <p>${resume.summary}</p>
            </div>
          ` : ''}

          ${resume.work?.length > 0 ? `
            <div class="section">
              <h2 class="section-title">Work Experience</h2>
              ${resume.work.map((job, index) => `
                <div style="margin-bottom: 20px;">
                  <div style="display: flex; justify-content: space-between;">
                    <h3 style="margin: 0; font-size: 16px;">${job.title || ""}</h3>
                    <span style="color: #666;">${job.duration || ""}</span>
                  </div>
                  <p style="margin: 5px 0; color: #4361ee; font-weight: bold;">${job.company || ""}</p>
                  ${job.description ? `<p style="margin: 10px 0 0 0;">${job.description}</p>` : ''}
                </div>
              `).join('')}
            </div>
          ` : ''}

          ${resume.education?.length > 0 ? `
            <div class="section">
              <h2 class="section-title">Education</h2>
              ${resume.education.map((edu, index) => `
                <div style="margin-bottom: 15px;">
                  <div style="display: flex; justify-content: space-between;">
                    <h3 style="margin: 0; font-size: 16px;">${edu.degree || ""}</h3>
                    <span style="color: #666;">${edu.year || ""}</span>
                  </div>
                  <p style="margin: 5px 0; color: #4361ee;">${edu.institute || ""}</p>
                  ${edu.gpa ? `<p style="margin: 0; color: #666;">GPA: ${edu.gpa}</p>` : ''}
                </div>
              `).join('')}
            </div>
          ` : ''}

          ${resume.skills ? `
            <div class="section">
              <h2 class="section-title">Skills</h2>
              <div>
                ${resume.skills.split(',').map((skill, index) => `
                  <span class="skill-tag">${skill.trim()}</span>
                `).join('')}
              </div>
            </div>
          ` : ''}

          ${resume.projects?.length > 0 ? `
            <div class="section">
              <h2 class="section-title">Projects</h2>
              ${resume.projects.map((project, index) => `
                <div style="margin-bottom: 15px;">
                  <h3 style="margin: 0 0 5px 0; font-size: 16px;">${project.name || ""}</h3>
                  ${project.technologies ? `<p style="margin: 0 0 10px 0; color: #4361ee; font-size: 14px;">${project.technologies}</p>` : ''}
                  ${project.description ? `<p style="margin: 0;">${project.description}</p>` : ''}
                </div>
              `).join('')}
            </div>
          ` : ''}

          ${resume.languages ? `
            <div class="section">
              <h2 class="section-title">Languages</h2>
              <p>${resume.languages}</p>
            </div>
          ` : ''}

          <div class="print-footer">
            <p>Generated with ResumeCraft • ${new Date().toLocaleDateString()} • Template: ${resume.template ? resume.template.charAt(0).toUpperCase() + resume.template.slice(1) : 'Modern'}</p>
          </div>

          <script>
            window.onload = function() {
              window.print();
              setTimeout(() => window.close(), 1000);
            }
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  if (loading) return (
    <div className="loading-container">
      <div className="spinner"></div>
      <p>Loading resume...</p>
    </div>
  );

  if (error) return (
    <div className="error-container">
      <h2>Error</h2>
      <p>{error}</p>
    </div>
  );

  if (!resume) return <p className="no-data">No resume data available</p>;

  return (
    <div className="resume-preview-container">
      {/* Action Bar */}
      <div className="preview-actions">
        <div className="actions-left">
          <h1>Resume Preview</h1>
          <p className="template-badge">
            Template: <span>{resume.template ? resume.template.charAt(0).toUpperCase() + resume.template.slice(1) : 'Modern'}</span>
          </p>
        </div>
        <div className="actions-right">
          <button 
            onClick={handlePrint}
            className="action-btn print-btn"
            title="Print Resume"
          >
            <FiPrinter /> Print
          </button>
          <button 
            onClick={generatePDF}
            disabled={downloadLoading}
            className="action-btn download-btn"
            title="Download as PDF"
          >
            {downloadLoading ? (
              <>
                <div className="loading-spinner"></div>
                Processing...
              </>
            ) : (
              <>
                <FiDownload /> Download PDF
              </>
            )}
          </button>
          <button 
            onClick={() => window.history.back()}
            className="action-btn back-btn"
          >
            ← Back
          </button>
        </div>
      </div>

      {/* Resume Content with ref for PDF generation */}
      <div className="resume-preview" ref={resumeRef}>
        {/* Header with Profile */}
        <div className="resume-header">
          {resume.profileImage && (
            <img src={resume.profileImage} alt="Profile" className="profile-image" />
          )}
          <div className="header-content">
            <h1 className="name">{resume.personal?.fullName || "No Name Provided"}</h1>
            <div className="contact-info">
              {resume.personal?.email && <span>📧 {resume.personal.email}</span>}
              {resume.personal?.phone && <span>📱 {resume.personal.phone}</span>}
              {resume.personal?.address && <span>📍 {resume.personal.address}</span>}
            </div>
          </div>
        </div>

        {/* Profile Summary */}
        {resume.summary && (
          <section className="section">
            <h2 className="section-title">Profile Summary</h2>
            <p className="summary-text">{resume.summary}</p>
          </section>
        )}

        {/* Education */}
        {resume.education?.length > 0 && (
          <section className="section">
            <h2 className="section-title">Education</h2>
            {resume.education.map((edu, index) => (
              <div key={index} className="education-item">
                <div className="education-header">
                  <h3 className="degree">{edu.degree}</h3>
                  <span className="year">{edu.year}</span>
                </div>
                <p className="institute">{edu.institute}</p>
                {edu.gpa && <p className="gpa">GPA: {edu.gpa}</p>}
              </div>
            ))}
          </section>
        )}

        {/* Work Experience */}
        {resume.work?.length > 0 && (
          <section className="section">
            <h2 className="section-title">Work Experience</h2>
            {resume.work.map((job, index) => (
              <div key={index} className="work-item">
                <div className="work-header">
                  <div>
                    <h3 className="job-title">{job.title}</h3>
                    <p className="company">{job.company}</p>
                  </div>
                  <span className="duration">{job.duration}</span>
                </div>
                {job.description && <p className="job-description">{job.description}</p>}
              </div>
            ))}
          </section>
        )}

        {/* Skills */}
        {resume.skills && (
          <section className="section">
            <h2 className="section-title">Skills</h2>
            <div className="skills-container">
              {resume.skills.split(',').map((skill, index) => (
                <span key={index} className="skill-tag">{skill.trim()}</span>
              ))}
            </div>
          </section>
        )}

        {/* Projects */}
        {resume.projects?.length > 0 && (
          <section className="section">
            <h2 className="section-title">Projects</h2>
            {resume.projects.map((project, index) => (
              <div key={index} className="project-item">
                <h3 className="project-name">{project.name}</h3>
                {project.technologies && (
                  <p className="project-tech">Technologies: {project.technologies}</p>
                )}
                {project.description && (
                  <p className="project-description">{project.description}</p>
                )}
              </div>
            ))}
          </section>
        )}

        {/* Languages */}
        {resume.languages && (
          <section className="section">
            <h2 className="section-title">Languages</h2>
            <p className="languages-text">{resume.languages}</p>
          </section>
        )}

        {/* Footer */}
        <div className="resume-footer">
          <p>Last updated: {resume.updatedAt ? new Date(resume.updatedAt.seconds * 1000).toLocaleDateString() : "N/A"}</p>
          <p className="generated-by">Generated with ResumeCraft</p>
        </div>
      </div>
    </div>
  );
}