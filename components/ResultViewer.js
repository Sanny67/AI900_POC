'use client';

import { useState } from 'react';

/**
 * ResultViewer — displays the structured invoice data returned by the API.
 *
 * Props:
 *   data — the extracted invoice object from the API response
 */
export default function ResultViewer({ data }) {
  const [showRawJson, setShowRawJson] = useState(false);

  if (!data) {
    // Placeholder shown before any file is analyzed
    return (
      <div>
        <div className="section-label">02 — Extracted Data</div>
        <div className="placeholder-state">
          <span className="placeholder-state-icon">🔍</span>
          <p className="placeholder-state-text">Awaiting document analysis…</p>
        </div>
      </div>
    );
  }

  // Determine confidence label and style
  const confidencePct = data.confidence != null ? Math.round(data.confidence * 100) : null;
  const confidenceClass = confidencePct >= 80 ? 'high' : 'medium';

  // Helper: render a value or a styled null placeholder
  const Value = ({ value, className = '' }) => {
    if (value == null || value === '') {
      return <span className="field-value null-value">—</span>;
    }
    // Currency objects have a "formatted" property
    if (typeof value === 'object' && value.formatted) {
      return <span className={`field-value ${className}`}>{value.formatted}</span>;
    }
    // Date objects come back as JS Date — format them nicely
    if (value instanceof Date) {
      return <span className={`field-value ${className}`}>{value.toLocaleDateString()}</span>;
    }
    return <span className={`field-value ${className}`}>{String(value)}</span>;
  };

  return (
    <div className="results-section">
      {/* Section header with confidence badge */}
      <div className="section-label">
        02 — Extracted Data
        {confidencePct != null && (
          <span className={`confidence-badge ${confidenceClass}`}>
            {confidencePct}% confidence
          </span>
        )}
      </div>

      {/* Top-level fields in a 2-column grid */}
      <div className="results-grid">

        {/* Vendor Info */}
        <div className="result-card">
          <div className="result-card-header">
            <span className="result-card-header-icon">🏢</span>
            <span className="result-card-title">Vendor</span>
          </div>
          <div className="result-card-body">
            <div className="field-row">
              <span className="field-label">Name</span>
              <Value value={data.vendorName} />
            </div>
            <div className="field-row">
              <span className="field-label">Address</span>
              <Value value={data.vendorAddress} />
            </div>
            <div className="field-row">
              <span className="field-label">Tax ID</span>
              <Value value={data.vendorTaxId} />
            </div>
          </div>
        </div>

        {/* Customer Info */}
        <div className="result-card">
          <div className="result-card-header">
            <span className="result-card-header-icon">👤</span>
            <span className="result-card-title">Bill To</span>
          </div>
          <div className="result-card-body">
            <div className="field-row">
              <span className="field-label">Customer</span>
              <Value value={data.customerName} />
            </div>
            <div className="field-row">
              <span className="field-label">Address</span>
              <Value value={data.customerAddress} />
            </div>
          </div>
        </div>

        {/* Invoice Metadata */}
        <div className="result-card">
          <div className="result-card-header">
            <span className="result-card-header-icon">🗂️</span>
            <span className="result-card-title">Invoice Details</span>
          </div>
          <div className="result-card-body">
            <div className="field-row">
              <span className="field-label">Invoice ID</span>
              <Value value={data.invoiceId} />
            </div>
            <div className="field-row">
              <span className="field-label">Invoice Date</span>
              <Value value={data.invoiceDate} />
            </div>
            <div className="field-row">
              <span className="field-label">Due Date</span>
              <Value value={data.dueDate} />
            </div>
            <div className="field-row">
              <span className="field-label">PO Number</span>
              <Value value={data.purchaseOrder} />
            </div>
          </div>
        </div>

        {/* Amounts Summary */}
        <div className="result-card">
          <div className="result-card-header">
            <span className="result-card-header-icon">💰</span>
            <span className="result-card-title">Amounts</span>
          </div>
          <div className="result-card-body">
            <div className="field-row">
              <span className="field-label">Subtotal</span>
              <Value value={data.subtotal} className="amount" />
            </div>
            <div className="field-row">
              <span className="field-label">Tax</span>
              <Value value={data.totalTax} className="amount" />
            </div>
            <div className="field-row">
              <span className="field-label">Invoice Total</span>
              <Value value={data.totalAmount} className="amount" />
            </div>
            <div className="field-row">
              <span className="field-label">Amount Due</span>
              <Value value={data.amountDue} className="total" />
            </div>
          </div>
        </div>
      </div>

      {/* Line Items table — only shown if items were extracted */}
      {data.lineItems && data.lineItems.length > 0 && (
        <div className="line-items-card">
          <div className="result-card-header">
            <span className="result-card-header-icon">📝</span>
            <span className="result-card-title">Line Items ({data.lineItems.length})</span>
          </div>
          <table className="line-items-table">
            <thead>
              <tr>
                <th>Description</th>
                <th>Qty</th>
                <th>Unit Price</th>
                <th>Amount</th>
              </tr>
            </thead>
            <tbody>
              {data.lineItems.map((item, idx) => (
                <tr key={idx}>
                  <td>{item.description ?? '—'}</td>
                  <td className="mono">{item.quantity ?? '—'}</td>
                  <td className="amount-cell">
                    {item.unitPrice?.formatted ?? '—'}
                  </td>
                  <td className="amount-cell">
                    {item.amount?.formatted ?? '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Raw JSON toggle — useful for debugging and demos */}
      <button
        className="raw-json-toggle"
        onClick={() => setShowRawJson((prev) => !prev)}
        aria-expanded={showRawJson}
      >
        {showRawJson ? '▾ Hide' : '▸ Show'} Raw JSON
      </button>

      {showRawJson && (
        <pre className="raw-json-block">
          {JSON.stringify(data, null, 2)}
        </pre>
      )}
    </div>
  );
}
