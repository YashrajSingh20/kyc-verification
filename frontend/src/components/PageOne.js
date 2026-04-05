import React, { useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Webcam from 'react-webcam';

const PageOne = ({ userData, setUserData }) => {
  const navigate = useNavigate();
  const webcamRef = useRef(null);
  
  // State for Toggle & Errors
  const [mode, setMode] = useState('upload'); 
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [previewImage, setPreviewImage] = useState(null);
  const [errors, setErrors] = useState({}); // New State for tracking errors

  const handleChange = (e) => {
    const { name, value } = e.target;
    
    // Auto-Uppercase for PAN to help the user
    const finalValue = name === 'pan_no' ? value.toUpperCase() : value;
    
    setUserData({ ...userData, [name]: finalValue });
    
    // Clear errors when user starts typing again
    if (errors[name]) {
      setErrors({ ...errors, [name]: null });
    }
  };

  // --- VALIDATION LOGIC ---
  const validateInputs = () => {
    const newErrors = {};
    const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/; // Ex: ABCDE1234F
    const aadhaarRegex = /^\d{12}$/; // Ex: 123456789012 (No spaces)

    // 1. PAN Validation
    if (!panRegex.test(userData.pan_no)) {
      newErrors.pan_no = "Invalid Format! Ex: ABCDE1234F";
    }

    // 2. Aadhaar Validation (Remove spaces just in case user types them)
    const cleanAadhaar = userData.aadhaar_no.replace(/\s/g, ''); 
    if (!aadhaarRegex.test(cleanAadhaar)) {
      newErrors.aadhaar_no = "Must be exactly 12 digits";
    }

    // 3. Age Validation (18+)
    if (userData.dob) {
      const birthDate = new Date(userData.dob);
      const today = new Date();
      let age = today.getFullYear() - birthDate.getFullYear();
      const m = today.getMonth() - birthDate.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
        age--;
      }
      if (age < 18) {
        newErrors.dob = "You must be at least 18 years old.";
      }
    }

    setErrors(newErrors);
    // Return true if no errors
    return Object.keys(newErrors).length === 0;
  };

  // --- Handle File Upload ---
  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setUserData({ ...userData, selfie: file });
      setPreviewImage(URL.createObjectURL(file));
    }
  };

  // --- Handle Webcam Capture ---
  const dataURLtoFile = (dataurl, filename) => {
    let arr = dataurl.split(','), mime = arr[0].match(/:(.*?);/)[1],
    bstr = atob(arr[1]), n = bstr.length, u8arr = new Uint8Array(n);
    while(n--){ u8arr[n] = bstr.charCodeAt(n); }
    return new File([u8arr], filename, {type:mime});
  }

  const capture = useCallback(() => {
    const imageSrc = webcamRef.current.getScreenshot();
    if (imageSrc) {
        setPreviewImage(imageSrc);
        const file = dataURLtoFile(imageSrc, "selfie.jpg");
        setUserData({ ...userData, selfie: file });
        setIsCameraOpen(false);
    }
  }, [webcamRef, setUserData, userData]);

  const handleRetake = () => {
    setPreviewImage(null);
    setUserData({ ...userData, selfie: null });
    if(mode === 'camera') setIsCameraOpen(true);
  };

  const handleNext = (e) => {
    e.preventDefault();
    
    // Run Validation before proceeding
    if (!validateInputs()) {
      return; // Stop if errors exist
    }

    if(!userData.name || !userData.dob || !userData.selfie) return alert("Please fill details & provide a photo");
    navigate('/upload-docs');
  };

  return (
    <div className="glass-card fade-in mx-auto">
      <h3 className="mb-4 text-center fw-bold text-theme">Personal Details</h3>
      <form onSubmit={handleNext}>
        <div className="mb-3">
          <label className="form-label fw-bold small text-muted">FULL NAME</label>
          <input type="text" name="name" className="form-control" placeholder="John Doe" value={userData.name} onChange={handleChange} required />
        </div>
        
        <div className="mb-3">
          <label className="form-label fw-bold small text-muted">DATE OF BIRTH</label>
          <input type="date" name="dob" className={`form-control ${errors.dob ? 'is-invalid' : ''}`} value={userData.dob} onChange={handleChange} required />
          {errors.dob && <div className="text-danger small fw-bold mt-1">{errors.dob}</div>}
        </div>

        <div className="row">
            <div className="col-6 mb-3">
                <label className="form-label fw-bold small text-muted">PAN NUMBER</label>
                <input 
                  type="text" 
                  name="pan_no" 
                  className={`form-control ${errors.pan_no ? 'is-invalid' : ''}`} 
                  placeholder="ABCDE1234F" 
                  value={userData.pan_no} 
                  onChange={handleChange} 
                  required 
                  maxLength={10} // Limit length
                />
                {errors.pan_no && <div className="text-danger small fw-bold mt-1">{errors.pan_no}</div>}
            </div>
            <div className="col-6 mb-3">
                <label className="form-label fw-bold small text-muted">AADHAAR NO.</label>
                <input 
                  type="text" 
                  name="aadhaar_no" 
                  className={`form-control ${errors.aadhaar_no ? 'is-invalid' : ''}`} 
                  placeholder="12 digit number" 
                  value={userData.aadhaar_no} 
                  onChange={handleChange} 
                  required 
                  maxLength={12} // Limit length
                />
                {errors.aadhaar_no && <div className="text-danger small fw-bold mt-1">{errors.aadhaar_no}</div>}
            </div>
        </div>

        {/* --- TOGGLE BUTTONS --- */}
        <label className="form-label fw-bold small text-muted d-block">SELFIE PHOTO</label>
        <div className="d-flex mb-3 bg-light rounded-pill p-1 border">
            <button 
                type="button" 
                className={`btn flex-fill rounded-pill fw-bold ${mode === 'upload' ? 'btn-warning text-white shadow-sm' : 'text-muted'}`}
                onClick={() => { setMode('upload'); setIsCameraOpen(false); }}
            >
                📁 Upload
            </button>
            <button 
                type="button" 
                className={`btn flex-fill rounded-pill fw-bold ${mode === 'camera' ? 'btn-warning text-white shadow-sm' : 'text-muted'}`}
                onClick={() => { setMode('camera'); setIsCameraOpen(true); }}
            >
                📸 Camera
            </button>
        </div>

        {/* --- CAMERA / UPLOAD SECTION --- */}
        <div className="mb-4 text-center">
            {mode === 'upload' && (
                <div className="p-3 border-2 border-dashed rounded bg-light" style={{borderStyle: 'dashed', borderColor: '#ddd'}}>
                    {!previewImage ? (
                        <input type="file" accept="image/*" className="form-control" onChange={handleFileChange} />
                    ) : (
                        <div className="position-relative">
                             <img src={previewImage} alt="Preview" className="img-fluid rounded border shadow-sm" style={{maxHeight: '200px'}} />
                             <button type="button" onClick={handleRetake} className="btn btn-sm btn-danger position-absolute top-0 end-0 m-2 rounded-circle">❌</button>
                        </div>
                    )}
                </div>
            )}

            {mode === 'camera' && (
                <div className="position-relative rounded overflow-hidden border border-2 border-warning bg-black" style={{minHeight: '200px'}}>
                    {isCameraOpen && !previewImage && (
                        <>
                            <Webcam
                                audio={false}
                                ref={webcamRef}
                                screenshotFormat="image/jpeg"
                                width="100%"
                                videoConstraints={{ facingMode: "user" }}
                            />
                            <button type="button" onClick={capture} className="btn btn-danger position-absolute bottom-0 start-50 translate-middle-x mb-3 rounded-pill px-4 shadow">
                                📸 Capture
                            </button>
                        </>
                    )}

                    {previewImage && (
                        <div className="position-relative">
                            <img src={previewImage} alt="Selfie" className="img-fluid rounded" />
                            <button type="button" onClick={handleRetake} className="btn btn-sm btn-secondary position-absolute top-0 end-0 m-2 rounded-circle">
                                ❌
                            </button>
                            <div className="position-absolute bottom-0 w-100 bg-success text-white p-1 small fw-bold">
                                ✅ Photo Captured
                            </div>
                        </div>
                    )}
                    
                    {!isCameraOpen && !previewImage && (
                       <div className="d-flex align-items-center justify-content-center" style={{height: '200px'}}>
                          <button type="button" onClick={() => setIsCameraOpen(true)} className="btn btn-outline-light">Start Camera</button>
                       </div>
                    )}
                </div>
            )}
        </div>
        
        <button type="submit" className="btn btn-custom w-100">Next Step &rarr;</button>
      </form>
    </div>
  );
};

export default PageOne;