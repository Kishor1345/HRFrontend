/**
 * @fileoverview Modal component for previewing PDF or Image files.
 *
 * @purpose
 * This file provides a reusable preview modal used to display either PDF files
 * (inside an iframe) or images (inside an image container). The modal supports
 * overlay click-to-close behavior and includes a header with a close button.
 *
 * @description
 * The Preview component renders a fullscreen dark overlay that contains a modal
 * in the center. The modal supports:
 *  - Safe click handling (closing only on overlay click)
 *  - PDF preview using iframe
 *  - Image preview with proper object scaling
 *  - Graceful fallback messages
 *
 * @author
 * Susmi
 *
 * @date
 * 2025-12-11
 *
 * @version
 * 1.0.0
 *
 * @usage
 * <Preview
 *    fileUrl="https://example.com/sample.pdf"
 *    fileType="pdf"
 *    onBack={() => setShowPreview(false)}
 * />
 */

import React from "react";
import PropTypes from "prop-types";

/**
 * Preview Component
 *
 * @component
 * @param {Object} props - Component props
 * @param {Function} props.onBack - Callback to close the modal
 * @param {string} props.fileUrl - URL of the file to preview
 * @param {string} props.fileType - Type of the file ('pdf' | 'image')
 * @returns {JSX.Element} A modal preview of PDF or Image
 */
const Preview = ({ onBack, fileUrl, fileType }) => {
  return (
    <div style={styles.overlay} onClick={onBack}>
      {/* Modal container that blocks click from closing when clicked inside */}
      <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
        {/* Modal Header */}
        <div style={styles.header}>
          <h3 style={styles.title}>Preview</h3>

          {/* Close button */}
          <button style={styles.close} onClick={onBack}>
            ✕ Close
          </button>
        </div>

        {/* Modal Body */}
        <div style={styles.body}>
          {/* Case 1: No file URL provided */}
          {!fileUrl ? (
            <div style={styles.center}>No File to preview.</div>
          ) : fileType === "pdf" ? (
            /* Case 2: PDF viewer using iframe */
            <iframe
              src={`${fileUrl}#navpanes=0&pagemode=none`} // Removes PDF sidebar
              style={styles.viewer}
              title="PDF Preview"
            />
          ) : fileType === "image" ? (
            /* Case 3: Image viewer */
            <div style={styles.imageWrapper}>
              <img src={fileUrl} style={styles.imageViewer} alt="preview" />
            </div>
          ) : (
            /* Case 4: Unsupported type */
            <div style={styles.center}>Unsupported file format.</div>
          )}
        </div>
      </div>
    </div>
  );
};
Preview.propTypes = {
  onBack: PropTypes.func.isRequired, // Close handler
  fileUrl: PropTypes.string, // URL of file to preview
  fileType: PropTypes.string, // "pdf" or "image"
};

/* -----------------------------------------------------------
   Styles Object – Inline CSS for the component
------------------------------------------------------------ */
const styles = {
  overlay: {
    position: "fixed", // Stays fixed on screen
    inset: 0, // Fullscreen overlay
    background: "rgba(0,0,0,0.75)", // Dark transparent background
    display: "flex",
    justifyContent: "center", // Center modal horizontally
    alignItems: "center", // Center modal vertically
    zIndex: 3000, // Above everything
  },

  modal: {
    width: "1100px", // Large modal width
    height: "80vh", // Responsive modal height
    background: "#fff", // White background
    borderRadius: "12px", // Rounded edges
    overflow: "hidden", // Clip children that overflow
    display: "flex",
    flexDirection: "column", // Header + body layout
  },

  header: {
    padding: "20px",
    borderBottom: "1px solid #ddd",
    display: "flex",
    justifyContent: "space-between",
  },

  title: { margin: 0 }, // Remove default h3 margin

  close: {
    background: "#ef4444", // Red button
    border: 0,
    color: "#fff",
    padding: "8px 14px",
    borderRadius: "6px",
    cursor: "pointer",
  },

  body: {
    flex: 1, // Full remaining height
    display: "flex",
    justifyContent: "center",
  },
  viewer: { width: "100%", height: "100%", border: "none" },
  imageWrapper: {
    width: "100%",
    height: "100%",
    overflow: "hidden", // Prevents scrolling
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
  },
  imageViewer: {
    maxWidth: "100%", // Prevent wide overflow
    maxHeight: "100%", // Prevent tall overflow
    objectFit: "contain", // Perfect scale
  },
  center: { textAlign: "center", marginTop: "20px" },
};

export default Preview;
