/**
 * @fileoverview TaskDialog Component
 * @description
 * A comprehensive modal component for viewing and interacting with detailed task information.
 * Features a tabbed interface (Overview, Documents, Activity), PDF preview integration,
 * and dynamic status styling. Built using Material UI (MUI) for a high-fidelity "glassmorphism" design.
 *
 * Includes specialized sub-components for layout (GlassCard), information display (InfoItem),
 * and status indicators (getStatusChip).
 *
 * @author Dinesh Ram
 * @version 1.0
 * @date 11-01-2026
 * @ModifiedBy Susmitha
 * @ModififedDate 19-02-2026
 * */
import React, { useState, useEffect } from "react";
// Import core React hooks for state management and side effects

import {
  Dialog,
  DialogContent,
  Box,
  Typography,
  Tabs,
  Tab,
  Button,
  LinearProgress,
  Stack,
  IconButton,
  Fade,
  Card,
  Rating,
  Chip,
} from "@mui/material";
// Import Material-UI components for building the dialog interface
// Dialog: Modal container component
// DialogContent: Content area of the dialog
// Box: Flexible layout container
// Typography: Text rendering component
// Tabs/Tab: Tab navigation components
// Button: Clickable action button
// LinearProgress: Loading progress indicator
// Stack: Flexbox layout helper
// IconButton: Button with icon
// Fade: Transition animation component
// Card: Content container with elevation
// Rating: Star rating component
// Chip: Status/tag display component

import {
  Close as CloseIcon,
  Visibility as VisibilityIcon,
  CheckCircle as CheckIcon,
  TrendingUp as TrendingIcon,
  Schedule as ScheduleIcon,
} from "@mui/icons-material";
// Import Material-UI icons for visual elements
// CloseIcon: X icon for closing dialogs
// VisibilityIcon: Eye icon for viewing content
// CheckIcon: Checkmark for completed status
// TrendingIcon: Upward trend for in-progress status
// ScheduleIcon: Clock for pending/draft status

import Cookies from "js-cookie";
// Import cookie management library for storing/retrieving session data

import FancyCircularLoader from "src/components/ui/Loader";
// Import custom circular loader component for loading states

import { fetchPDFDocument } from "./HR-TAS-008";
// Import PDF document fetching utility function

import DocumentsTab from "./HR-TAS-007";
// Import Documents tab component for displaying task documents

import ActivityTab from "./HR-TAS-009";
// Import Activity tab component for displaying task activity timeline

import {
  decryptData,
  encryptPayloadForGo,
} from "src/components/Encryption/EncryptionKey";
// Import encryption utilities for secure data transmission
// decryptData: Function to decrypt received data
// encryptPayloadForGo: Function to encrypt payload for Go backend

import { HostName2 } from "src/assets/host/Host";
// Import backend host configuration

/**
 * A styled wrapper component providing a "glassmorphism" effect.
 * Uses backdrop filtering, subtle borders, and optional gradients for elevation.
 *
 * @component
 * @param {Object} props - Component props
 * @param {React.ReactNode} props.children - Content to be rendered inside the card
 * @param {import('@mui/system').SxProps} [props.sx] - Additional MUI system styles
 * @param {boolean} [props.gradient=false] - Whether to apply a linear gradient background
 * @returns {JSX.Element} A styled Material UI Card with glassmorphism effect
 */
const GlassCard = ({ children, sx = {}, gradient = false }) => (
  // GlassCard component: Creates a card with frosted glass aesthetic
  <Card
    elevation={0} // Remove default card elevation/shadow
    sx={{
      // Conditional background: gradient or semi-transparent white
      background: gradient
        ? "linear-gradient(135deg, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0.85) 100%)"
        : "rgba(255, 255, 255, 0.95)",
      backdropFilter: "blur(20px)", // Apply blur for glass effect
      borderRadius: 3, // Rounded corners (12px with default theme)
      border: "1px solid rgba(255,255,255,0.3)", // Subtle white border
      boxShadow: "0 4px 20px rgba(0,0,0,0.06)", // Soft shadow for depth
      overflow: "hidden", // Prevent content overflow
      ...sx, // Merge with additional custom styles
    }}
  >
    {children} {/* Render child content inside card */}
  </Card>
);

