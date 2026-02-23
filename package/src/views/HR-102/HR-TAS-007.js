/**
 * @fileoverview DocumentsTab Component
 * @description
 * Component for displaying a list of uploaded documents associated with a task or process.
 * Renders document cards in a responsive grid layout with hover effects, file metadata,
 * and download buttons. Fetches documents dynamically via API calls based on provided payload.
 * Uses FileDownload API for viewing/downloading files.
 * Integrates with custom GlassCard for consistent styling.
 *
 * @author Rakshana
 * @version 2.5
 * @date 11-12-2025
 * @ModifiedBy Susmitha
 * @ModififedDate 19-02-2026
 */

// React core imports for component functionality
import React, { useState, useEffect } from "react";

// Material-UI component imports for UI elements
import {
  Box, // Container component with consistent spacing
  Grid, // Responsive grid layout component
  CardContent, // Content area for cards
  Typography, // Text component with variants
  IconButton, // Button with icon only
  CircularProgress, // Loading spinner
  Alert, // Alert/notification component
  Chip, // Small label/chip component
} from "@mui/material";

// Material-UI icon imports for visual elements
import {
  Download as DownloadIcon, // Download button icon
  InsertDriveFile as FileIcon, // File type icon
  Visibility as ViewIcon, // View/preview icon
} from "@mui/icons-material";
import Swal from "sweetalert2"; // Alert/notification library
// Custom Preview component for displaying PDFs and images
import Preview from "src/components/Process/PreviewModal";

/**
 * Formats a date string to DD-MM-YYYY format
 * @param {string} dateString - The date string to format (ISO format or any valid date string)
 * @returns {string} Formatted date string in DD-MM-YYYY format or original string if parsing fails
 */
const formatDisplayDate = (dateString) => {
  // Return 'N/A' if no date provided
  if (!dateString) return "N/A";

  try {
    // Parse the date string to Date object
    const date = new Date(dateString);
    // Return original string if date is invalid
    if (isNaN(date.getTime())) return dateString;

    // Extract and pad day, month, year with leading zeros
    const day = date.getDate().toString().padStart(2, "0");
    const month = (date.getMonth() + 1).toString().padStart(2, "0");
    const year = date.getFullYear();
    // Return formatted date
    return `${day}-${month}-${year}`;
  } catch (error) {
    // Log error and return original string if formatting fails
    console.error("Date formatting error:", error);
    return dateString;
  }
};

/**
 * Formats file size to human-readable format
 * @param {number|string} bytes - File size in bytes
 * @returns {string} Formatted file size with units (B, KB, MB, GB)
 */
const formatFileSize = (bytes) => {
  // Return 'Unknown' if no size provided
  if (!bytes) return "Unknown";
  // Return as-is if already a string
  if (typeof bytes === "string") return bytes;

  // Define size units in ascending order
  const units = ["B", "KB", "MB", "GB"];
  let size = bytes;
  let unitIndex = 0;

  // Convert to appropriate unit by dividing by 1024
  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex++;
  }

  // Return formatted size with one decimal place and unit
  return `${size.toFixed(1)} ${units[unitIndex]}`;
};

/**
 * Extracts filename from file path
 * @param {string} path - Full file path (e.g., '/mnt/HR_NAS/document.pdf')
 * @returns {string|null} Extracted filename or null if path is invalid
 */
const getFileNameFromPath = (path) => {
  // Return null if no path provided
  if (!path) return null;
  // Split path by '/' and return last segment (filename)
  const parts = path.split("/");
  return parts[parts.length - 1];
};

/**
 * Safely parse JSON data with error handling
 * @param {any} data - Data to parse (string or object)
 * @returns {Object} Parsed data object or empty object if parsing fails
 */
