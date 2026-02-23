/**
 * @fileoverview Certificate Details component for NOC form
 * Handles certificate type selection and conditional fields
 * for NOC related to employee visits.
 * @module NOC
 * @author Rakshana
 * @date 06/12/2025
 * @since 1.0.0
 * @version 1.0.0
 */

import React, { useEffect, useState, useCallback } from "react";
import Cookies from "js-cookie";
import Alerts from "src/components/ui/Alerts";

/**
 * OfficeOrderPreview Component
 *
 * A modal-based component that fetches and displays a PDF preview for an Office Order.
 * It handles authentication via JWT tokens, supports both binary and base64 API responses,
 * and manages resource cleanup for Object URLs.
 *
 * @component
 * @param {Object} props - Component props
 * @param {Function} props.onBack - Callback function to close the preview modal.
 * @param {string|number} props.coverpageno - The cover page number associated with the order.
 * @param {string|number} props.employeeid - The unique identifier of the employee.
 * @returns {React.ReactElement} The rendered modal with PDF viewer or error state.
 */
const OfficeOrderPreview = ({ onBack, coverpageno, employeeid }) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pdfUrl, setPdfUrl] = useState(null);

  /**
   * Converts a Base64 encoded string into a Blob object.
   * Useful when the API returns PDF data inside a JSON response.
   *
   * @param {string} base64 - The base64 string to convert.
   * @param {string} [contentType=""] - The MIME type (e.g., 'application/pdf').
   * @param {number} [sliceSize=512] - Size of byte slices for processing.
   * @returns {Blob} The resulting Blob object.
   * @throws {Error} If base64 decoding fails.
   */
  const base64ToBlob = (base64, contentType = "", sliceSize = 512) => {
    try {
      const byteCharacters = atob(base64);
      const byteArrays = [];
      for (
        let offset = 0;
        offset < byteCharacters.length;
        offset += sliceSize
      ) {
        const slice = byteCharacters.slice(offset, offset + sliceSize);
        const byteNumbers = new Array(slice.length);
        for (let i = 0; i < slice.length; i++) {
          byteNumbers[i] = slice.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        byteArrays.push(byteArray);
      }
      return new Blob(byteArrays, { type: contentType });
    } catch (e) {
      console.error("Failed to decode base64 string:", e);
      throw new Error("Invalid PDF data received from the server.");
    }
  };

  /**
   * Asynchronously fetches the PDF from the API.
   * Handles JWT authorization and processes different response content types.
   * @async
   */
  const fetchPDFFromAPI = useCallback(async () => {
    setLoading(true);
    setError("");
    if (pdfUrl) {
      URL.revokeObjectURL(pdfUrl);
      setPdfUrl(null);
    }

    console.log("Fetching PDF with:", { employeeid, coverpageno });

    try {
      const jwtToken = Cookies.get("HRToken");
      if (!jwtToken)
        throw new Error("Authentication token missing. Please log in again.");

      const requestBody = {
        employeeid,
        coverpageno,
        templatetype: "draft",
      };

      const response = await fetch(
        "https://wftest1.iitm.ac.in:8080/api/officeorder/pdf",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${jwtToken}`,
          },
          body: JSON.stringify(requestBody),
        },
      );

      if (!response.ok) {
        const errorText = await response.text();
        console.error("API Error Response:", errorText);
        throw new Error(
          `Failed to fetch PDF. Server responded with: ${errorText || response.statusText}`,
        );
      }

      const contentType = response.headers.get("content-type");

      // Handle standard Binary Stream response
      if (contentType && contentType.includes("application/pdf")) {
        const pdfBlob = await response.blob();
        if (pdfBlob.size === 0) {
          throw new Error("The server returned an empty PDF file.");
        }
        const pdfObjectUrl = URL.createObjectURL(pdfBlob);
        setPdfUrl(pdfObjectUrl);
      }
      // Handle JSON response containing Base64 data
      else if (contentType && contentType.includes("application/json")) {
        const responseData = await response.json();
        const pdfBase64 = responseData.pdf_data || responseData.pdf_base64;

        if (!pdfBase64 || pdfBase64.trim() === "") {
          throw new Error(
            "The server responded with success, but no PDF data was found.",
          );
        }

        const base64Data = pdfBase64.replace(
          /^data:application\/pdf;base64,/,
          "",
        );
        const pdfBlob = base64ToBlob(base64Data, "application/pdf");
        const pdfObjectUrl = URL.createObjectURL(pdfBlob);
        setPdfUrl(pdfObjectUrl);
      } else {
        throw new Error(`Unexpected response type from server: ${contentType}`);
      }
    } catch (err) {
      console.error("PDF fetch process failed:", err);
      setError(
        err.message || "An unknown error occurred while loading the PDF.",
      );
    } finally {
      setLoading(false);
    }
  }, [employeeid, coverpageno]);

  /**
   * Triggers the API fetch on initial mount and whenever dependencies change.
   */
  useEffect(() => {
    if (employeeid && coverpageno) {
      fetchPDFFromAPI();
    } else {
      setError(
        "Required information (Employee ID or Coverpage No) is missing.",
      );
      setLoading(false);
    }
  }, [fetchPDFFromAPI, employeeid, coverpageno]);

  /**
   * Cleanup effect to revoke the Object URL and prevent memory leaks.
   */
  useEffect(() => {
    return () => {
      if (pdfUrl) {
        URL.revokeObjectURL(pdfUrl);
      }
    };
  }, [pdfUrl]);

  /**
   * Helper function to render loading, error, or PDF content states.
   * @returns {React.ReactElement}
   */
  const renderContent = () => {
    if (loading) {
      return (
        <div style={styles.centerMessage}>
          <div style={styles.loader}></div>
          <p style={styles.loadingText}>
            Generating PDF preview, please wait...
          </p>
        </div>
      );
    }

    if (pdfUrl) {
      return (
        <div style={styles.pdfViewerContainer}>
          <iframe
            src={pdfUrl}
            style={styles.pdfViewer}
            title="Office Order PDF Preview"
          />
        </div>
      );
    }

    return (
      <div style={styles.centerMessage}>
        <Alerts
          type="error"
          message={error || "Could not load the PDF preview."}
        />
        <button onClick={fetchPDFFromAPI} style={styles.retryButton}>
          Try Again
        </button>
      </div>
    );
  };

  return (
    <div style={styles.modalOverlay} onClick={onBack}>
      <div style={styles.modalContent} onClick={(e) => e.stopPropagation()}>
        <div style={styles.modalHeader}>
          <h3 style={styles.modalTitle}>Office Order Preview</h3>
          <button onClick={onBack} style={styles.closeButton}>
            ✕ Close
          </button>
        </div>
        <div style={styles.modalBody}>{renderContent()}</div>
      </div>
    </div>
  );
};

/** @type {Object} Inline styles for the component */
const styles = {
  modalOverlay: {
    position: "fixed",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0, 0, 0, 0.75)",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1000,
    padding: "20px",
  },
  modalContent: {
    backgroundColor: "#fff",
    borderRadius: "12px",
    maxWidth: "1100px",
    width: "100%",
    height: "80vh",
    display: "flex",
    flexDirection: "column",
    boxShadow: "0 20px 60px rgba(0,0,0,0.3)",
  },
  modalHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "20px 20px",
    borderBottom: "1px solid #e5e7eb",
  },
  modalTitle: {
    margin: 0,
    fontSize: "18px",
    fontWeight: 600,
    color: "#111827",
  },
  closeButton: {
    padding: "8px 16px",
    border: "none",
    borderRadius: "6px",
    background: "#ef4444",
    color: "#fff",
    cursor: "pointer",
    fontSize: "14px",
    fontWeight: "bold",
  },
  retryButton: {
    padding: "10px 20px",
    border: "none",
    borderRadius: "6px",
    background: "#3b82f6",
    color: "#fff",
    cursor: "pointer",
    fontSize: "14px",
    fontWeight: "600",
    marginTop: "20px",
  },
  modalBody: {
    flex: 1,
    overflow: "hidden",
    padding: "0",
    background: "#f9fafb",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
  },
  centerMessage: {
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    alignItems: "center",
    padding: "20px",
    textAlign: "center",
  },
  loadingText: {
    marginTop: "20px",
    fontSize: "16px",
    color: "#6b7280",
    fontWeight: "500",
  },
  loader: {
    width: "50px",
    height: "50px",
    border: "5px solid #e5e7eb",
    borderTop: "5px solid #3b82f6",
    borderRadius: "50%",
    animation: "spin 1s linear infinite",
  },
  pdfViewerContainer: {
    width: "100%",
    height: "100%",
  },
  pdfViewer: {
    width: "100%",
    height: "100%",
    border: "none",
  },
};

// Inject keyframes for the loader spinner
const styleSheet = document.styleSheets[0];
const keyframes = `
  @keyframes spin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
  }
`;
try {
  styleSheet.insertRule(keyframes, styleSheet.cssRules.length);
} catch (e) {
  // Handle cases where styleSheet might not be accessible
}

export default OfficeOrderPreview;