/**
 * Renders a labeled data point with an optional icon.
 * Supports both standard text values and numeric rating values.
 *
 * @component
 * @param {Object} props - Component props
 * @param {string} props.label - The title/label of the information
 * @param {string|number} props.value - The data to display
 * @param {React.ElementType} [props.icon] - Optional MUI Icon component
 * @param {boolean} [props.isRating=false] - If true, renders a MUI Rating component instead of text
 * @returns {JSX.Element} A box containing the label and formatted value
 */
const InfoItem = ({ label, value, icon: Icon, isRating = false }) => (
  // InfoItem component: Displays a labeled piece of information
  <Box sx={{ mb: 2 }}>
    {" "}
    {/* Container with bottom margin */}
    {/* Label section with optional icon */}
    <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1 }}>
      {Icon && <Icon sx={{ fontSize: 14, color: "#667eea", opacity: 0.7 }} />}{" "}
      {/* Render icon if provided */}
      <Typography
        variant="caption" // Small text variant
        sx={{
          fontWeight: 700, // Bold text
          textTransform: "uppercase", // All caps
          fontSize: "0.6rem", // Extra small font
          letterSpacing: "1px", // Increased letter spacing
          color: "#64748b", // Slate gray color
        }}
      >
        {label} {/* Display the label text */}
      </Typography>
    </Box>
    {/* Value section - conditional rendering based on isRating flag */}
    {isRating ? (
      // Rating display with stars and numeric value
      <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
        <Rating
          value={Number(value) || 0} // Convert to number, default to 0
          readOnly // Non-interactive display
          size="small" // Small star size
          precision={0.5} // Allow half-star increments
        />
        <Typography variant="body2" sx={{ fontWeight: 700, color: "#1e293b" }}>
          {value}/5 {/* Display numeric rating out of 5 */}
        </Typography>
      </Box>
    ) : (
      // Standard text value display with styled container
      <Typography
        variant="body2" // Small body text
        sx={{
          fontWeight: 600, // Semi-bold
          color: "#1e293b", // Dark blue-gray
          fontSize: "0.8rem", // Small font
          px: 1.5, // Horizontal padding
          py: 1, // Vertical padding
          backgroundColor: "#f8fafc", // Light gray background
          borderRadius: 1.5, // Rounded corners
          border: "1px solid #e2e8f0", // Light border
          transition: "all 0.2s", // Smooth hover transition
          "&:hover": { backgroundColor: "#f1f5f9", borderColor: "#cbd5e1" }, // Hover styles
        }}
      >
        {value || "N/A"} {/* Display value or fallback text */}
      </Typography>
    )}
  </Box>
);

/**
 * Configuration interface for task status visual theming
 * @typedef {Object} StatusConfig
 * @property {string} label - Display label for the status
 * @property {string} color - Hex color code for text and icon
 * @property {string} bg - CSS gradient or color for background
 * @property {React.ElementType} icon - MUI Icon component for the status
 */

/**
 * Mapping configuration for task statuses to visual themes (colors, gradients, icons).
 * @constant
 * @type {Object.<string, StatusConfig>}
 */
const statusConfig = {
  // Configuration for "Completed" status
  Completed: {
    label: "COMPLETED", // Display label
    color: "#059669", // Emerald green
    bg: "linear-gradient(135deg, #d1fae5 0%, #a7f3d0 100%)", // Light green gradient
    icon: CheckIcon, // Checkmark icon
  },
  // Configuration for "Pending" status
  Pending: {
    label: "PENDING",
    color: "#dc2626", // Red
    bg: "linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)", // Yellow gradient
    icon: ScheduleIcon, // Clock icon
  },
  // Configuration for "On Going" status
  "On Going": {
    label: "IN PROGRESS",
    color: "#667eea", // Indigo
    bg: "linear-gradient(135deg, #ddd6fe 0%, #c4b5fd 100%)", // Purple gradient
    icon: TrendingIcon, // Trending up icon
  },
  // Configuration for "Saved as Draft" status
  "Saved as Draft": {
    label: "DRAFT",
    color: "#64748b", // Slate gray
    bg: "linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%)", // Gray gradient
    icon: ScheduleIcon, // Clock icon
  },
};

/**
 * Helper function to generate a styled MUI Chip based on task status.
 *
 * @param {string} status - The status string from task data
 * @returns {JSX.Element} A styled MUI Chip component with appropriate icon and colors
 */
