import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const PageTwo = ({ userData, setUserData }) => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0); // 0: None, 1: Uploading, 2: Extracting, 3: Matching

  // The messages we want to show
  const steps = [
    { text: "Uploading secure documents...", color: "text-primary" },
    { text: "Extracting text from IDs (OCR)...", color: "text-info" },
    { text: "Matching face biometrics...", color: "text-warning" },
    { text: "Finalizing risk score...", color: "text-success" }
  ];

  // This effect cycles through the messages when loading starts
  useEffect(() => {
    let interval;
    if (loading) {
      interval = setInterval(() => {
        setLoadingStep((prev) => (prev < steps.length - 1 ? prev + 1 : prev));
      }, 2500); // Change message every 2.5 seconds
    }
    return () => clearInterval(interval);
  }, [loading]);

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setUserData({ ...userData, [e.target.name]: e.target.files[0] });
    }
  };

  const handleSubmit = async () => {
    if (!userData.pan_image || !userData.aadhaar_image) {
      return alert("Please upload both documents");
    }

    setLoading(true);
    setLoadingStep(0); // Start at step 0

    const formData = new FormData();
    formData.append('name', userData.name);
    formData.append('dob', userData.dob);
    formData.append('pan_no', userData.pan_no);
    formData.append('aadhaar_no', userData.aadhaar_no);
    formData.append('selfie', userData.selfie);
    formData.append('pan_image', userData.pan_image);
    formData.append('aadhaar_image', userData.aadhaar_image);

    try {
      const res = await axios.post('http://127.0.0.1:8000/verify', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setUserData({ ...userData, verificationResult: res.data });
      navigate('/result');
    } catch (error) {
      console.error(error);
      alert("Verification Failed");
      setLoading(false);
    }
  };

  return (
    <div className="glass-card fade-in mx-auto text-center">
      <h3 className="mb-4 fw-bold text-theme">Upload Documents</h3>
      
      {loading ? (
        <div className="p-4 fade-in">
          {/* Animated Icons based on step */}
          <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>
            {loadingStep === 0 && '☁️'}
            {loadingStep === 1 && '🔍'}
            {loadingStep === 2 && '🤖'}
            {loadingStep === 3 && '✅'}
          </div>

          {/* Spinner */}
          <div className={`spinner-border ${steps[loadingStep].color} mb-3`} style={{width: '3rem', height: '3rem'}} role="status"></div>
          
          {/* Dynamic Text */}
          <h5 className={`fw-bold ${steps[loadingStep].color}`}>{steps[loadingStep].text}</h5>
          
          {/* Progress Bar */}
          <div className="progress mt-3 mx-auto" style={{ height: '6px', maxWidth: '300px' }}>
            <div 
              className={`progress-bar progress-bar-striped progress-bar-animated bg-${steps[loadingStep].color.split('-')[1]}`} 
              role="progressbar" 
              style={{ width: `${(loadingStep + 1) * 25}%` }}
            ></div>
          </div>
          <p className="text-muted small mt-2">Please do not close this window.</p>
        </div>
      ) : (
        <>
          <div className="mb-4 text-start">
            <label className="form-label fw-bold small text-muted">PAN CARD PHOTO</label>
            <input type="file" name="pan_image" className="form-control btn-file" onChange={handleFileChange} accept="image/*" />
          </div>
          <div className="mb-4 text-start">
            <label className="form-label fw-bold small text-muted">AADHAAR CARD PHOTO</label>
            <input type="file" name="aadhaar_image" className="form-control btn-file" onChange={handleFileChange} accept="image/*" />
          </div>
          <button onClick={handleSubmit} className="btn btn-custom w-100">Verify Identity 🚀</button>
        </>
      )}
    </div>
  );
};

export default PageTwo;