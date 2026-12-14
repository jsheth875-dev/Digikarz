import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { MotionConfig } from 'framer-motion';
import App from './App';
import './index.css';
import { captureUtm } from './lib/utm';
import { setupSliqResume } from './lib/sliq';

captureUtm();
setupSliqResume(); // resume the loan journey after MF Central / KYC redirects

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <App />
    </MotionConfig>
  </StrictMode>,
);