const getStatusChip = (status) => {
  // Get configuration for status, or use default fallback
  const config = statusConfig[status] || {
    label: status,
    color: "#6b7280", // Default gray
    bg: "#f3f4f6", // Default light gray
  };
  const StatusIcon = config.icon; // Extract icon component

  // Return styled Chip component
  return (
    <Chip
      icon={
        StatusIcon ? (
          // Render icon with status color if available
          <StatusIcon
            sx={{ fontSize: 14, color: config.color + " !important" }} // Force icon color
          />
        ) : undefined // No icon if not configured
      }
      label={config.label} // Display status label
      sx={{
        background: config.bg, // Apply status background
        color: config.color, // Apply status text color
        fontSize: "0.6rem", // Small font
        fontWeight: 800, // Extra bold
        height: 28, // Fixed height
        borderRadius: 1.5, // Rounded corners
        letterSpacing: "0.5px", // Slight letter spacing
        border: "none", // Remove default border
        px: 1, // Horizontal padding
        boxShadow: "0 2px 6px rgba(0,0,0,0.06)", // Subtle shadow
        "& .MuiChip-icon": { marginLeft: "6px" }, // Adjust icon positioning
      }}
    />
  );
};

/**
 * Props for the PDFPreviewDialog component
 * @typedef {Object} PDFPreviewDialogProps
 * @property {boolean} open - Visibility state of the dialog
 * @property {Function} onClose - Callback function to close the dialog
 * @property {string} [pdfUrl] - The Blob URL of the PDF document
 * @property {string} [pdfType] - Label for the document type (e.g., "Official Copy")
 * @property {boolean} isLoading - Loading state for the PDF fetch process
 */

/**
 * Sub-dialog component for rendering a PDF viewer within an iframe.
 * Handles cleanup of blob URLs to prevent memory leaks.
 *
 * @component
 * @param {PDFPreviewDialogProps} props - Component props
 * @returns {JSX.Element} A dialog containing the PDF preview
 */
const PDFPreviewDialog = ({ open, onClose, pdfUrl, pdfType, isLoading }) => {
  /**
   * Cleanup effect to revoke blob URL when component unmounts or URL changes
   */
  useEffect(() => {
    // Cleanup function to revoke blob URL and prevent memory leaks
    return () => {
      if (pdfUrl) {
        URL.revokeObjectURL(pdfUrl); // Release blob URL from memory
      }
    };
  }, [pdfUrl]); // Re-run when pdfUrl changes

  return (
    <Dialog
      open={open} // Controlled visibility
      onClose={onClose} // Close handler
      maxWidth="md" // Medium maximum width
      fullWidth // Take full width up to maxWidth
      TransitionComponent={Fade} // Fade animation
      PaperProps={{
        sx: {
          height: "75vh", // 75% of viewport height
          width: "1200px", // Fixed width
          maxWidth: "90vw", // Responsive max width
          borderRadius: 3, // Rounded corners
        },
      }}
    >
      {/* Dialog Header */}
      <Box
        sx={{
          p: 2, // Padding
          display: "flex", // Flexbox layout
          justifyContent: "space-between", // Space between title and close button
          alignItems: "center", // Center vertically
          borderBottom: "1px solid #e5e7eb", // Bottom border
          flexShrink: 0, // Prevent shrinking
        }}
      >
        <Typography variant="h6" fontWeight={700} color="#1e293b">
          Preview: {pdfType || "Document"} {/* Dynamic title with fallback */}
        </Typography>
        <IconButton onClick={onClose}>
          {" "}
          {/* Close button */}
          <CloseIcon /> {/* X icon */}
        </IconButton>
      </Box>

      {/* Dialog Content - PDF Viewer */}
      <DialogContent
        sx={{ p: 0, display: "flex", flexDirection: "column", flexGrow: 1 }}
      >
        {isLoading ? (
          // Loading state
          <Box sx={{ p: 4, textAlign: "center" }}>
            <FancyCircularLoader size={80} strokeWidth={8} />{" "}
            {/* Custom loader */}
            <Typography>Generating PDF...</Typography> {/* Loading text */}
          </Box>
        ) : pdfUrl ? (
          // PDF loaded - display in iframe
          <iframe
            src={pdfUrl} // Blob URL for PDF
            style={{
              flexGrow: 1, // Take remaining space
              border: "none", // Remove border
              width: "100%", // Full width
              height: "100%", // Full height
            }}
            title="PDF Preview" // Accessibility title
          />
        ) : (
          // Error state - no PDF URL
          <Box sx={{ p: 4, textAlign: "center" }}>
            <Typography color="error">Failed to load PDF preview.</Typography>{" "}
            {/* Error message */}
          </Box>
        )}
      </DialogContent>
    </Dialog>
  );
};

