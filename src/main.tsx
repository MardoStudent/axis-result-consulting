import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import BrandDiagnosticForm from './components/BrandDiagnosticForm.tsx';
import './index.css';

// Pages « formulaire client » autonomes et partageables, servies hors du site
// vitrine. Exemple : https://axisresult.com/?form=cadrage-boukannen
// Le client ne voit que le formulaire, à la marque Axis.
const formParam = new URLSearchParams(window.location.search).get('form');

const ROOT = (() => {
  switch (formParam) {
    case 'cadrage-boukannen':
      return <BrandDiagnosticForm />;
    default:
      return <App />;
  }
})();

createRoot(document.getElementById('root')!).render(<StrictMode>{ROOT}</StrictMode>);