const safeJSONParse = (data) => {
  // Return empty object if no data
  if (!data) return {};

  try {
    // Handle string data
    if (typeof data === "string") {
      // Return empty object for empty strings
      if (!data.trim()) {
        console.warn("Empty string received in safeJSONParse");
        return {};
      }
      // Attempt to parse JSON string
      return JSON.parse(data);
    }
    // Return data as-is if already an object
    return data;
  } catch (error) {
    // Log error and return empty object on failure
    console.error("JSON parse error:", error, "Data:", data);
    return {};
  }
};

/**
 * DocumentsTab component renders a responsive grid of document cards for viewing and downloading
 * task-related files. Fetches documents dynamically based on provided payload parameters.
 *
 * @component
 * @param {Object} props - The component props
 * @param {React.Component} props.GlassCard - Custom GlassCard component for document card wrappers
 * @param {Object} props.apiConfig - API configuration object containing endpoints and auth details
 * @param {string} props.apiConfig.hostName - API host URL for FetchDocdetails endpoint
 * @param {string} props.apiConfig.jwtToken - JWT token for API authentication
 * @param {string} props.apiConfig.token - Static token for request encryption
 * @param {Function} props.apiConfig.encryptPayloadForGo - Async function to encrypt request payload
 * @param {Function} props.apiConfig.decryptData - Async function to decrypt response data
 * @param {string} props.apiConfig.sessionId - Session ID for API requests
 * @param {Object} props.payloadParams - Parameters for document fetch payload
 * @param {string} props.payloadParams.taskId - Unique identifier for the current task
 * @param {string} props.payloadParams.certificate_type - Type of certificate/document requested
 * @param {string} props.payloadParams.purpose - Purpose of the document request
 * @param {string} props.payloadParams.sessionId - Session ID (falls back to apiConfig.sessionId)
 * @param {number} props.payloadParams.currentActivity - Current workflow activity number
 * @param {number} props.payloadParams.processId - Process identifier for the workflow
 * @param {Object} props.payloadParams.additionalContext - Additional context parameters for API
 * @param {Function} props.onDocumentsLoaded - Callback triggered after documents are loaded
 * @param {Function} props.onError - Callback triggered when an error occurs
 * @returns {JSX.Element} Responsive grid of document cards with preview/download functionality
 */