/**
 * Mock SweetAlert/Utility for uniform error handling.
 * @namespace
 */
const Swal = {
  /**
   * Displays an error alert
   * @param {Object} options - Alert configuration
   * @param {string} options.icon - Icon type (error, success, etc.)
   * @param {string} options.title - Alert title
   * @param {string} options.text - Alert message
   */
  fire: ({ icon, title, text }) => {
    console.error(`${icon} - ${title}: ${text}`); // Log error to console
    // In production, this would show a SweetAlert modal
    // Currently just logging as mock implementation
  },
};

/**
 * Normalized task data structure used internally by components
 * @typedef {Object} NormalizedTask
 * @property {string} id - Task ID
 * @property {string} title - Task title
 * @property {string} employeeId - Employee identifier
 * @property {string} dateOfAppointment - Appointment date
 * @property {string} initiated - Initiation date
 * @property {string} status - Current task status
 * @property {string} priority - Task priority level
 * @property {string} rating - Task rating
 * @property {string} elapsed - Time elapsed
 * @property {string} employee_name - Employee full name
 * @property {string} designation - Employee designation
 * @property {string} department - Employee department
 * @property {string} claim_type - Type of claim
 * @property {string} country - Country for travel
 * @property {string} city_town - City for travel
 * @property {string} visit_from - Visit start date
 * @property {string} visit_to - Visit end date
 * @property {string} duration - Visit duration
 * @property {string} nature_of_visit - Purpose of visit
 * @property {string} order_no - Order reference number
 * @property {string} order_date - Order date
 * @property {string} cover_page_no - Cover page number
 * @property {string} process_id - Process identifier
 * @property {string} task_id - Task identifier
 * @property {string} path - Component path for dynamic loading
 * @property {string} certificate_type - Certificate type for document fetch
 * @property {string} purpose - Purpose for document fetch
 */

/**
 * Props for the TaskDialog component
 * @typedef {Object} TaskDialogProps
 * @property {boolean} open - Controls the visibility of the dialog
 * @property {Function} onClose - Callback to close the dialog
 * @property {Object} task - The task object containing ID, title, status, and related metadata
 * @property {boolean} isLoading - State of the initial data fetch
 * @property {string|null} isError - Error message if task fetching fails
 * @property {string|number} pId - Process ID context for sub-components (Activity)
 * @property {string} token - Auth token for secure API calls within tabs
 */

/**
 * Component mapping for dynamic overview loading
 * @constant
 * @type {Object.<string, Function>}
 */
const componentMap = {
  "/HR-NOC-099": () =>
    import("../Menus/HR-003/HR-NOC-099").then((m) => m.default), // NOC overview component
  "/HR-EUQ-099": () =>
    import("../Menus/HR-004/HR-EUQ-099").then((m) => m.default), // EUQ overview component
  "/HR-CRM-099": () =>
    import("../Menus/HR-006/HR-CRM-099").then((m) => m.default), // CRM overview component
  "/HR-QME-099": () =>
    import("../Menus/HR-007/HR-QME-099").then((m) => m.default), // QME overview component
};

/**
 * TaskDialog is the primary modal for detailed task management.
 *
 * Logic:
 * 1. Resets state (tabs, PDF) when the dialog opens for a new task.
 * 2. Normalizes task data into a `mockTask` object for child tab components.
 * 3. Handles asynchronous PDF generation via `cryptoApi`.
 * 4. Renders a tabbed interface for compartmentalized data (Overview, Docs, etc.).
 *
 * @component
 * @param {TaskDialogProps} props - Component props
 * @returns {JSX.Element} The task dialog component
 *
 * @example
 * <TaskDialog
 *   open={true}
 *   task={{ task_id: 123, status: 'Completed', title: 'Example Task' }}
 *   pId="P_101"
 *   token="eyJhbGc..."
 * />
 * */
