import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import 'bootstrap/dist/css/bootstrap.min.css';
import './App.css'; 
import PageOne from './components/PageOne';
import PageTwo from './components/PageTwo';
import PageThree from './components/PageThree';

function App() {
  const [userData, setUserData] = useState({
    name: '', dob: '', pan_no: '', aadhaar_no: '',
    selfie: null, pan_image: null, aadhaar_image: null,
    verificationResult: null
  });

  return (
    <div className="container d-flex flex-column align-items-center">
      {/* Added mb-4 for spacing */}
      <h2 className="text-center app-header fade-in mb-4">AI Identity Verification</h2>
      <Router>
        <Routes>
          <Route path="/" element={<PageOne userData={userData} setUserData={setUserData} />} />
          <Route path="/upload-docs" element={<PageTwo userData={userData} setUserData={setUserData} />} />
          <Route path="/result" element={<PageThree userData={userData} />} />
        </Routes>
      </Router>
    </div>
  );
}

export default App;