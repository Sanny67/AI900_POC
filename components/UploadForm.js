'use client';

import { useState, useRef } from 'react';

/**
 * UploadForm — handles file selection and submission.
 *
 * Props:
 *   onResult(data)  — called with the parsed API response on success
 *   onError(msg)    — called with an error string on failure
 *   onLoading(bool) — called to inform the parent of loading state
 */
export default function UploadForm({ onResult, onError, onLoading }) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef(null);

  // Handle file selection from the input or drag-and-drop
  const handleFileSelect = (file) => {
    if (!file) return;

    // Validate file type — accept PDF and common image formats
    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/tiff', 'image/bmp'];
    if (!allowedTypes.includes(file.type)) {
      onError('Unsupported file type. Please upload a PDF or image (JPEG, PNG, TIFF, BMP).');
      return;
    }

    // Validate file size — max 10 MB
    const maxSizeBytes = 10 * 1024 * 1024;
    if (file.size > maxSizeBytes) {
      onError('File is too large. Maximum size is 10 MB.');
      return;
    }

    setSelectedFile(file);
    onError(null); // clear any previous error
  };

  const handleInputChange = (e) => handleFileSelect(e.target.files[0]);

  // Drag-and-drop handlers
  const handleDragOver = (e) => { e.preventDefault(); setIsDragOver(true); };
  const handleDragLeave = () => setIsDragOver(false);
  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    handleFileSelect(e.dataTransfer.files[0]);
  };

  // Submit the file to the API route
  const handleSubmit = async () => {
    if (!selectedFile) return;

    setIsLoading(true);
    onLoading(true);
    onResult(null); // clear previous results
    onError(null);

    try {
      // Build a FormData payload with the file
      const formData = new FormData();
      formData.append('invoice', selectedFile);

      const response = await fetch('/api/analyze-invoice', {
        method: 'POST',
        body: formData,
        // Note: do NOT set Content-Type header — fetch sets it automatically
        // with the correct multipart boundary when using FormData
      });

      const json = await response.json();

      if (!response.ok || json.error) {
        onError(json.error || `Server error: ${response.status}`);
        return;
      }

      // Pass the extracted data up to the parent page
      onResult(json.data);
    } catch (err) {
      onError(`Network error: ${err.message}`);
    } finally {
      setIsLoading(false);
      onLoading(false);
    }
  };

  // Format bytes to a human-readable string
  const formatBytes = (bytes) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="upload-section">
      <div className="section-label">01 — Upload Invoice</div>

      <div className="upload-card">
        {/* Drop zone / file input */}
        <div
          className={`drop-zone ${isDragOver ? 'drag-over' : ''}`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.jpg,.jpeg,.png,.tiff,.bmp"
            onChange={handleInputChange}
            aria-label="Upload invoice file"
          />
          <span className="drop-zone-icon">📄</span>
          <p className="drop-zone-text">
            {isDragOver ? 'Drop your invoice here' : 'Drag & drop or click to browse'}
          </p>
          <p className="drop-zone-subtext">PDF · JPEG · PNG · TIFF · BMP — max 10 MB</p>
        </div>

        {/* Show selected file info */}
        {selectedFile && (
          <div className="file-selected">
            <span className="file-selected-icon">
              {selectedFile.type === 'application/pdf' ? '📋' : '🖼️'}
            </span>
            <span className="file-selected-name">{selectedFile.name}</span>
            <span className="file-selected-size">{formatBytes(selectedFile.size)}</span>
          </div>
        )}

        {/* Submit button */}
        <button
          className={`btn-analyze ${isLoading ? 'loading' : ''}`}
          onClick={handleSubmit}
          disabled={!selectedFile || isLoading}
          aria-label="Analyze invoice with Azure AI"
        >
          {isLoading ? (
            <>
              <span className="spinner" />
              Analyzing…
            </>
          ) : (
            <>
              ⚡ Analyze with Azure AI
            </>
          )}
        </button>
      </div>
    </div>
  );
}