const TaskDialog = ({
  open, // Dialog visibility state
  onClose, // Close handler function
  task, // Task data object
  isLoading, // Loading state for initial task fetch
  isError, // Error message if task fetch fails
}) => {
  /** @state {string} activeTab - Currently active tab identifier */
  const [activeTab, setActiveTab] = useState("overview"); // Default to overview tab

  /** @state {boolean} isPdfDialogOpen - Controls PDF preview dialog visibility */
  const [isPdfDialogOpen, setIsPdfDialogOpen] = useState(false); // PDF preview visibility

  /** @state {string|null} pdfUrl - Blob URL for the generated PDF */
  const [pdfUrl, setPdfUrl] = useState(null); // Store PDF blob URL

  /** @state {string|null} pdfType - Type/label of the PDF document */
  const [pdfType, setPdfType] = useState(null); // Store PDF document type

  /** @state {boolean} generating - Loading state for PDF generation */
  const [generating, setGenerating] = useState(false); // PDF generation loading

  /** @state {React.ComponentType|null} OverviewComponent - Dynamically loaded overview component */
  const [OverviewComponent, setOverviewComponent] = useState(null); // Store loaded component

  /** @state {Object} documentPayloadParams - Parameters for document fetch */
  const [documentPayloadParams, setDocumentPayloadParams] = useState({
    taskId: "", // Task identifier
    certificate_type: "", // Type of certificate for document fetch
    purpose: "", // Purpose of document request
    sessionId: "", // Session identifier
    currentActivity: 1, // Current activity index (default 1)
    processId: "", // Process identifier
  });

  // Retrieve cookies for session management
  const sessionId = Cookies.get("session_id"); // Get session ID from cookies
  const jwtToken = Cookies.get("HRToken"); // Get JWT token from cookies

  /**
   * API Configuration for DocumentsTab
   */
  const apiConfig = {
    hostName: HostName2, // Backend host URL
    jwtToken: jwtToken, // JWT authentication token
    token: "HRFGVJISOVp1fncC", // Static API token (hardcoded - consider moving to env)
    encryptPayloadForGo: encryptPayloadForGo, // Encryption function for Go backend
    decryptData: decryptData, // Decryption function
  };

  /**
   * Reset dialog state when opening for a new task
   */
  useEffect(() => {
    if (open) {
      // Reset all dialog states when opening
      setActiveTab("overview"); // Reset to overview tab
      setPdfUrl(null); // Clear PDF URL
      setPdfType(null); // Clear PDF type
      setGenerating(false); // Reset generating state
      setIsPdfDialogOpen(false); // Close PDF dialog

      // Initialize document payload params with task data
      if (task?.task_id) {
        setDocumentPayloadParams({
          taskId: task.task_id, // Set task ID
          certificate_type: "", // Will be updated by callback from overview
          purpose: "", // Will be updated by callback from overview
          sessionId: sessionId, // Set session ID
          currentActivity: 1, // Default activity
          processId: task.process_id || "", // Set process ID if available
        });
      }
    }
  }, [task?.task_id, open, sessionId]); // Dependencies for the effect

  /**
   * Dynamically load the overview component based on the task path
   */
  useEffect(() => {
    const loadOverviewComponent = async () => {
      try {
        if (task?.path) {
          const loader = componentMap[task.path]; // Get loader function for path
          if (loader) {
            const Component = await loader(); // Dynamically import component
            setOverviewComponent(() => Component); // Store loaded component
          }
        }
      } catch (err) {
        console.error("Error loading overview component:", err); // Log error
        setOverviewComponent(null); // Clear component on error
      }
    };

    if (open && task?.task_id) {
      loadOverviewComponent(); // Load component when dialog opens
    }
  }, [open, task?.task_id, task?.path]); // Dependencies for dynamic loading

  /**
   * Handle documents loaded callback
   */
  const handleDocumentsLoaded = (documents) => {
    console.log("Documents loaded in TaskDialog:", documents.length); // Log document count
    // You can perform any additional actions here
  };

  /**
   * Handle document error callback
   */
  const handleDocumentError = (error) => {
    console.error("Document fetch error in TaskDialog:", error); // Log error
    Swal.fire({
      icon: "error",
      title: "Document Error",
      text: error.message || "Failed to fetch documents", // Display error message
    });
  };

  /**
   * Loading state render
   * @returns {JSX.Element} Loading dialog
   */
  if (isLoading || !task) {
    return (
      <Dialog
        open={open} // Controlled visibility
        onClose={onClose} // Close handler
        maxWidth="xs" // Extra small width
        TransitionComponent={Fade} // Fade animation
        PaperProps={{ sx: { borderRadius: 3, p: 4, textAlign: "center" } }} // Styled paper
      >
        <LinearProgress color="primary" sx={{ mb: 2 }} /> {/* Progress bar */}
        <Typography variant="body1" fontWeight={600} color="primary">
          Loading Task Details... {/* Loading message */}
        </Typography>
        {isError && ( // Display error if present
          <Typography variant="body2" color="error" sx={{ mt: 1 }}>
            Error: {isError}
          </Typography>
        )}
      </Dialog>
    );
  }

  /**
   * Normalization layer to ensure child components receive expected data structures.
   * @type {NormalizedTask}
   */
  const mockTask = {
    // Map task properties to normalized structure with fallbacks
    id: task.task_id || "", // Task ID
    title: task.title || "", // Task title
    employeeId: task.employeeId || "", // Employee ID
    dateOfAppointment: task.dateOfAppointment || "", // Appointment date
    initiated: task.initiated || "", // Initiation date
    status: task.status || "", // Task status
    priority: task.priority || "", // Priority level
    rating: task.rating || "", // Rating
    elapsed: task.elapsed || "", // Time elapsed
    employee_name: task.employee_name || task.assignee?.name || "", // Employee name
    designation: task.designation || task.assignee?.role || "", // Designation
    department: task.department || task.assignee?.department || "", // Department
    claim_type: task.claim_type || "", // Claim type
    country: task.country || "", // Country
    city_town: task.city_town || "", // City/Town
    visit_from: task.visit_from || "", // Visit start date
    visit_to: task.visit_to || "", // Visit end date
    duration: task.duration || "", // Visit duration
    nature_of_visit: task.nature_of_visit || "", // Purpose of visit
    order_no: task.order_no || "No.F.Admn.I/PCR/2025/000029", // Order number with default
    order_date: task.order_date || "", // Order date
    cover_page_no: task.cover_page_no || "", // Cover page number
    process_id: task.process_id, // Process ID
    task_id: task.task_id, // Task ID
    path: task.path, // Component path
    certificate_type: task.certificate_type || "", // Certificate type
    purpose: task.purpose || "", // Purpose
  };

  /**
   * Triggers the PDF fetch process and opens the preview dialog.
   *
   * @async
   * @param {string} order_no - Unique order identifier
   * @param {string} templatetype - Identifier for the template to generate ("officecopy", etc)
   * @returns {Promise<void>}
   */
  const handleViewPDF = async (order_no, templatetype) => {
    // Reset PDF states before generating
    setPdfUrl(null); // Clear previous PDF
    setPdfType(null); // Clear previous type
    setGenerating(true); // Set loading state
    setIsPdfDialogOpen(true); // Open PDF dialog (shows loader)

    try {
      if (!order_no) throw new Error("Order number is missing."); // Validate order number
      const url = await fetchPDFDocument(order_no, templatetype); // Fetch PDF blob URL
      setPdfUrl(url); // Store PDF URL
      setPdfType(templatetype === "officecopy" ? "Official Copy" : "User Copy"); // Set document type
    } catch (err) {
      Swal.fire({
        // Show error alert
        icon: "error",
        title: "PDF Error",
        text:
          err.userMessage ||
          err.message ||
          "Failed to load PDF. Check console for details.",
      });
      setIsPdfDialogOpen(false); // Close PDF dialog on error
    } finally {
      setGenerating(false); // Clear loading state
    }
  };

  return (
    <Dialog
      open={open} // Controlled visibility
      onClose={onClose} // Close handler
      maxWidth={false} // No max width constraint
      PaperProps={{
        sx: {
          width: "1300px", // Fixed width
          height: "800px", // Fixed height
          maxWidth: "100vw", // Responsive max width
          maxHeight: "90vh", // Responsive max height
          borderRadius: 3, // Rounded corners
          boxShadow: "0 20px 60px -12px rgba(0, 0, 0, 0.25)", // Deep shadow
          overflow: "hidden", // Hide overflow
          display: "flex", // Flexbox layout
          flexDirection: "column", // Column direction
          background: "white", // White background
        },
      }}
      TransitionComponent={Fade} // Fade animation
      TransitionProps={{ timeout: 400 }} // Animation duration
    >
      {/* Header Section */}
      <Box
        sx={{
          background: "linear-gradient(135deg, #9ECFD4 0%, #70B2B2 100%)", // Teal gradient
          p: 3, // Padding
          position: "relative", // For absolute positioned elements
          overflow: "hidden", // Hide decorative blur
          flexShrink: 0, // Prevent shrinking
        }}
      >
        {/* Decorative blurred circle */}
        <Box
          sx={{
            position: "absolute",
            top: -50, // Position off-screen top
            right: -50, // Position off-screen right
            width: 200, // Width
            height: 200, // Height
            borderRadius: "50%", // Circle
            background: "rgba(255,255,255,0.1)", // Semi-transparent white
            filter: "blur(40px)", // Heavy blur for glow effect
          }}
        />
        <Box sx={{ position: "relative", zIndex: 1 }}>
          {" "}
          {/* Content above decoration */}
          <Box
            sx={{
              display: "flex", // Flexbox
              justifyContent: "space-between", // Space between
              alignItems: "flex-start", // Align top
            }}
          >
            <Box>
              {/* Reference number / Task ID */}
              <Typography
                variant="caption"
                sx={{
                  color: "black",
                  fontWeight: 600,
                  letterSpacing: "1px",
                  fontSize: "0.65rem",
                }}
              >
                {mockTask.order_no ? "Ref No:" : "TASK #"} {/* Dynamic label */}
                {mockTask.order_no || mockTask.id}{" "}
                {/* Display order or task ID */}
              </Typography>
              {/* Task title */}
              <Typography
                variant="h5"
                sx={{
                  color: "black",
                  fontWeight: 800,
                  mt: 0.5,
                  fontSize: "1.4rem",
                }}
              >
                {mockTask.title} {/* Task title */}
              </Typography>
            </Box>
            <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
              {/* Status chip */}
              {getStatusChip(mockTask.status)} {/* Generate status chip */}
              {/* Close button */}
              <IconButton
                onClick={onClose}
                sx={{
                  color: "white", // White icon
                  bgcolor: "rgba(255,255,255,0.2)", // Semi-transparent background
                  width: 36, // Fixed width
                  height: 36, // Fixed height
                  "&:hover": {
                    backgroundColor: "rgba(255,255,255,0.3)", // Lighter on hover
                    transform: "rotate(90deg)", // Rotate animation
                    transition: "all 0.3s", // Smooth transition
                  },
                }}
              >
                <CloseIcon sx={{ fontSize: 20 }} /> {/* X icon */}
              </IconButton>
            </Box>
          </Box>
        </Box>
      </Box>

      {/* Tab Navigation Section */}
      <Box
        sx={{
          backgroundColor: "white", // White background
          borderBottom: "1px solid #e5e7eb", // Light border
          px: 3, // Horizontal padding
          display: "flex", // Flexbox
          justifyContent: "space-between", // Space between tabs and button
          alignItems: "center", // Center vertically
          flexShrink: 0, // Prevent shrinking
        }}
      >
        {/* Tab navigation */}
        <Tabs
          value={activeTab} // Currently active tab
          onChange={(e, v) => setActiveTab(v)} // Tab change handler
          sx={{
            minHeight: 52, // Minimum height
            "& .MuiTabs-indicator": {
              height: 3, // Indicator height
              borderRadius: "3px 3px 0 0", // Rounded top corners
              background: "linear-gradient(90deg, #9ECFD4 0%, #70B2B2 100%)", // Teal gradient
            },
            "& .MuiTab-root": {
              textTransform: "none", // No uppercase
              fontWeight: 600, // Semi-bold
              fontSize: "0.85rem", // Font size
              color: "#6b7280", // Gray color
              minHeight: 52, // Minimum height
              px: 3, // Horizontal padding
              minWidth: "auto", // Auto width
              transition: "all 0.2s", // Smooth hover
              "&.Mui-selected": {
                color: "#016B61", // Selected color - dark teal
                fontWeight: 700, // Bold when selected
              },
              "&:hover": {
                color: "#016B61", // Hover color
                backgroundColor: "rgba(102, 126, 234, 0.04)", // Light background on hover
              },
            },
          }}
        >
          <Tab label="Overview" value="overview" /> {/* Overview tab */}
          <Tab label="Documents" value="documents" /> {/* Documents tab */}
          <Tab label="Activity" value="activity" /> {/* Activity tab */}
        </Tabs>

        {/* Action button stack */}
        <Stack direction="row" spacing={1}>
          {/* Conditional PDF Action Button - only shows for completed tasks with order number and process_id=1 */}
          {mockTask.order_no &&
            mockTask.status === "Completed" &&
            mockTask.process_id === 1 && (
              <Button
                variant="outlined" // Outlined style
                startIcon={generating ? null : <VisibilityIcon />} // Eye icon (hide during loading)
                onClick={() => handleViewPDF(mockTask.order_no, "officecopy")} // PDF handler
                disabled={generating} // Disable while generating
                sx={{
                  color: "#016B61", // Dark teal text
                  borderColor: "#016B61", // Dark teal border
                  "&:hover": {
                    borderColor: "#016B61", // Same border on hover
                    backgroundColor: "rgba(1, 107, 97, 0.05)", // Light teal background on hover
                  },
                  textTransform: "none", // No uppercase
                  fontWeight: 700, // Bold
                  borderRadius: 5, // Pill shape
                  fontSize: "0.7rem", // Small font
                  px: 3, // Horizontal padding
                  py: 1, // Vertical padding
                  transition: "all 0.2s", // Smooth hover
                }}
              >
                {generating ? ( // Show loader during generation
                  <FancyCircularLoader size={20} strokeWidth={3} />
                ) : (
                  "View Office Order" // Button text
                )}
              </Button>
            )}
        </Stack>
      </Box>

      {/* Dynamic Tab Content Area */}
      <DialogContent
        sx={{
          p: 0, // No padding
          backgroundColor: "#f9fafb", // Light gray background
          flexGrow: 1, // Take remaining space
          overflowY: "auto", // Scrollable
          position: "relative", // For absolute positioned decoration
          height: 0, // Force flex behavior
        }}
      >
        {/* Decorative top gradient */}
        <Box
          sx={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: 150, // Height of gradient
            background:
              "linear-gradient(180deg, rgba(102,126,234,0.04) 0%, transparent 100%)", // Subtle gradient
            pointerEvents: "none", // Allow clicking through
          }}
        />

        {/* Overview Tab Content */}
        {activeTab === "overview" && OverviewComponent ? (
          // Render dynamically loaded overview component
          <OverviewComponent
            task={mockTask} // Pass normalized task data
            GlassCard={GlassCard} // Pass GlassCard component for consistent styling
            InfoItem={InfoItem} // Pass InfoItem component for data display
            onCertificateTypesLoaded={(types) => {
              console.log("Certificate types loaded from Overview:", types);
              // Update document payload params when certificate types are loaded from overview
              if (types.certificate_type && types.purpose) {
                setDocumentPayloadParams({
                  taskId: mockTask.task_id, // Task ID
                  certificate_type: types.certificate_type, // Certificate type from overview
                  purpose: types.purpose, // Purpose from overview
                  sessionId: sessionId, // Session ID
                  currentActivity: 1, // Default activity
                  processId: mockTask.process_id || "", // Process ID
                });
              }
            }}
          />
        ) : activeTab === "overview" ? (
          // Fallback loading state for overview
          <Box sx={{ p: 4, textAlign: "center" }}>
            <Typography color="textSecondary">Loading overview...</Typography>{" "}
            {/* Loading message */}
          </Box>
        ) : null}

        {/* Documents Tab Content */}
        {activeTab === "documents" && (
          <DocumentsTab
            GlassCard={GlassCard} // Pass GlassCard for styling
            apiConfig={apiConfig} // API configuration for document fetching
            payloadParams={documentPayloadParams} // Parameters for document fetch
            onDocumentsLoaded={handleDocumentsLoaded} // Callback when documents load
            onError={handleDocumentError} // Error handler
          />
        )}

        {/* Activity Tab Content */}
        {activeTab === "activity" && (
          <ActivityTab
            taskId={mockTask.task_id} // Task ID
            processId={mockTask.process_id} // Process ID
            GlassCard={GlassCard} // Pass GlassCard for styling
          />
        )}
      </DialogContent>

      {/* PDF Preview Modal Integration */}
      <PDFPreviewDialog
        open={isPdfDialogOpen} // Controlled visibility
        onClose={() => setIsPdfDialogOpen(false)} // Close handler
        pdfUrl={pdfUrl} // PDF blob URL
        pdfType={pdfType} // Document type label
        isLoading={generating} // Loading state
      />
    </Dialog>
  );
};

export default TaskDialog; // Export component for use in other modules
