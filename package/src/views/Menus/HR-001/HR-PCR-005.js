/**
 * @file OfficeOrderTable.js
 * @fileoverview
 * @description A React component that displays a table of office orders with filtering, searching, and PDF preview capabilities.
 * Handles fetching encrypted data from APIs, rendering dynamic columns based on filters, and managing form modals for editing.
 * Supports viewing official/user copies of PDFs, template selection, and status updates with confirmation dialogs.
 *
 * @component
 * @module src/views/OfficeOrder/OfficeOrderTable
 * @version 1.0.0
 * @date 26-11-2025
 * @author Susmitha
 * @modifiedby Rakshana
 */

import React, { useState, useEffect, MenuItem } from "react";
import GenericTableGrid from "src/components/ui/TableGrid";
import EmployeeVisitForm from "./HR-PCR-001.js";
import SaveandHold from "src/views/Menus/HR-001/HR-PCR-003.js";
import Cookies from "js-cookie";
import FancyCircularLoader from "src/components/ui/Loader";
import { HostName } from "src/assets/host/Host";
import Swal from "sweetalert2";
import {
  sendEncryptedData,
  decryptData,
  encryptPayloadForGo,
  validateJsonData,
} from "src/components/Encryption/EncryptionKey";
import { Box } from "@mui/material";
import { BackButton } from "src/components/ui/Button.js";

/**
 * OfficeOrderTable component.
 * Renders a responsive table grid for office orders, with options to filter by status, search records,
 * view PDFs, and open forms for editing or continuing saved holds.
 *
 * @param {Object} props - Component props.
 * @param {Function} props.onBack - Callback function to handle navigation back to the dashboard/card view.
 * @param {Object} props.order - Office order metadata object.
 * @param {string} [props.filter=''] - Filter status derived from the clicked card ('saveandhold', 'ongoing', or 'complete').
 * @param {boolean} [props.isSidebarOpen=false] - Flag to indicate if the application sidebar is open (used for layout calculations).
 * @returns {JSX.Element} The rendered table or form/modal UI based on current selection state.
 */