const DocumentsTab = ({
  GlassCard, // Custom card component for consistent styling
  apiConfig, // API configuration object
  payloadParams, // Parameters for API requests
  onDocumentsLoaded, // Optional callback for loaded documents
  onError, // Optional error callback
}) => {
  // State for storing fetched documents array
  const [documents, setDocuments] = useState([]);
  // State for tracking loading status of initial fetch
  const [loading, setLoading] = useState(false);
  // State for storing any error messages
  const [error, setError] = useState(null);
  // State for tracking document download status
  const [downloading, setDownloading] = useState(false);
  // State for preview modal data (URL, type, etc.)
  const [previewData, setPreviewData] = useState({
    open: false, // Controls modal visibility
    fileUrl: null, // Blob URL for preview
    fileName: null, // Original filename
    fileType: null, // MIME type or 'pdf'/'image'
  });

  // File download API endpoint (hardcoded for now)
  const fileDownloadHost = "https://wftest1.iitm.ac.in:5555";

  /**
   * Validates whether documents should be fetched based on available parameters
   * @returns {boolean} True if all required parameters are present
   */
  const shouldFetchDocuments = () => {
    // Check for task ID
    if (!payloadParams?.taskId) {
      console.warn("DocumentsTab: No taskId provided");
      return false;
    }

    // Check for certificate type and purpose
    if (!payloadParams.certificate_type || !payloadParams.purpose) {
      console.warn("DocumentsTab: certificate_type or purpose is empty");
      return false;
    }

    // All required parameters present
    return true;
  };

  /**
   * Downloads a file from server using FileDownload API
   * @param {Object} doc - Document object containing file information
   * @param {string} doc.name - Document filename
   * @param {string} doc.filePath - Server file path
   * @returns {Promise<Blob>} File blob for further processing
   * @throws {Error} If download fails or parameters are missing
   */
  const getFileFromServer = async (doc) => {
    // Destructure required API configuration
    const {
      jwtToken, // JWT for authentication
      token, // Static token for encryption
      encryptPayloadForGo, // Encryption function
      sessionId, // Session ID from API config
    } = apiConfig;

    // Validate file download host
    if (!fileDownloadHost) {
      throw new Error("File download host not configured");
    }

    // Validate document has file path
    if (!doc.filePath) {
      throw new Error("No file path available for this document");
    }

    try {
      // Extract filename from document name or path
      const fileName =
        doc.name || getFileNameFromPath(doc.filePath) || "document";
      const filePath = doc.filePath;

      // Extract directory path by removing filename
      let folderPath = filePath;
      if (filePath) {
        const pathParts = filePath.split("/");
        if (pathParts.length > 1) {
          pathParts.pop(); // Remove last segment (filename)
          folderPath = pathParts.join("/");
        }
      }

      // Log request details for debugging
      console.log("FileDownload - Preparing request:", {
        file_name: fileName,
        file_path: folderPath,
        P_id: sessionId || payloadParams?.sessionId,
      });

      // Construct payload for FileDownload API
      const payload = {
        token: token, // Static token
        P_id: sessionId || payloadParams?.sessionId, // Session ID
        file_name: fileName, // Filename
        file_path: folderPath, // Directory path
      };

      console.log("FileDownload - Request payload:", payload);

      // Encrypt the payload using provided function
      const encryptedPayload = await encryptPayloadForGo(payload);

      // Make API call to download file
      const response = await fetch(`${fileDownloadHost}/FileDownload`, {
        method: "POST", // HTTP method
        headers: {
          "Content-Type": "application/json", // Request content type
          Authorization: `Bearer ${jwtToken}`, // Authentication header
        },
        body: JSON.stringify({ Data: encryptedPayload }), // Encrypted payload
      });

      // Check if request was successful
      if (!response.ok) {
        throw new Error(`File download failed with status ${response.status}`);
      }

      // Convert response to blob
      const blob = await response.blob();
      return blob;
    } catch (error) {
      // Log and re-throw error for handling by caller
      console.error("FileDownload - Error:", error);
      throw error;
    }
  };

  /**
   * Handles document preview action - downloads and displays file in modal
   * @param {Object} doc - Document object to preview
   */
  const handleViewDocument = async (doc) => {
    // Validate document has file path
    if (!doc.filePath) {
      console.warn("No file path available for document:", doc.name);

      return;
    }

    // Set downloading state to show loading indicator
    setDownloading(true);
    try {
      // Download file from server
      const blob = await getFileFromServer(doc);

      // Create object URL from blob for preview
      const url = URL.createObjectURL(blob);

      // Determine MIME type from blob or document
      const mimeType = blob.type || doc.mimeType || "application/octet-stream";

      // Convert MIME type to fileType expected by Preview component
      let fileType = "unknown";
      if (mimeType.includes("pdf")) {
        fileType = "pdf"; // PDF file
      } else if (mimeType.includes("image")) {
        fileType = "image"; // Image file
      } else if (doc.name?.toLowerCase().endsWith(".pdf")) {
        fileType = "pdf"; // PDF by extension
      } else if (
        doc.name?.toLowerCase().match(/\.(jpg|jpeg|png|gif|bmp|webp)$/)
      ) {
        fileType = "image"; // Image by extension
      }

      // Update preview data and open modal
      setPreviewData({
        open: true, // Show modal
        fileUrl: url, // Blob URL
        fileName: doc.name, // Original filename
        fileType: fileType, // File type for preview
      });
    } catch (error) {
      // Log error and show user-friendly message
      console.error("Error viewing document:", error);
      Swal(`Failed to load document: ${error.message}`);
    } finally {
      // Clear downloading state regardless of success/failure
      setDownloading(false);
    }
  };

  /**
   * Handles document download action - saves file to user's device
   * @param {Object} doc - Document object to download
   */
  const handleDownloadDocument = async (doc) => {
    // Validate document has file path
    if (!doc.filePath) {
      console.warn("No file path available for document:", doc.name);
      alert("Document file path is not available");
      return;
    }

    // Set downloading state to show loading indicator
    setDownloading(true);
    try {
      // Download file from server
      const blob = await getFileFromServer(doc);

      // Create object URL for download
      const url = URL.createObjectURL(blob);

      // Create temporary anchor element for download
      const link = document.createElement("a");
      link.href = url; // Set blob URL
      link.download = doc.name || "document"; // Set filename
      document.body.appendChild(link); // Add to DOM
      link.click(); // Trigger download
      document.body.removeChild(link); // Clean up DOM

      // Revoke blob URL to free memory
      URL.revokeObjectURL(url);
    } catch (error) {
      // Log error and show user-friendly message
      console.error("Error downloading document:", error);
      alert(`Failed to download document: ${error.message}`);
    } finally {
      // Clear downloading state regardless of success/failure
      setDownloading(false);
    }
  };

  /**
   * Closes preview modal and cleans up blob URL
   */
  const handleClosePreview = () => {
    // Revoke blob URL to prevent memory leaks
    if (previewData.fileUrl) {
      URL.revokeObjectURL(previewData.fileUrl);
    }
    // Reset preview data and close modal
    setPreviewData({
      open: false,
      fileUrl: null,
      fileName: null,
      fileType: null,
    });
  };

  /**
   * Fetches documents from server based on provided parameters
   * @param {Object} customParams - Optional override parameters
   * @returns {Promise<Array>} Array of formatted document objects
   */
  const fetchDocuments = async (customParams = {}) => {
    // Destructure parameters with fallbacks to props
    const {
      hostName = apiConfig?.hostName, // API host
      jwtToken = apiConfig?.jwtToken, // JWT token
      token = apiConfig?.token, // Static token
      encryptPayloadForGo = apiConfig?.encryptPayloadForGo, // Encryption function
      decryptData = apiConfig?.decryptData, // Decryption function
      taskId = payloadParams?.taskId, // Task ID
      certificate_type = payloadParams?.certificate_type, // Certificate type
      purpose = payloadParams?.purpose, // Purpose
      sessionId = payloadParams?.sessionId, // Session ID
      currentActivity = payloadParams?.currentActivity, // Activity number
      processId = payloadParams?.processId, // Process ID
      additionalContext = payloadParams?.additionalContext || {}, // Additional context
    } = customParams;

    // Validate required API configuration
    if (
      !hostName ||
      !jwtToken ||
      !token ||
      !encryptPayloadForGo ||
      !decryptData
    ) {
      const error = new Error("Missing required API configuration parameters");
      console.error("DocumentsTab:", error.message);
      setError(error.message);
      if (onError) onError(error);
      return [];
    }

    // Validate task ID
    if (!taskId) {
      const error = new Error("Task ID is required");
      console.error("DocumentsTab:", error.message);
      setError(error.message);
      if (onError) onError(error);
      return [];
    }

    // Check if certificate type and purpose are provided
    if (!certificate_type || !purpose) {
      const message =
        "Certificate type or purpose is empty - skipping document fetch";
      console.warn("DocumentsTab:", message);
      setDocuments([]);
      setError(null);
      return [];
    }

    // Set loading state and clear any previous errors
    setLoading(true);
    setError(null);

    try {
      // Construct API payload
      const payload = {
        token: token, // Static token
        P_id: sessionId, // Session ID
        Context: {
          // Context object
          certificate_type: certificate_type, // Certificate type
          purpose: purpose, // Purpose
          ...additionalContext, // Additional context
        },
        TaskId: taskId, // Task ID
        CurrentActivity: currentActivity || 1, // Activity number (default 1)
        ProcessId: processId || "", // Process ID (default )
      };

      console.log("DocumentsTab - FetchDocdetails payload:", payload);

      // Encrypt the payload
      const encryptedPayload = await encryptPayloadForGo(payload);

      // Make API request
      const response = await fetch(`${hostName}/FetchDocdetails`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ Data: encryptedPayload }),
      });

      // Check if request was successful
      if (!response.ok) {
        throw new Error(`API request failed with status ${response.status}`);
      }

      // Parse response
      const jsonResponse = await response.json();

      // Check if response contains data
      if (!jsonResponse.Data) {
        console.warn("DocumentsTab: No data in response");
        setDocuments([]);
        if (onDocumentsLoaded) onDocumentsLoaded([]);
        return [];
      }

      // Decrypt and parse response data
      const decryptedData = await decryptData(jsonResponse.Data);
      const parsedData = safeJSONParse(decryptedData);

      console.log("DocumentsTab - FetchDocdetails response:", parsedData);

      // Extract records from parsed data
      const records = parsedData?.Data?.Records || [];

      // Format documents for display
      const formattedDocs = records
        .filter((doc) => doc.document_path) // Only include documents with file paths
        .map((doc, index) => {
          // Extract filename from document_name or path
          const fileName =
            doc.document_name ||
            getFileNameFromPath(doc.document_path) ||
            `${doc.doc_type || "Document"}.pdf`;
          const filePath = doc.document_path;

          // Log document details for debugging
          console.log(`DocumentsTab - Document ${index + 1}:`, {
            document_name: doc.document_name,
            document_path: doc.document_path,
            extracted_name: fileName,
          });

          // Return formatted document object
          return {
            id: doc.id || index, // Document ID
            name: fileName, // Filename
            type: doc.doc_type || "Unknown", // Document type
            size: doc.doc_size_mb ? `${doc.doc_size_mb} MB` : "Unknown", // File size
            uploaded: "N/A", // Upload date
            filePath: filePath, // Server file path
            uploadedBy: "Employee", // Uploader
            description: doc.description || "", // Description
            mimeType: doc.allowed_file_types || "application/pdf", // MIME type
            isMandatory: doc.is_mandatory === 1, // Required flag
            allowedFileTypes: doc.allowed_file_types, // Allowed file types
          };
        });

      console.log("DocumentsTab - Formatted documents:", formattedDocs);

      // Update state with formatted documents
      setDocuments(formattedDocs);

      // Trigger callback if provided
      if (onDocumentsLoaded) {
        onDocumentsLoaded(formattedDocs);
      }

      return formattedDocs;
    } catch (err) {
      // Log error and set user-friendly message
      console.error("DocumentsTab - Error fetching documents:", err);

      let errorMessage = err.message || "Failed to fetch documents";
      if (err.message && err.message.includes("JSON")) {
        errorMessage = "Failed to fetch documents";
      }

      // Update error state
      setError(errorMessage);
      setDocuments([]);

      // Trigger error callback if provided
      if (onError) {
        onError(err);
      }

      return [];
    } finally {
      // Clear loading state regardless of outcome
      setLoading(false);
    }
  };

  // Effect: Fetch documents when component mounts or parameters change
  useEffect(() => {
    // Check if we should fetch documents
    if (shouldFetchDocuments()) {
      fetchDocuments(); // Fetch documents
    } else {
      // Clear documents if parameters are invalid
      setDocuments([]);
      setError(null);
    }
  }, [
    // Dependencies array - effect runs when these change
    payloadParams?.taskId,
    payloadParams?.certificate_type,
    payloadParams?.purpose,
  ]);

  // Effect: Cleanup function to revoke blob URLs when component unmounts
  useEffect(() => {
    return () => {
      // Revoke any pending blob URLs to prevent memory leaks
      if (previewData.fileUrl) {
        URL.revokeObjectURL(previewData.fileUrl);
      }
    };
  }, []); // Empty dependency array - runs only on unmount

  // Render loading state
  if (loading || downloading) {
    return (
      <Box
        sx={{
          display: "flex", // Flex container
          justifyContent: "center", // Center horizontally
          alignItems: "center", // Center vertically
          minHeight: 200, // Minimum height
        }}
      ></Box>
    );
  }

  // Render error state
  if (error) {
    return (
      <Box sx={{ p: 3 }}>
        {" "}
        {/* Padding container */}
        <Alert severity="warning" sx={{ mb: 2 }}>
          {" "}
          {/* Error alert */}
          {error}
        </Alert>
      </Box>
    );
  }

  // Render empty state
  if (!documents.length) {
    return (
      <Box
        sx={{
          p: 4,
          textAlign: "center",
          backgroundColor: "#fff9f9", // Light red background for the alert
          border: "1px solid #ffcdd2", // Light red border
          borderRadius: 2,
          width: "90%",
          maxWidth: 500,
          mx: "auto", // Center horizontally
          my: 2, // Margin top and bottom
        }}
      >
        {/* Icon Container */}
        <Box
          sx={{
            width: 80,
            height: 80,
            borderRadius: "50%",
            backgroundColor: "#feeaea", // Very light red background for icon
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            margin: "0 auto 16px",
            border: "2px solid #ff8a80", // Slightly darker red border
          }}
        >
          <svg
            width="40"
            height="40"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z"
              fill="#f44336" // Red color for warning/alert
              opacity="0.2"
            />
            <path
              d="M12 6v6M12 16h.01"
              stroke="#f44336" // Red color for the lines
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </Box>

        {/* Main Message */}
        <Typography
          variant="h6"
          sx={{
            fontWeight: 600,
            color: "#b71c1c", // Dark red text
            mb: 1,
          }}
        >
          ⚠️ No Documents Found
        </Typography>

        {/* Sub Message */}
        <Typography
          variant="body2"
          sx={{
            color: "#d32f2f", // Medium red text
            maxWidth: 350,
            mx: "auto",
            lineHeight: 1.6,
            px: 2,
          }}
        >
          There are no documents uploaded for this record yet.
        </Typography>
      </Box>
    );
  }
  // Render documents grid (main content)
  return (
    <>
      <Box sx={{ p: 3 }}>
        {" "}
        {/* Main container with padding */}
        {/* Document count header */}
        <Typography variant="subtitle2" sx={{ mb: 2, color: "#64748b" }}>
          {documents.length} document(s) found
        </Typography>
        {/* Responsive grid layout */}
        <Grid container spacing={2.5}>
          {" "}
          {/* Grid with 2.5 spacing */}
          {documents.map(
            (
              doc,
              index, // Map through documents
            ) => (
              <Grid item xs={12} sm={6} key={doc.id || index}>
                {" "}
                {/* 2 columns on mobile, 1 on desktop */}
                <GlassCard
                  sx={{
                    transition: "all 0.3s", // Smooth transition
                    "&:hover": {
                      // Hover effects
                      transform: "translateY(-3px)", // Lift up
                      boxShadow: "0 10px 30px rgba(0,0,0,0.1)", // Shadow effect
                    },
                  }}
                >
                  <CardContent sx={{ p: 2.5 }}>
                    {" "}
                    {/* Card content with padding */}
                    <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                      {/* Document icon with conditional coloring */}
                      <Box
                        sx={{
                          width: 48, // Fixed width
                          height: 48, // Fixed height
                          borderRadius: 2, // Rounded corners
                          background: doc.isMandatory // Different color for mandatory docs
                            ? "linear-gradient(135deg, #f59e0b 0%, #d97706 100%)" // Orange gradient
                            : "linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)", // Blue gradient
                          display: "flex", // Flex container
                          alignItems: "center", // Center vertically
                          justifyContent: "center", // Center horizontally
                          flexShrink: 0, // Prevent shrinking
                        }}
                      >
                        <FileIcon sx={{ color: "white", fontSize: 24 }} />{" "}
                        {/* File icon */}
                      </Box>

                      {/* Document metadata container */}
                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        {" "}
                        {/* Flexible container */}
                        {/* Document name and mandatory badge */}
                        <Box
                          sx={{
                            display: "flex",
                            alignItems: "center",
                            gap: 1, // Gap between elements
                            mb: 0.5, // Bottom margin
                          }}
                        >
                          <Typography
                            variant="body1"
                            sx={{
                              fontWeight: 700, // Bold text
                              color: "#1e293b", // Dark color
                              fontSize: "0.9rem", // Font size
                              overflow: "hidden", // Hide overflow
                              textOverflow: "ellipsis", // Show ellipsis
                              whiteSpace: "nowrap", // No wrap
                            }}
                            title={doc.name} // Tooltip on hover
                          >
                            {doc.name} {/* Document name */}
                          </Typography>
                          {doc.isMandatory && ( // Show badge if mandatory
                            <Chip
                              label="Required"
                              size="small"
                              sx={{
                                height: 20, // Small height
                                fontSize: "0.6rem", // Small font
                                backgroundColor: "#fef3c7", // Light yellow
                                color: "#92400e", // Dark orange text
                              }}
                            />
                          )}
                        </Box>
                        {/* Document type and size */}
                        <Typography
                          variant="body2"
                          sx={{
                            color: "#64748b", // Gray color
                            mb: 0.25, // Small bottom margin
                            fontSize: "0.75rem", // Small font
                          }}
                        >
                          {doc.type} • {doc.size} {/* Type and size */}
                        </Typography>
                        {/* File format info */}
                        <Typography
                          variant="caption"
                          sx={{
                            color: "#94a3b8", // Light gray
                            fontSize: "0.65rem", // Very small font
                          }}
                        >
                          Format: {doc.allowedFileTypes?.toUpperCase() || "PDF"}{" "}
                          {/* Format */}
                        </Typography>
                      </Box>

                      {/* Action buttons container */}
                      <Box sx={{ display: "flex", gap: 1 }}>
                        {" "}
                        {/* Button group */}
                        {/* Preview button */}
                        <IconButton
                          onClick={() => handleViewDocument(doc)}
                          sx={{
                            // Purple gradient
                            background:
                              "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                            color: "white", // White icon
                            width: 36, // Fixed width
                            height: 36, // Fixed height
                            "&:hover": {
                              // Reversed gradient on hover
                              background:
                                "linear-gradient(135deg, #764ba2 0%, #667eea 100%)",
                            },
                          }}
                          title="Preview document"
                        >
                          <ViewIcon sx={{ fontSize: 18 }} /> {/* Eye icon */}
                        </IconButton>
                        {/* Download button */}
                        <IconButton
                          onClick={() => handleDownloadDocument(doc)}
                          sx={{
                            // Green gradient
                            background:
                              "linear-gradient(135deg, #10b981 0%, #059669 100%)",
                            color: "white", // White icon
                            width: 36, // Fixed width
                            height: 36, // Fixed height
                            "&:hover": {
                              // Reversed gradient on hover
                              background:
                                "linear-gradient(135deg, #059669 0%, #047857 100%)",
                            },
                          }}
                          title="Download document"
                        >
                          <DownloadIcon sx={{ fontSize: 18 }} />{" "}
                          {/* Download icon */}
                        </IconButton>
                      </Box>
                    </Box>
                  </CardContent>
                </GlassCard>
              </Grid>
            ),
          )}
        </Grid>
      </Box>

      {/* Preview Modal - conditionally rendered */}
      {previewData.open &&
        previewData.fileUrl && ( // Show only when open and URL exists
          <Preview
            onBack={handleClosePreview}
            fileUrl={previewData.fileUrl}
            fileType={previewData.fileType}
          />
        )}
    </>
  );
};

// Export component for use in other parts of the application
export default DocumentsTab;
