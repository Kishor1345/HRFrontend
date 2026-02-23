/**
 * @fileoverview 
 * HeaderSection Component
 * 
 * A high-level UI component that serves as the command center for process-driven pages.
 * It dynamically fetches process details (titles, configurations) and associated 
 * activity resources (PDFs, Videos, Guidelines) using secure, encrypted API calls.
 * 
 * Key Features:
 * - Dynamic Title fetching based on `processId`.
 * - Secure File Viewing: Fetches files as Blobs and generates temporary object URLs.
 * - Resource Management: Handles Guidelines, Videos, Help Docs, and Flowcharts.
 * - Encryption: Integrates with Go-backend encryption/decryption utilities.
 * 
 * @version 6.0.0
 * @author Rakshana
 * @modifiedby Rovita
 * @lastModified 30-12-2025
 */

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import PropTypes from 'prop-types';
import { IconButton, Tooltip, Box, Typography } from '@mui/material';
import { HostName, HostName2 } from "src/assets/host/Host";
import {
  HelpOutline as GuidelinesIcon,
  VideoLibrary as VideoIcon,
  Description as HelDocIcon,
  AccountTree as FlowchartIcon,
  AccountCircle as SendIcon,
} from '@mui/icons-material';
import Cookies from 'js-cookie';
import Swal from 'sweetalert2';
import { encryptPayloadForGo, decryptData } from "src/components/Encryption/EncryptionKey";

// API Endpoints configuration
const HEADER_ENDPOINT = '/ProcessHeader';
const ACTIVITY_RESOURCES_ENDPOINT = "/ActivityResources";
const FILE_DOWNLOAD_ENDPOINT = `${HostName2}/FileDownload`;

/**
 * FileViewerModal - A specialized sub-component for rendering document previews.
 * 
 * @component
 * @param {Object} props
 * @param {string} props.fileUrl - The temporary object URL created from the decrypted file Blob.
 * @param {string} props.title - The display name of the resource.
 * @param {Function} props.onClose - Callback to clear the viewer state and revoke the object URL.
 * @param {boolean} props.loading - Indicates if the file is currently being streamed.
 */
const FileViewerModal = ({ fileUrl, title, onClose, loading }) => {
  const styles = {
    modalOverlay: {
      position: "fixed",
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: "rgba(0, 0, 0, 0.7)",
      zIndex: 1000,
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
      backdropFilter: "blur(3px)",
    },
    modalContent: {
      width: "90%",
      height: "75%",
      maxWidth: "1200px",
      backgroundColor: "#FFFFFF",
      borderRadius: "12px",
      display: "flex",
      flexDirection: "column",
      overflow: "hidden",
      boxShadow: "0 15px 35px rgba(0, 0, 0, 0.5)",
    },
    modalHeader: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      padding: "20px 28px",
      borderBottom: "1px solid #e5e7eb",
      backgroundColor: "#F7F7F7",
    },
    modalTitle: { margin: 0, fontSize: "18px", fontWeight: "600" },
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
    modalBody: {
      flex: 1,
      overflowY: "auto",
      padding: "0",
      background: "#f9fafb",
    },
    iframe: { width: "100%", height: "100%", border: "none" },
  };

  return (
    <div style={styles.modalOverlay} onClick={onClose}>
      <div style={styles.modalContent} onClick={(e) => e.stopPropagation()}>
        <div style={styles.modalHeader}>
          <h3 style={styles.modalTitle}>Activity Resource: {title}</h3>
          <button onClick={onClose} style={styles.closeButton}>
            ✕ Close
          </button>
        </div>
        <div style={styles.modalBody}>
          {loading ? (
            <Typography sx={{ p: 4 }}>Loading file content...</Typography>
          ) : (
            <iframe
              src={fileUrl}
              title={title}
              style={styles.iframe}
              frameBorder="0"
              allowFullScreen
            />
          )}
        </div>
      </div>
    </div>
  );
};

