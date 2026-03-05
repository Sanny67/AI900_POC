'use client';

import { useState } from 'react';
import UploadForm from '../components/UploadForm';
import ResultViewer from '../components/ResultViewer';

/**
 * Home page — the main entry point for the POC.
 * Composes the UploadForm and ResultViewer components
 * and manages shared state between them.
 */
export default function HomePage() {
  const [result, setResult] = useState(null);   // extracted invoice data
  const [error, setError] = useState(null);     // error message string
  const [isLoading, setIsLoading] = useState(false);

  return (
    <div className="app-shell">
      {/* ---- Header ---- */}
      <header className="header">
        <span className="header-badge">POC</span>
        <h1>Azure AI <span>Invoice Extractor</span></h1>
      </header>

      {/* ---- Main content ---- */}
      <main className="main-content">
        {/* Upload section */}
        <UploadForm
          onResult={setResult}
          onError={setError}
          onLoading={setIsLoading}
        />

        {/* Error display */}
        {error && (
          <div className="error-banner" role="alert">
            <span className="error-banner-icon">⚠</span>
            <div>
              <strong>Error:</strong> {error}
            </div>
          </div>
        )}

        {/* Results display */}
        <ResultViewer data={result} />
      </main>

      {/* ---- Footer ---- */}
      <footer className="footer">
        Powered by Azure Document Intelligence · prebuilt-invoice model · POC only
      </footer>
    </div>
  );
}
