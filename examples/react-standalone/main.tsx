import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { CampusMedApp } from './CampusMedApp';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <CampusMedApp />
  </StrictMode>,
);