/**
 * HeaderSection - Main Component
 * 
 * Displays the page title, resource action icons (Help, Video, etc.), and the E-File submission button.
 * It manages the lifecycle of process-specific metadata and resources.
 * 
 * @component
 * @example
 * return (
 *   <HeaderSection 
 *     processId="101" 
 *     onEfileClick={() => handleSubmission()} 
 *   />
 * )
 */
const HeaderSection = ({
  processId,
  title: propTitle,
  iconConfig: propIconConfig,
  showEfileButton: propShowEfileButton = true,
  onGuidelinesClick,
  onVideoClick,
  onHelDocClick,
  onFlowchartClick,
  onEfileClick,
  employeeId,
  activityId = 1,
  onResourceLoaded,
  onProcessNameLoaded,
}) => {
  // --- STATE MANAGEMENT ---
  const [hoveredIcon, setHoveredIcon] = useState(null);
  const [efileHovered, setEfileHovered] = useState(false);
  const [headerData, setHeaderData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [resourceLoading, setResourceLoading] = useState(false);
  const [error, setError] = useState(null);
  const [activityResources, setActivityResources] = useState([]);
  const [fileViewerData, setFileViewerData] = useState(null);
  const hasFetchedRef = React.useRef(false);

  /** 
   * Local Icon Configuration: Determines which resource icons are visible.
   * Prioritizes props, otherwise falls back to API-driven values.
   */
  const [iconConfig, setIconConfig] = useState(() => ({
    guidelines: propIconConfig?.guidelines ?? false,
    video: propIconConfig?.video ?? false,
    heldoc: propIconConfig?.heldoc ?? false,
    flowchart: propIconConfig?.flowchart ?? false,
  }));

  const [showEfileButton, setShowEfileButton] = useState(propShowEfileButton);

  // --- UTILITY METHODS ---

  /**
   * Searches the loaded resources for a specific type (e.g., 'Video').
   * @param {string} type - The resource type to look for.
   * @returns {Object|null} The resource object if found.
   */
  const findResource = useCallback(
    (type) => {
      return (
        activityResources.find(
          (res) => res.resource_type?.toLowerCase() === type.toLowerCase()
        ) || null
      );
    },
    [activityResources]
  );

  /**
   * Securely downloads a file from the server.
   * 1. Encrypts the payload with session data.
   * 2. Fetches the file as a Blob using the JWT token.
   * 3. Creates a local URL for the iframe to consume.
   * 
   * @async
   * @param {Object} resource - The resource metadata (file_name, file_path).
   */
  const downloadFileHandler = useCallback(
    async (resource) => {
      setResourceLoading(true);
      setFileViewerData(null);

      let urlToRevoke = null;
      try {
        const sessionId = Cookies.get("session_id");
        const jwtToken = Cookies.get("HRToken");
        
        if (!jwtToken || !sessionId) throw new Error("Authentication credentials missing.");

        const rawPayload = {
          file_name: resource.file_name,
          file_path: resource.file_path,
          token: "HRFGVJISOVp1fncC",
          Session_id: sessionId,
        };

        const encryptedPayload = await encryptPayloadForGo(rawPayload);

        const response = await fetch(FILE_DOWNLOAD_ENDPOINT, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${jwtToken}`,
          },
          body: JSON.stringify({ Data: encryptedPayload }),
        });

        if (!response.ok) throw new Error(`Server responded with ${response.status}`);

        const blob = await response.blob();
        const mimeType = response.headers.get("Content-Type") || "application/octet-stream";
        const finalBlob = new Blob([blob], { type: mimeType });
        urlToRevoke = window.URL.createObjectURL(finalBlob);

        setFileViewerData({
          url: urlToRevoke,
          title: resource.title || resource.file_name,
          type: mimeType,
        });
      } catch (viewError) {
        console.error("Secure File View Error:", viewError);
        Swal.fire({
          title: "View File Failed",
          text: viewError.message,
          icon: "error",
        });
      } finally {
        setResourceLoading(false);
      }
    },
    []
  );

  /**
   * Higher-order function that generates a click handler for resource icons.
   * Handles external prop callbacks OR internal file viewing logic.
   * 
   * @param {string} type - 'guidelines', 'video', 'helpdoc', or 'flowchart'.
   */
  const createResourceHandler = useCallback(
    (type) => () => {
      const resource = findResource(type);
      const externalHandlers = {
        guidelines: onGuidelinesClick,
        video: onVideoClick,
        helpdoc: onHelDocClick,
        flowchart: onFlowchartClick,
      };
      
      // Use parent callback if provided
      if (externalHandlers[type]) {
        externalHandlers[type]();
        return;
      }

      if (!resource) {
        Swal.fire({ title: "No Resource", text: `No '${type}' resource available.`, icon: "info" });
        return;
      }

      if (resource.file_name && resource.file_path) {
        downloadFileHandler(resource);
      } else if (resource.content) {
        Swal.fire({
          title: resource.title || `${type} Content`,
          html: `<div style="max-height: 400px; overflow-y: auto; text-align: left;">${resource.content}</div>`,
          icon: "info",
        });
      }
    },
    [findResource, downloadFileHandler, onGuidelinesClick, onVideoClick, onHelDocClick, onFlowchartClick]
  );

  /**
   * Fetches Activity-specific documents and videos.
   * Data is returned encrypted; this function decrypts and maps it to state.
   * @async
   */
  const fetchActivityResources = useCallback(async () => {
    try {
      const sessionId = Cookies.get("session_id");
      const jwtToken = Cookies.get("HRToken");

      if (!jwtToken || !sessionId || !processId) return;

      const rawPayload = {
        token: "HRFGVJISOVp1fncC",
        P_id: sessionId,
        ProcessId: parseInt(processId, 10),
        ActivityId: parseInt(activityId, 10),
      };
      if (employeeId?.trim()) rawPayload.employeeid = employeeId;

      const encryptedPayload = await encryptPayloadForGo(rawPayload);
      const response = await fetch(`${HostName2}${ACTIVITY_RESOURCES_ENDPOINT}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ Data: encryptedPayload }),
      });

      if (!response.ok) throw new Error("Resource API Error");

      const responseJson = await response.json();
      const decryptedObj = await decryptData(responseJson.Data || responseJson.data);
      
      const parsedData = typeof decryptedObj === "string" ? JSON.parse(decryptedObj) : decryptedObj;
      const records = parsedData?.Data?.Records ?? parsedData?.records ?? [];
      
      setActivityResources(records);
      if (onResourceLoaded) onResourceLoaded(records);

    } catch (err) {
      console.error("Resource Fetch Error:", err);
      setActivityResources([]);
    }
  }, [processId, activityId, employeeId, onResourceLoaded]);

  /**
   * Fetches the Process Name and the configuration (flags) for which icons to show.
   * @async
   */
  const fetchHeaderData = useCallback(async () => {
    const sessionId = Cookies.get("session_id");
    const jwtToken = Cookies.get('HRToken');
    
    if (!sessionId || !processId || !jwtToken) {
      setLoading(false);
      return;
    }

    try {
      const payload = { P_id: sessionId, id: processId, token: 'HRFGVJISOVp1fncC' };
      const encryptedPayload = await encryptPayloadForGo(payload);

      const response = await fetch(`${HostName}${HEADER_ENDPOINT}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ Data: encryptedPayload }),
      });

      const encryptedResponse = await response.json();
      const decryptedObj = await decryptData(encryptedResponse.Data || encryptedResponse.data);
      const parsedResponse = typeof decryptedObj === 'string' ? JSON.parse(decryptedObj) : decryptedObj;

      if (parsedResponse.Status === 200 && parsedResponse.Data?.Records?.length > 0) {
        const data = parsedResponse.Data.Records[0];
        setHeaderData(data);
        if (onProcessNameLoaded) onProcessNameLoaded(data.process_name);

        if (!propIconConfig) {
          setIconConfig({
            guidelines: data.guidelines === 'Yes',
            video: data.video === 'Yes',
            heldoc: data.heldoc === 'Yes',
            flowchart: data.flowchart === 'Yes',
          });
        }
      }
    } catch (err) {
      setError('Failed to load header details');
    } finally {
      setLoading(false);
    }
  }, [processId, propIconConfig, onProcessNameLoaded]);

  /**
   * Orchestrates the initial data loading sequence.
   */
  const fetchAllData = useCallback(async () => {
    setLoading(true);
    await Promise.all([fetchHeaderData(), fetchActivityResources()]);
    setLoading(false);
  }, [fetchHeaderData, fetchActivityResources]);

  // --- LIFECYCLE HOOKS ---

  useEffect(() => {
    if (hasFetchedRef.current) return;
    hasFetchedRef.current = true;
    fetchAllData();
  }, [fetchAllData]);

  useEffect(() => {
    if (propIconConfig) {
      setIconConfig({
        guidelines: propIconConfig.guidelines || false,
        video: propIconConfig.video || false,
        heldoc: propIconConfig.heldoc || false,
        flowchart: propIconConfig.flowchart || false,
      });
    }
  }, [propIconConfig]);

  const handleCloseFileViewer = useCallback(() => {
    if (fileViewerData?.url) window.URL.revokeObjectURL(fileViewerData.url);
    setFileViewerData(null);
  }, [fileViewerData]);

  // --- MEMOIZED RENDER LOGIC ---

  /**
   * Computes the list of action buttons to render based on iconConfig.
   */
  const allIconButtons = useMemo(() => [
    { 
      id: 'guidelines', 
      icon: GuidelinesIcon,
      label: 'Guidelines', 
      onClick: createResourceHandler('guidelines'),
      color: '#8b5cf6',
      apiFlag: iconConfig.guidelines,
    },
    { 
      id: 'video', 
      icon: VideoIcon, 
      label: 'Video Tutorial', 
      onClick: createResourceHandler('video'),
      color: '#ec4899',
      apiFlag: iconConfig.video,
    },
    { 
      id: 'heldoc', 
      icon: HelDocIcon,
      label: 'Help Doc', 
      onClick: createResourceHandler('helpdoc'),
      color: '#06b6d4',
      apiFlag: iconConfig.heldoc,
    },
    { 
      id: 'flowchart', 
      icon: FlowchartIcon, 
      label: 'Process Flow', 
      onClick: createResourceHandler('flowchart'),
      color: '#10b981',
      apiFlag: iconConfig.flowchart,
    },
  ], [iconConfig, createResourceHandler]);

  const visibleIconButtons = useMemo(() => 
    allIconButtons.filter(btn => btn.apiFlag === true),
    [allIconButtons]
  );

  /**
   * Resolves the final display title for the section.
   */
  const generateTitle = () => {
    if (propTitle) return propTitle;
    if (headerData?.process_name) return headerData.process_name;
    if (loading) return 'Loading...';
    return 'Process Details';
  };

  const hasVisibleIcons = visibleIconButtons.length > 0;
  const shouldShowEfileButton = showEfileButton && onEfileClick;
  
  return (
    <>
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '24px 32px',
          marginBottom: '32px',
          borderRadius: '16px',
          background: '#ffffff',
          border: '1px solid #e2e8f0',
          boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
          minHeight: '88px',
        }}
      >
        {/* Title Section */}
        <Box sx={{ flex: 1 }}>
          {loading ? (
            <Typography variant="h5" sx={{ color: '#94a3b8' }}>Loading process details...</Typography>
          ) : error ? (
            <Typography variant="h5" sx={{ color: '#ef4444' }}>{error}</Typography>
          ) : (
            <Typography variant="h5" sx={{ fontWeight: '700', color: '#0f172a' }}>
              {generateTitle()}
            </Typography>
          )}
        </Box>

        {/* Actions Section */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {visibleIconButtons.map((btn) => (
            <Tooltip key={btn.id} title={btn.label} arrow>
              <IconButton
                onClick={btn.onClick}
                onMouseEnter={() => setHoveredIcon(btn.id)}
                onMouseLeave={() => setHoveredIcon(null)}
                sx={{
                  color: hoveredIcon === btn.id ? btn.color : '#64748b',
                  backgroundColor: hoveredIcon === btn.id ? `${btn.color}10` : '#f8fafc',
                  border: `1.5px solid ${hoveredIcon === btn.id ? btn.color : '#e2e8f0'}`,
                  borderRadius: '12px',
                  transition: 'all 0.2s ease',
                }}
              >
                <btn.icon />
              </IconButton>
            </Tooltip>
          ))}

          {hasVisibleIcons && shouldShowEfileButton && (
            <Box sx={{ width: '1px', height: '32px', backgroundColor: '#e2e8f0', margin: '0 8px' }} />
          )}

          {shouldShowEfileButton && (
            <Box
              component="button"
              onClick={onEfileClick}
              onMouseEnter={() => setEfileHovered(true)}
              onMouseLeave={() => setEfileHovered(false)}
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                borderRadius: '12px',
                padding: '10px 20px',
                fontSize: '14px',
                fontWeight: '600',
                background: efileHovered ? '#1d4ed8' : '#2563eb',
                color: '#ffffff',
                border: 'none',
                cursor: 'pointer',
              }}
            >
              <SendIcon sx={{ fontSize: '18px' }} />
              E-File
            </Box>
          )}
        </Box>
      </Box>

      {/* File Viewer Modal */}
      {fileViewerData && (
        <FileViewerModal
          fileUrl={fileViewerData.url}
          title={fileViewerData.title}
          onClose={handleCloseFileViewer}
          loading={resourceLoading}
        />
      )}
    </>
  );
};

HeaderSection.propTypes = {
  /** The unique ID of the process (e.g., "10") */
  processId: PropTypes.string.isRequired,
  /** Callback fired when the process name is successfully fetched from the API */
  onProcessNameLoaded: PropTypes.func,
  /** Optional override for the main header title */
  title: PropTypes.string,
  /** Manual overrides for which action icons should be displayed */
  iconConfig: PropTypes.shape({
    guidelines: PropTypes.bool,
    video: PropTypes.bool,
    heldoc: PropTypes.bool,
    flowchart: PropTypes.bool,
  }),
  /** Visibility toggle for the blue E-File button */
  showEfileButton: PropTypes.bool,
  /** Custom handler for guidelines. If provided, replaces the default file viewer. */
  onGuidelinesClick: PropTypes.func,
  /** Custom handler for video. If provided, replaces the default file viewer. */
  onVideoClick: PropTypes.func,
  /** Custom handler for Help Docs. If provided, replaces the default file viewer. */
  onHelDocClick: PropTypes.func,
  /** Custom handler for Flowcharts. If provided, replaces the default file viewer. */
  onFlowchartClick: PropTypes.func,
  /** Fired when the "E-File" button is clicked. Essential for submission logic. */
  onEfileClick: PropTypes.func,
  /** Current Employee ID for API context */
  employeeId: PropTypes.string,
  /** Current activity step ID (defaults to 1) */
  activityId: PropTypes.number,
  /** Callback fired when the list of resources (files/links) has been loaded */
  onResourceLoaded: PropTypes.func,
};

HeaderSection.defaultProps = {
  showEfileButton: true,
  activityId: 1,
};

export default HeaderSection;