const OfficeOrderTable = ({ onBack, order, filter, isSidebarOpen = false }) => {
  /**
   * Color palette object for consistent theming across the component.
   * Defines primary colors, text variants, and UI states.
   * @type {Object}
   */
  const palette = {
    primary: "#20639B",
    darkBlue: "#173F5F",
    teal: "#3CAEA3",
    yellow: "#F6D55C",
    coral: "#ED553B",
    success: "#3CAEA3",
    warning: "#F6D55C",
    border: "#E2E8F0",
    hover: "#F9FAFB",
    white: "#FFFFFF",
    text: { primary: "#1E293B", secondary: "#64748B" },
  };

  /** 
   * @type {[Array<Object>, React.Dispatch<React.SetStateAction<Array<Object>>>]} 
   * Stores the master list of office order records fetched from the backend.
   */
  const [records, setRecords] = useState([]);

  /** 
   * @type {[Object|null, React.Dispatch<React.SetStateAction<Object|null>>]} 
   * Stores the specific record object selected for editing or processing.
   */
  const [selectedRecord, setSelectedRecord] = useState(null);

  /** 
   * @type {[boolean, React.Dispatch<React.SetStateAction<boolean>>]} 
   * Boolean flag to show/hide the main circular loader during data fetching.
   */
  const [loading, setLoading] = useState(true);

  /** 
   * @type {[number, React.Dispatch<React.SetStateAction<number>>]} 
   * Numeric value for the circular loader progress bar (0-100).
   */
  const [progress, setProgress] = useState(0);

  /** 
   * @type {[Object, React.Dispatch<React.SetStateAction<Object>>]} 
   * Maps record IDs to their respective template dropdown options fetched from the API.
   * Format: { [recordId]: Array<{value, label}> }
   */
  const [dropdownOptions, setDropdownOptions] = useState({});

  /** 
   * @type {[string, React.Dispatch<React.SetStateAction<string>>]} 
   * Captures error messages to display in the UI.
   */
  const [error, setError] = useState("");

  /** 
   * @type {[number, React.Dispatch<React.SetStateAction<number>>]} 
   * Counter used as a dependency to trigger the useEffect hook for re-fetching data.
   */
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  /** 
   * @type {[string|null, React.Dispatch<React.SetStateAction<string|null>>]} 
   * Blob URL generated for the PDF preview iframe.
   */
  const [pdfUrl, setPdfUrl] = useState(null);

  /** 
   * @type {[boolean, React.Dispatch<React.SetStateAction<boolean>>]} 
   * Specifically tracks the loading state of PDF generation/fetching.
   */
  const [generating, setGenerating] = useState(false);

  /** 
   * @type {[string|null, React.Dispatch<React.SetStateAction<string|null>>]} 
   * Label for the PDF being viewed (e.g., 'Official Copy').
   */
  const [pdfType, setPdfType] = useState(null);

  /** 
   * @type {[number, React.Dispatch<React.SetStateAction<number>>]} 
   * Counter to force a re-calculation of the AG Grid/Table layout.
   */
  const [resizeTrigger, setResizeTrigger] = useState(0);

  /** 
   * @type {[string, React.Dispatch<React.SetStateAction<string>>]} 
   * String value from the search input field used to filter local records.
   */
  const [searchTerm, setSearchTerm] = useState("");

  /** @type {string} Session ID retrieved from browser cookies for API validation. */
  const sessionId = Cookies.get("session_id");

  /** @type {string} JWT Token retrieved from browser cookies for Authorization headers. */
  const jwtToken = Cookies.get("HRToken");

  /** 
   * @type {[Object, React.Dispatch<React.SetStateAction<Object>>]} 
   * Tracks loading status of individual dropdowns per row ID to prevent multiple simultaneous requests.
   */
  const [dropdownLoading, setDropdownLoading] = useState({});

  /**
   * Increments the refresh trigger state to force a re-fetch of the office order records.
   * @returns {void}
   */
  const refreshTable = () => {
    setRefreshTrigger((prev) => prev + 1);
  };

  /**
   * Resets PDF states and revokes the Blob URL to free up browser memory.
   * @returns {void}
   */
  const closePdfViewer = () => {
    if (pdfUrl) {
      URL.revokeObjectURL(pdfUrl);
      setPdfUrl(null);
      setPdfType(null);
    }
  };

  /**
   * Effect hook to manage global Escape key listener and body scrolling when PDF modal is open.
   */
  useEffect(() => {
    const closeOnEscape = (e) => {
      if (e.key === "Escape" && pdfUrl) {
        closePdfViewer();
      }
    };

    document.addEventListener("keydown", closeOnEscape);
    if (pdfUrl) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }

    return () => {
      document.removeEventListener("keydown", closeOnEscape);
      document.body.style.overflow = "";
    };
  }, [pdfUrl]);

  /**
   * Effect hook to trigger table resizing whenever records or loading state changes.
   */
  useEffect(() => {
    setResizeTrigger((prev) => prev + 1);
  }, [loading, records.length]);

  /**
   * Converts a Base64 string into a Blob object for PDF display.
   * @param {string} base64 - Encoded string data.
   * @param {string} mimeType - The target MIME type (defaults to 'application/pdf').
   * @returns {Blob} The generated Blob.
   */
  const base64ToBlob = (base64, mimeType) => {
    const byteCharacters = atob(base64);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    return new Blob([byteArray], { type: mimeType });
  };

  /**
   * Async handler to fetch office order history PDFs.
   * Handles multi-format responses (binary PDF or encrypted JSON containing base64).
   * 
   * @param {string} order_no - The unique order reference number.
   * @param {string} templatetype - 'officecopy' or 'usercopy'.
   * @returns {Promise<void>}
   */
  const handleViewPDF = async (order_no, templatetype) => {
    try {
      setGenerating(true);
      setError("");
      setPdfUrl(null);
      setPdfType(null);

      const session_id = Cookies.get("session_id");
      const jwtToken = Cookies.get("HRToken");

      if (!jwtToken) throw new Error("Authentication token missing.");
      if (!order_no) throw new Error("Order number is missing.");
      if (!session_id) throw new Error("Session ID is missing.");

      const payloadToEncrypt = {
        token: "HRFGVJISOVp1fncC",
        templatetype,
        officeorderhistorypdf: order_no,
        P_id: session_id,
      };

      const encryptedPayload = await encryptPayloadForGo(payloadToEncrypt);
      const requestBody = { Data: encryptedPayload };

      const response = await fetch(
        "https://wftest1.iitm.ac.in:7007/OfficeOrder_Historypdf",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${jwtToken}`,
          },
          body: JSON.stringify(requestBody),
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to fetch PDF: ${response.status} ${response.statusText}`);
      }

      const contentType = response.headers.get("content-type");
      let pdfObjectUrl;

      // 1. Direct PDF response handling
      if (contentType && contentType.includes("application/pdf")) {
        const pdfBlob = await response.blob();
        pdfObjectUrl = URL.createObjectURL(pdfBlob);
      }
      // 2. Encrypted JSON response handling
      else if (contentType && contentType.includes("application/json")) {
        const jsonResponse = await response.json();
        if (!jsonResponse.Data) throw new Error("Encrypted response missing 'Data' field.");

        const decryptedText = await decryptData(jsonResponse.Data);
        const cleanedText = decryptedText.replace(/^\uFEFF/, "").trim();

        let pdfBase64;
        try {
          const decryptedJson = JSON.parse(cleanedText);
          if (decryptedJson.Status !== 200) throw new Error(decryptedJson.message || "Server error.");
          pdfBase64 = decryptedJson.pdf_data || decryptedJson.pdf_base64 || decryptedJson.PDF || decryptedJson.pdf;
          if (!pdfBase64) throw new Error("No PDF data found in JSON response.");
        } catch (jsonError) {
          pdfBase64 = cleanedText;
        }

        const cleanedBase64 = pdfBase64.replace(/^data:application\/pdf;base64,/, "");
        if (!cleanedBase64) throw new Error("No PDF data found after decryption.");

        const pdfBlob = base64ToBlob(cleanedBase64, "application/pdf");
        pdfObjectUrl = URL.createObjectURL(pdfBlob);
      }
      // 3. Fallback for mixed types
      else {
        const blob = await response.blob();
        if (blob.type.includes("pdf") || blob.size > 100) {
          pdfObjectUrl = URL.createObjectURL(blob);
        } else {
          throw new Error("Response is not a valid PDF");
        }
      }

      if (!pdfObjectUrl) throw new Error("Failed to generate PDF URL");

      setPdfUrl(pdfObjectUrl);
      setPdfType(templatetype === "officecopy" ? "Official Copy" : "User Copy");
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "PDF Error",
        text: err.message || "Failed to load PDF.",
      });
    } finally {
      setGenerating(false);
    }
  };

  /**
   * Internal CSS object for the PDF viewer modal to ensure isolation of styles.
   * @type {Object}
   */
  const styles = {
    modalOverlay: {
      position: "fixed",
      top: 50,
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
      height: "85%",
      maxWidth: "1200px",
      backgroundColor: palette.white,
      borderRadius: "12px",
      display: "flex",
      flexDirection: "column",
      overflow: "hidden",
      boxShadow: "0 15px 35px rgba(0, 0, 0, 0.5)",
      transform: pdfUrl ? "scale(1)" : "scale(0.9)",
      transition: "transform 0.3s ease-out",
    },
    modalHeader: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      padding: "20px 28px",
      borderBottom: "1px solid #e5e7eb",
    },
    modalTitle: {
      margin: 0,
      fontSize: "18px",
      fontWeight: "600",
    },
    modalActions: {
      display: "flex",
      gap: "10px",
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
    modalBody: {
      flex: 1,
      overflowY: "auto",
      padding: "0",
      background: "#f9fafb",
    },
    iframe: {
      width: "100%",
      height: "100%",
      border: "none",
    },
  };

  /**
   * Sub-component to render the PDF Viewer Modal.
   * Uses an iframe to display the blob URL generated in handleViewPDF.
   */
  const PDFViewerModal = ({ pdfUrl, title, onClose }) => {
    const renderContent = () => (
      <iframe
        src={pdfUrl}
        title={title}
        style={styles.iframe}
        frameBorder="0"
        allowFullScreen
      />
    );

    return (
      <div style={styles.modalOverlay} onClick={onClose}>
        <div style={styles.modalContent} onClick={(e) => e.stopPropagation()}>
          <div style={styles.modalHeader}>
            <h3 style={styles.modalTitle}>Office Order Preview ({title})</h3>
            <div style={styles.modalActions}>
              <button onClick={onClose} style={styles.closeButton}>
                ✕ Close
              </button>
            </div>
          </div>
          <div style={styles.modalBody}>{renderContent()}</div>
        </div>
      </div>
    );
  };

  /**
   * Definition of columns for the GenericTableGrid.
   * Includes custom render functions for complex data layouts (Applicant info, IDs, Status).
   * @type {Array<Object>}
   */
  let columns = [
    {
      key: "id",
      label: "Id",
      width: "80px",
      sortable: true,
      type: "number",
      align: "left",
      render: (item) => (
        <div style={{ fontWeight: "50", color: palette.primary }}>
          {item.id}
        </div>
      ),
    },
    {
      key: "employeeid",
      label: "Emp Id",
      width: "100px",
      sortable: true,
      align: "center",
    },
    {
      key: "coverpageno",
      label: "CoverPageNo",
      width: "180px",
      sortable: true,
      align: "center",
    },
    {
      key: "order_no",
      label: "Reference Num",
      width: "250px",
      sortable: true,
      align: "center",
    },
    {
      key: "applicant",
      label: "Applicant",
      width: "1fr",
      sortable: true,
      align: "left",
      render: (item) => {
        const parts = (item.applicant || "").split(" / ");
        const name = parts[0] || "--";
        const designation = parts[2] || "";
        return (
          <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
            <div style={{ fontWeight: "600" }}>{name}</div>
            {designation && (
              <div style={{ fontSize: "12px", color: palette.text.secondary }}>
                {designation}
              </div>
            )}
          </div>
        );
      },
    },
    { key: "department", label: "Department", width: "1fr", sortable: true, align: "left" },
    { key: "designation", label: "Designation", width: "1fr", sortable: true, align: "left" },
    { key: "claimtype", label: "ClaimType", width: "1fr", sortable: true, align: "left" },
    { key: "status", label: "Status", width: "100px", sortable: true, align: "center" },
  ];

  /**
   * Async function to fetch dropdown options for a specific row/visit.
   * Invoked when the 'Template Type' dropdown receives focus.
   * 
   * @param {Object} item - The current record item from the table.
   * @returns {Promise<void>}
   */
  const fetchDropdownValues = async (item) => {
    try {
      setDropdownLoading(prev => ({ ...prev, [item.id]: true }));
      const body = {
        employeeid: item.employeeid,
        coverpageno: item.coverpageno,
        token: "HRFGVJISOVp1fncC",
        session_id: sessionId,
      };

      const encryptedPayload = await encryptPayloadForGo(body);
      const resp = await fetch(`${HostName}/OfficeOrder_DropdownValuesHandler`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ Data: encryptedPayload }),
      });

      const encData = await resp.json();
      const decrypted = await decryptData(encData.Data ?? encData.data);
      const parsed = validateJsonData(decrypted) ? decrypted : {};

      const dropdownRecords = parsed?.Data?.Records || parsed?.data?.Records || [];

      const options = dropdownRecords.map((rec) => ({
        Id: rec.Id || rec.id,
        value: rec.dropdown_value || rec.dropdownValue || rec.value,
        label: rec.dropdown_value || rec.dropdownValue || rec.value,
      }));

      setDropdownOptions((prev) => ({ ...prev, [item.id]: options }));
    } catch (err) {
      setDropdownOptions((prev) => ({ ...prev, [item.id]: [] }));
    } finally {
      setDropdownLoading(prev => ({ ...prev, [item.id]: false }));
    }
  };

  /**
   * Logic to inject conditional columns based on the current active filter.
   * If 'ongoing': Shows who the task is pending with.
   * Otherwise: Shows a template selection dropdown.
   */
  if (filter === "ongoing") {
    columns.push({
      key: "pendingwith",
      label: "Pending",
      width: "120px",
      sortable: true,
      align: "center",
      render: (item) => (item.assignedto && String(item.assignedto).trim().length > 0 ? item.assignedto : "--"),
    });
  } else {
    columns.push({
      key: "templateType",
      label: "Template Type",
      width: "180px",
      sortable: true,
      align: "left",
      render: (item) => (
        <select
          value={item.templateType || ""}
          onChange={(e) => handleTemplateChange(item.id, e.target.value)}
          onFocus={async () => {
            if (!dropdownLoading[item.id] && (!dropdownOptions[item.id] || dropdownOptions[item.id].length === 0)) {
              await fetchDropdownValues(item);
            }
          }}
          onClick={(e) => e.stopPropagation()}
          disabled={dropdownLoading[item.id]}
          style={{
            width: "100%",
            padding: "6px",
            borderRadius: "6px",
            border: `1px solid ${palette.border}`,
            fontSize: "13px",
            cursor: dropdownLoading[item.id] ? "progress" : "pointer",
          }}
        >
          <option value="">Select</option>
          {dropdownLoading[item.id] && <option value="" disabled>Loading Templates...</option>}
          {(dropdownOptions[item.id] || []).map((opt, idx) => (
            <option key={idx} value={opt.value}>{opt.label}</option>
          ))}
        </select>
      ),
    });
  }

  /**
   * Adds 'Generated Template' action buttons to the table for completed orders.
   * These buttons trigger PDF generation for Official/User copies.
   */
  columns.push({
    key: "generatedtemplate",
    label: "Generated Template",
    width: "160px",
    sortable: false,
    align: "center",
    render: (item) => {
      if (filter === "complete") {
        return (
          <div style={{ display: "flex", justifyContent: "center", gap: "15px", alignItems: "center" }}>
            <button
              onClick={(e) => { e.stopPropagation(); handleViewPDF(item.order_no, "officecopy"); }}
              style={{
                backgroundColor: palette.primary,
                color: palette.white,
                border: `1px solid ${palette.primary}`,
                borderRadius: "6px",
                cursor: generating ? "wait" : "pointer",
                padding: "6px 10px",
                fontSize: "14px",
                fontWeight: "600",
                opacity: generating ? 0.6 : 1,
              }}
              title="View Office Order Copy"
              disabled={generating}
            >📜</button>
            <button
              onClick={(e) => { e.stopPropagation(); handleViewPDF(item.order_no, "usercopy"); }}
              style={{
                backgroundColor: palette.teal,
                color: palette.white,
                border: `1px solid ${palette.teal}`,
                borderRadius: "6px",
                cursor: generating ? "wait" : "pointer",
                padding: "6px 10px",
                fontSize: "14px",
                fontWeight: "600",
                opacity: generating ? 0.6 : 1,
              }}
              title="View User Copy"
              disabled={generating}
            >📄</button>
          </div>
        );
      }
      return "--";
    },
  });

  /**
   * Local filtering logic: computes a subset of records based on the text entered in the search bar.
   */
  const filteredRecords = records.filter((record) =>
    Object.values(record).some((value) =>
      value?.toString().toLowerCase().includes(searchTerm.toLowerCase())
    )
  );

  /**
   * Main Effect Hook to fetch table records.
   * Depending on whether the filter is a Task status or a general visit, it hits different endpoints.
   */
  useEffect(() => {
    const fetchOfficeOrderDetails = async () => {
      if (!jwtToken) return;
      setLoading(true);
      setProgress(0);

      try {
        const isTaskFilter = ["saveandhold", "ongoing", "complete"].includes(filter);
        const apiEndpoint = isTaskFilter ? "/OfficeOrder_taskvisitdetails" : "/OfficeOrder_visitdetails";

        const body = isTaskFilter
          ? { token: "HRFGVJISOVp1fncC", session_id: sessionId, status: filter }
          : { token: "HRFGVJISOVp1fncC", session_id: sessionId };

        const encryptedPayload = await encryptPayloadForGo(body);
        const response = await fetch(`${HostName}${apiEndpoint}`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${jwtToken}`,
          },
          body: JSON.stringify({ Data: encryptedPayload }),
        });

        if (!response.ok) throw new Error(`Server error: ${response.status}`);

        const result = await response.json();
        const decrypted = await decryptData(result.Data ?? result.data);
        const parsed = validateJsonData(decrypted) ? decrypted : {};
        const rawRecords = parsed?.Data?.Records ?? [];

        // Data transformation for UI consistency
        const formattedRecords = rawRecords.map((item, idx) => ({
          id: item.visit_id || `${idx + 1}`,
          employeeid: item.employee_id || item.employeeid || "--",
          coverpageno: item.cover_page_no || item.coverpageno || "--",
          order_no: item.order_no || "--",
          applicant: item.employee_name || item.facultyname || item.facultydetails || "--",
          designation: item.designation || "--",
          department: item.department || "--",
          destination: `${item.citytown || item.city_town || ""}, ${item.country || ""}`,
          status: filter === "complete" ? "Completed" : item.status_description || item.status || "New",
          claimtype: item.claim_type || item.claimtype || "",
          visitfrom: item.visit_from || item.visitfrom,
          visitto: item.visit_to || item.visitto,
          natureOfvisit: item.nature_of_visit || item.natureofparticipation_value || "--",
          country: item.country,
          city: item.citytown || item.city_town,
          assignedto: item.assigned_role || item.assign_to || item.assignedto || item.pending_with || "--",
          signingauthority: item.to_column,
          processtype: item.process_type || item.processtype,
          task_id: item.task_id || null,
          process_id: item.process_id || item.processid || 1,
        }));

        setRecords(formattedRecords);
        setProgress(100);
      } catch (error) {
        setRecords([]);
        setProgress(50);
      } finally {
        setLoading(false);
      }
    };

    fetchOfficeOrderDetails();
  }, [jwtToken, sessionId, filter, refreshTrigger]);

  /**
   * Change handler for the Template Type select input.
   * If a user selects 'Create New' (ID 2) from Save & Hold, triggers a deletion confirmation.
   * 
   * @param {string|number} id - Record ID.
   * @param {string} value - Selected template value.
   */
  const handleTemplateChange = (id, value) => {
    const record = records.find((r) => r.id === id);
    const selectedOption = dropdownOptions[id]?.find((opt) => opt.value === value);

    if (filter === "saveandhold" && selectedOption?.Id === "2" && value) {
      Swal.fire({
        title: "Are you sure?",
        text: "The existing data will be deleted. Do you want to proceed?",
        icon: "warning",
        showCancelButton: true,
        confirmButtonColor: "#ED553B",
        confirmButtonText: "Yes, Delete",
      }).then((result) => {
        if (result.isConfirmed) handleConfirmYes(id, value, record);
        else handleConfirmNo(id, record);
      });
      return;
    }

    setRecords((prev) => prev.map((rec) => (rec.id === id ? { ...rec, templateType: value } : rec)));

    if (value) {
      let processtype;
      const lowerValue = value.toLowerCase();
      if (lowerValue.includes("amendment")) processtype = "Amendment";
      else if (lowerValue.includes("cancellation")) processtype = "Cancellation";

      setSelectedRecord({ ...record, templateType: value, processtype: processtype });
    }
  };

  /**
   * Action for confirming deletion of saved data.
   * Updates task status to 'Deleted' and refreshes UI.
   */
  const handleConfirmYes = async (id, value, record) => {
    try {
      setLoading(true);
      const jwtToken = Cookies.get("HRToken");
      const sessionId = Cookies.get("session_id");

      const statusPayload = { statusdescription: "Deleted", token: "HRFGVJISOVp1fncC", session_id: sessionId };
      const statusResponse = await sendEncryptedData("/Statusmasternew", statusPayload);
      const decryptedStatus = await decryptData(statusResponse.Data ?? statusResponse.data);
      const validStatusData = validateJsonData(decryptedStatus);
      const deletedStatusId = validStatusData?.Data?.Records?.[0]?.statusid ?? 1;

      const updatePayload = {
        token: "HRFGVJISOVp1fncC",
        session_id: sessionId,
        p_coverpageno: record.coverpageno,
        p_employeeid: record.employeeid,
        p_taskstatusid: String(deletedStatusId),
        p_updatedby: "DELETEBYUSER",
        p_updatedon: new Date().toISOString(),
      };

      await sendEncryptedData("/OfficeOrder_statusupdate", updatePayload);
      Swal.fire({ icon: "success", title: "Deleted!", timer: 100, showConfirmButton: false });
      refreshTable();
      setTimeout(() => { setSelectedRecord({ ...record, templateType: value }); }, 100);
    } catch (error) {
      Swal.fire("Error", "Something went wrong!", "error");
    } finally {
      setLoading(false);
    }
  };

  /**
   * Resets the template selection if the user cancels deletion.
   */
  const handleConfirmNo = (id, record) => {
    setRecords((prev) => prev.map((rec) => (rec.id === id ? { ...rec, templateType: "Continue Editing" } : rec)));
    setSelectedRecord({ ...record, templateType: "Continue Editing" });
  };

  /**
   * Callback to close child forms (VisitForm or SaveHold).
   * @param {boolean} shouldRefresh - If true, re-fetches table data.
   */
  const handleCloseForm = (shouldRefresh) => {
    setRecords((prev) => prev.map((rec) => (rec.id === selectedRecord?.id ? { ...rec, templateType: "" } : rec)));
    if (shouldRefresh === true) refreshTable();
    setSelectedRecord(null);
  };

  return (
    <Box sx={{ width: "100%", display: "flex", flexDirection: "column" }}>
      {/* PDF Modal Layer */}
      {pdfUrl && <PDFViewerModal pdfUrl={pdfUrl} title={pdfType} onClose={closePdfViewer} />}

      {/* Conditional Rendering: Loader vs Forms vs Table */}
      {loading ? (
        <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "400px" }}>
          <FancyCircularLoader progress={progress} size={80} strokeWidth={8} />
        </div>
      ) : selectedRecord ? (
        // Form View
        selectedRecord.templateType === "Continue Editing" ? (
          <SaveandHold record={selectedRecord} onClose={handleCloseForm} onSuccess={refreshTable} />
        ) : (
          <EmployeeVisitForm record={selectedRecord} onClose={handleCloseForm} onSuccess={refreshTable} />
        )
      ) : (
        // Main Table View
        <Box sx={{ width: "100%", display: "flex", flexDirection: "column", maxWidth: "100%" }}>
          <div style={{ marginBottom: "20px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <BackButton onClick={onBack}><span>Back</span></BackButton>
            <input
              type="text"
              placeholder="Search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ padding: "10px 15px", borderRadius: "8px", border: `1px solid ${palette.border}`, width: "300px" }}
            />
          </div>

          <GenericTableGrid
            data={filteredRecords}
            columns={columns}
            palette={palette}
            externalResizeTrigger={resizeTrigger}
            isSidebarOpen={isSidebarOpen}
            emptyStateConfig={{ icon: "📭", message: "No Records Found" }}
          />
        </Box>
      )}
    </Box>
  );
};

export default OfficeOrderTable;