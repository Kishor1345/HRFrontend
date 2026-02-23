/**
 * @fileoverview TaskDialog Component
 * @description
 * A comprehensive modal component for viewing and interacting with detailed task information.
 * Features a tabbed interface (Overview, Documents, Activity, Feedback), PDF preview integration,
 * and dynamic status styling. Built using Material UI (MUI) for a high-fidelity "glassmorphism" design.
 *
 * Includes specialized sub-components for layout (GlassCard), information display (InfoItem),
 * and status indicators (getStatusChip).
 *
 * @author Dinesh Ram
 * @version 1.0
 * @date 11-01-2026
 */

import React, { useState, useEffect } from "react";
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
import {
  Close as CloseIcon,
  Visibility as VisibilityIcon,
  CheckCircle as CheckIcon,
  TrendingUp as TrendingIcon,
  Schedule as ScheduleIcon,
} from "@mui/icons-material";
import FancyCircularLoader from "src/components/ui/Loader";
import { fetchPDFDocument } from "./HR-TAS-008";
import DocumentsTab from "./HR-TAS-005";
import ActivityTab from "./HR-TAS-009";
import FeedbackTab from "./HR-TAS-006";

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
  <Card
    elevation={0}
    sx={{
      background: gradient
        ? "linear-gradient(135deg, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0.85) 100%)"
        : "rgba(255, 255, 255, 0.95)",
      backdropFilter: "blur(20px)",
      borderRadius: 3,
      border: "1px solid rgba(255,255,255,0.3)",
      boxShadow: "0 4px 20px rgba(0,0,0,0.06)",
      overflow: "hidden",
      ...sx,
    }}
  >
    {children}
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
  <Box sx={{ mb: 2 }}>
    <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1 }}>
      {Icon && <Icon sx={{ fontSize: 14, color: "#667eea", opacity: 0.7 }} />}
      <Typography
        variant="caption"
        sx={{
          fontWeight: 700,
          textTransform: "uppercase",
          fontSize: "0.6rem",
          letterSpacing: "1px",
          color: "#64748b",
        }}
      >
        {label}
      </Typography>
    </Box>
    {isRating ? (
      <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
        <Rating
          value={Number(value) || 0}
          readOnly
          size="small"
          precision={0.5}
        />
        <Typography variant="body2" sx={{ fontWeight: 700, color: "#1e293b" }}>
          {value}/5
        </Typography>
      </Box>
    ) : (
      <Typography
        variant="body2"
        sx={{
          fontWeight: 600,
          color: "#1e293b",
          fontSize: "0.8rem",
          px: 1.5,
          py: 1,
          backgroundColor: "#f8fafc",
          borderRadius: 1.5,
          border: "1px solid #e2e8f0",
          transition: "all 0.2s",
          "&:hover": { backgroundColor: "#f1f5f9", borderColor: "#cbd5e1" },
        }}
      >
        {value || "N/A"}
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
  Completed: {
    label: "COMPLETED",
    color: "#059669",
    bg: "linear-gradient(135deg, #d1fae5 0%, #a7f3d0 100%)",
    icon: CheckIcon,
  },
  Pending: {
    label: "PENDING",
    color: "#dc2626",
    bg: "linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)",
    icon: ScheduleIcon,
  },
  "On Going": {
    label: "IN PROGRESS",
    color: "#667eea",
    bg: "linear-gradient(135deg, #ddd6fe 0%, #c4b5fd 100%)",
    icon: TrendingIcon,
  },
  "Saved as Draft": {
    label: "DRAFT",
    color: "#64748b",
    bg: "linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%)",
    icon: ScheduleIcon,
  },
};

/**
 * Helper function to generate a styled MUI Chip based on task status.
 *
 * @param {string} status - The status string from task data
 * @returns {JSX.Element} A styled MUI Chip component with appropriate icon and colors
 */
const getStatusChip = (status) => {
  const config = statusConfig[status] || {
    label: status,
    color: "#6b7280",
    bg: "#f3f4f6",
  };
  const StatusIcon = config.icon;
  return (
    <Chip
      icon={
        StatusIcon ? (
          <StatusIcon
            sx={{ fontSize: 14, color: config.color + " !important" }}
          />
        ) : undefined
      }
      label={config.label}
      sx={{
        background: config.bg,
        color: config.color,
        fontSize: "0.6rem",
        fontWeight: 800,
        height: 28,
        borderRadius: 1.5,
        letterSpacing: "0.5px",
        border: "none",
        px: 1,
        boxShadow: "0 2px 6px rgba(0,0,0,0.06)",
        "& .MuiChip-icon": { marginLeft: "6px" },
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
    return () => {
      if (pdfUrl) {
        URL.revokeObjectURL(pdfUrl);
      }
    };
  }, [pdfUrl]);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      TransitionComponent={Fade}
      PaperProps={{
        sx: {
          height: "75vh",
          width: "1200px",
          maxWidth: "90vw",
          borderRadius: 3,
        },
      }}
    >
      <Box
        sx={{
          p: 2,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          borderBottom: "1px solid #e5e7eb",
          flexShrink: 0,
        }}
      >
        <Typography variant="h6" fontWeight={700} color="#1e293b">
          {" "}
          Preview: {pdfType || "Document"}{" "}
        </Typography>
        <IconButton onClick={onClose}>
          {" "}
          <CloseIcon />{" "}
        </IconButton>
      </Box>
      <DialogContent
        sx={{ p: 0, display: "flex", flexDirection: "column", flexGrow: 1 }}
      >
        {isLoading ? (
          <Box sx={{ p: 4, textAlign: "center" }}>
            {" "}
            <FancyCircularLoader size={80} strokeWidth={8} />{" "}
            <Typography>Generating PDF...</Typography>{" "}
          </Box>
        ) : pdfUrl ? (
          <iframe
            src={pdfUrl}
            style={{
              flexGrow: 1,
              border: "none",
              width: "100%",
              height: "100%",
            }}
            title="PDF Preview"
          />
        ) : (
          <Box sx={{ p: 4, textAlign: "center" }}>
            {" "}
            <Typography color="error">
              Failed to load PDF preview.
            </Typography>{" "}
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
    console.error(`${icon} - ${title}: ${text}`);
    alert(`${title}: ${text}`);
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
 */

/**
 * Props for the TaskDialog component
 * @typedef {Object} TaskDialogProps
 * @property {boolean} open - Controls the visibility of the dialog
 * @property {Function} onClose - Callback to close the dialog
 * @property {Object} task - The task object containing ID, title, status, and related metadata
 * @property {boolean} isLoading - State of the initial data fetch
 * @property {string|null} isError - Error message if task fetching fails
 * @property {string|number} pId - Process ID context for sub-components (Activity/Feedback)
 * @property {string} token - Auth token for secure API calls within tabs
 */

/**
 * Component mapping for dynamic overview loading
 * @constant
 * @type {Object.<string, Function>}
 */
const componentMap = {
  "/HR-NOC-099": () =>
    import("../Menus/HR-003/HR-NOC-099").then((m) => m.default),
  "/HR-EUQ-099": () =>
    import("../Menus/HR-004/HR-EUQ-099").then((m) => m.default),
  "/HR-CRM-099": () =>
    import("../Menus/HR-006/HR-CRM-099").then((m) => m.default),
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
 */
const TaskDialog = ({
  open,
  onClose,
  task,
  isLoading,
  isError,
  pId,
  token,
}) => {
  /** @state {string} activeTab - Currently active tab identifier */
  const [activeTab, setActiveTab] = useState("overview");

  /** @state {boolean} isPdfDialogOpen - Controls PDF preview dialog visibility */
  const [isPdfDialogOpen, setIsPdfDialogOpen] = useState(false);

  /** @state {string|null} pdfUrl - Blob URL for the generated PDF */
  const [pdfUrl, setPdfUrl] = useState(null);

  /** @state {string|null} pdfType - Type/label of the PDF document */
  const [pdfType, setPdfType] = useState(null);

  /** @state {boolean} generating - Loading state for PDF generation */
  const [generating, setGenerating] = useState(false);

  /** @state {React.ComponentType|null} OverviewComponent - Dynamically loaded overview component */
  const [OverviewComponent, setOverviewComponent] = useState(null);

  /**
   * Reset dialog state when opening for a new task
   */
  useEffect(() => {
    if (open) {
      setActiveTab("overview");
      setPdfUrl(null);
      setPdfType(null);
      setGenerating(false);
      setIsPdfDialogOpen(false);
    }
  }, [task?.task_id, open]);

  /**
   * Dynamically load the overview component based on the task path
   */
  useEffect(() => {
    const loadOverviewComponent = async () => {
      try {
        if (task?.path) {
          const loader = componentMap[task.path];
          if (loader) {
            const Component = await loader();
            setOverviewComponent(() => Component);
          }
        }
      } catch (err) {
        console.error("Error loading overview component:", err);
        setOverviewComponent(null);
      }
    };

    if (open && task?.task_id) {
      loadOverviewComponent();
    }
  }, [open, task?.task_id, task?.path]);

  /**
   * Loading state render
   * @returns {JSX.Element} Loading dialog
   */
  if (isLoading || !task) {
    return (
      <Dialog
        open={open}
        onClose={onClose}
        maxWidth="xs"
        TransitionComponent={Fade}
        PaperProps={{ sx: { borderRadius: 3, p: 4, textAlign: "center" } }}
      >
        <LinearProgress color="primary" sx={{ mb: 2 }} />
        <Typography variant="body1" fontWeight={600} color="primary">
          Loading Task Details...
        </Typography>
        {isError && (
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
    id: task.task_id || "",
    title: task.title || "",
    employeeId: task.employeeId || "",
    dateOfAppointment: task.dateOfAppointment || "",
    initiated: task.initiated || "",
    status: task.status || "",
    priority: task.priority || "",
    rating: task.rating || "",
    elapsed: task.elapsed || "",
    employee_name: task.employee_name || task.assignee?.name || "",
    designation: task.designation || task.assignee?.role || "",
    department: task.department || task.assignee?.department || "",
    claim_type: task.claim_type || "",
    country: task.country || "",
    city_town: task.city_town || "",
    visit_from: task.visit_from || "",
    visit_to: task.visit_to || "",
    duration: task.duration || "",
    nature_of_visit: task.nature_of_visit || "",
    order_no: task.order_no || "No.F.Admn.I/PCR/2025/000029",
    order_date: task.order_date || "",
    cover_page_no: task.cover_page_no || "",
    process_id: task.process_id,
    task_id: task.task_id,
    path: task.path,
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
    setPdfUrl(null);
    setPdfType(null);
    setGenerating(true);
    setIsPdfDialogOpen(true);

    try {
      if (!order_no) throw new Error("Order number is missing.");
      const url = await fetchPDFDocument(order_no, templatetype);
      setPdfUrl(url);
      setPdfType(templatetype === "officecopy" ? "Official Copy" : "User Copy");
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "PDF Error",
        text:
          err.userMessage ||
          err.message ||
          "Failed to load PDF. Check console for details.",
      });
      setIsPdfDialogOpen(false);
    } finally {
      setGenerating(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth={false}
      PaperProps={{
        sx: {
          width: "1300px",
          height: "800px",
          maxWidth: "100vw",
          maxHeight: "90vh",
          borderRadius: 3,
          boxShadow: "0 20px 60px -12px rgba(0, 0, 0, 0.25)",
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
          background: "white",
        },
      }}
      TransitionComponent={Fade}
      TransitionProps={{ timeout: 400 }}
    >
      {/* Header Section */}
      <Box
        sx={{
          background: "linear-gradient(135deg, #9ECFD4 0%, #70B2B2 100%)",
          p: 3,
          position: "relative",
          overflow: "hidden",
          flexShrink: 0,
        }}
      >
        <Box
          sx={{
            position: "absolute",
            top: -50,
            right: -50,
            width: 200,
            height: 200,
            borderRadius: "50%",
            background: "rgba(255,255,255,0.1)",
            filter: "blur(40px)",
          }}
        />
        <Box sx={{ position: "relative", zIndex: 1 }}>
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
            }}
          >
            <Box>
              <Typography
                variant="caption"
                sx={{
                  color: "black",
                  fontWeight: 600,
                  letterSpacing: "1px",
                  fontSize: "0.65rem",
                }}
              >
                {mockTask.order_no ? "Ref No:" : "TASK #"}
                {mockTask.order_no || mockTask.id}
              </Typography>
              <Typography
                variant="h5"
                sx={{
                  color: "black",
                  fontWeight: 800,
                  mt: 0.5,
                  fontSize: "1.4rem",
                }}
              >
                {mockTask.title}
              </Typography>
            </Box>
            <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
              {getStatusChip(mockTask.status)}
              <IconButton
                onClick={onClose}
                sx={{
                  color: "white",
                  bgcolor: "rgba(255,255,255,0.2)",
                  width: 36,
                  height: 36,
                  "&:hover": {
                    backgroundColor: "rgba(255,255,255,0.3)",
                    transform: "rotate(90deg)",
                    transition: "all 0.3s",
                  },
                }}
              >
                <CloseIcon sx={{ fontSize: 20 }} />
              </IconButton>
            </Box>
          </Box>
        </Box>
      </Box>

      {/* Tab Navigation Section */}
      <Box
        sx={{
          backgroundColor: "white",
          borderBottom: "1px solid #e5e7eb",
          px: 3,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexShrink: 0,
        }}
      >
        <Tabs
          value={activeTab}
          onChange={(e, v) => setActiveTab(v)}
          sx={{
            minHeight: 52,
            "& .MuiTabs-indicator": {
              height: 3,
              borderRadius: "3px 3px 0 0",
              background: "linear-gradient(90deg, #9ECFD4 0%, #70B2B2 100%)",
            },
            "& .MuiTab-root": {
              textTransform: "none",
              fontWeight: 600,
              fontSize: "0.85rem",
              color: "#6b7280",
              minHeight: 52,
              px: 3,
              minWidth: "auto",
              transition: "all 0.2s",
              "&.Mui-selected": {
                color: "#016B61",
                fontWeight: 700,
              },
              "&:hover": {
                color: "#016B61",
                backgroundColor: "rgba(102, 126, 234, 0.04)",
              },
            },
          }}
        >
          <Tab label="Overview" value="overview" />
          <Tab label="Documents" value="documents" />
          <Tab label="Activity" value="activity" />
          <Tab label="Feedback" value="feedback" />
        </Tabs>
        <Stack direction="row" spacing={1}>
          {/* Conditional PDF Action Button */}
          {mockTask.order_no &&
            mockTask.status === "complete" &&
            mockTask.process_id === 1 && (
              <Button
                variant="outlined"
                startIcon={generating ? null : <VisibilityIcon />}
                onClick={() => handleViewPDF(mockTask.order_no, "officecopy")}
                disabled={generating}
                sx={{
                  color: "#016B61",
                  borderColor: "#016B61",
                  "&:hover": {
                    borderColor: "#016B61",
                    backgroundColor: "rgba(1, 107, 97, 0.05)",
                  },
                  textTransform: "none",
                  fontWeight: 700,
                  borderRadius: 5,
                  fontSize: "0.7rem",
                  px: 3,
                  py: 1,
                  transition: "all 0.2s",
                }}
              >
                {generating ? (
                  <FancyCircularLoader size={20} strokeWidth={3} />
                ) : (
                  "View Office Order"
                )}
              </Button>
            )}
        </Stack>
      </Box>

      {/* Dynamic Tab Content Area */}
      <DialogContent
        sx={{
          p: 0,
          backgroundColor: "#f9fafb",
          flexGrow: 1,
          overflowY: "auto",
          position: "relative",
          height: 0,
        }}
      >
        <Box
          sx={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: 150,
            background:
              "linear-gradient(180deg, rgba(102,126,234,0.04) 0%, transparent 100%)",
            pointerEvents: "none",
          }}
        />

        {activeTab === "overview" && OverviewComponent ? (
          <OverviewComponent
            task={mockTask} // ✅ This passes the task object
            GlassCard={GlassCard}
            InfoItem={InfoItem}
          />
        ) : activeTab === "overview" ? (
          <Box sx={{ p: 4, textAlign: "center" }}>
            <Typography color="textSecondary">Loading overview...</Typography>
          </Box>
        ) : null}

        {activeTab === "documents" && <DocumentsTab GlassCard={GlassCard} />}

        {activeTab === "activity" && (
          <ActivityTab
            taskId={mockTask.task_id}
            processId={mockTask.process_id}
            GlassCard={GlassCard}
          />
        )}

        {activeTab === "feedback" && (
          <FeedbackTab
            resetTrigger={task?.task_id}
            GlassCard={GlassCard}
            pId={pId}
            token={token}
            processId={mockTask.process_id}
            taskId={mockTask.task_id}
          />
        )}
      </DialogContent>

      {/* PDF Preview Modal Integration */}
      <PDFPreviewDialog
        open={isPdfDialogOpen}
        onClose={() => setIsPdfDialogOpen(false)}
        pdfUrl={pdfUrl}
        pdfType={pdfType}
        isLoading={generating}
      />
    </Dialog>
  );
};

export default TaskDialog;
