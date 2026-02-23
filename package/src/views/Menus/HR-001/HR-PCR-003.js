/**
 * @file SaveandHold.js
 * @fileoverview 
 * This component manages the "Save and Hold" functionality for Office Orders. 
 * It allows users to retrieve a previously saved draft, modify its contents (Employee Info, 
 * Subject, Body, etc.), and either update the draft, submit it to the next workflow stage, 
 * or delete it.
 * 
 * Key functionalities:
 * - Decrypting and populating draft data.
 * - Dynamic fetching of CC Roles based on the selected employee.
 * - Workflow state management (Draft -> Ongoing/Deleted).
 * - Encrypted communication with the Go backend.
 * 
 * @module SaveandHold
 * @author Rakshana
 * @date 01/11/2025
 * @version 1.0.0
 * @modifiedby Rovita
 * @modifiedon 21-11-2025
 */

import React, { useState, useEffect, useCallback, useMemo } from "react";
import Cookies from "js-cookie";
import TextField from "@mui/material/TextField";
import OfficeOrderPreview from "src/components/Process/PdfPreview.js";
import Alerts from "src/components/ui/Alerts.js";
import TextEdit from "./HR-PCR-006";
import Swal from "sweetalert2";
import { HostName } from "src/assets/host/Host";

import DropdownWithCheckboxes from "src/components/ui/DropdownWithCheckBox";
import Dropdown from "src/components/ui/Dropdown";
import FormSection from "src/components/ui/TopColorCard.js";
import { BackButton } from "src/components/ui/Button.js";
import RemarksAndActions from "src/components/Process/RemarksAndActions";
import {
  sendEncryptedData,
  decryptData,
  encryptPayloadForGo,
  validateJsonData,
} from "src/components/Encryption/EncryptionKey";
import HeaderSection from "src/components/Process/HeaderSection";
import { Typography, Box } from "@mui/material";
import EmployeeEfilePopup from "src/views/Menus/HR-010/HR-EFL-003";

/** @constant {string} CC_ROLES_ENDPOINT - Endpoint for fetching dynamic CC list roles */
const CC_ROLES_ENDPOINT = "/OfficeOrder_CcRoles";

/**
 * Generic modal for viewing files (PDFs/Images) within an iframe.
 * 
 * @param {Object} props - Component props.
 * @param {string} props.fileUrl - The blob or external URL of the file.
 * @param {string} props.title - Title to display in the header.
 * @param {Function} props.onClose - Callback to close the modal.
 * @param {boolean} props.loading - Loading state of the file content.
 * @returns {JSX.Element} The File Viewer Modal component.
 */
const GenericFileViewerModal = ({ fileUrl, title, onClose, loading }) => {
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
      height: "85%",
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
 * Formats a raw date string into an ISO 8601 timestamp with IST offset.
 * 
 * @param {string} dateStr - Input date string (YYYY-MM-DD).
 * @param {string} [hour="09:00:00"] - Time component.
 * @returns {string|null} Formatted timestamp (e.g., 2023-11-21T09:00:00+05:30).
 */
const formatTimestamp = (dateStr, hour = "09:00:00") => {
  if (!dateStr || !dateStr.trim()) return null;
  const date = new Date(`${dateStr}T${hour}`);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const [h, m, s] = hour.split(":");
  const isoTime = `${h}:${m}:${s}`;

  return `${year}-${month}-${day}T${isoTime}+05:30`;
};

/**
 * Calculates the total inclusive duration between two dates in days.
 * 
 * @param {string} from - Start date.
 * @param {string} to - End date.
 * @returns {number} Count of days.
 */
const calculateDuration = (from, to) => {
  if (!from || !to) return 0;
  const diff = new Date(to) - new Date(from);
  return Math.ceil(diff / (1000 * 60 * 60 * 24)) + 1;
};

/**
 * Generates an HTML block for the "To" address section of the Office Order.
 * 
 * @param {Object} formData - Form state containing employee and dept info.
 * @returns {string} HTML string.
 */
const getToColumnHtml = (formData) => {
  const {
    department = "N/A Department",
    facultyname = "N/A Name",
    employeeid = "N/A",
  } = formData;
  return `<p><strong>To</strong><br>${facultyname} (ID No. ${employeeid})<br>Thro the Head, ${department}</p><p><strong>Sir,</strong></p>`;
};

/**
 * Main SaveandHold Component.
 * 
 * @param {Object} props - Component props.
 * @param {Function} props.onClose - Navigates back to the table (boolean indicates if refresh is needed).
 * @param {Object} props.record - Contains identifying data for the draft (coverpageno, employeeid).
 * @param {Function} [props.onSuccess] - Callback executed on successful submission or deletion.
 */
const SaveandHold = ({ onClose, record, onSuccess }) => {
  /** @type {Object} formData - State for main form fields and workflow metadata */
  const [formData, setFormData] = useState({
    employeeid: "",
    facultyname: "",
    department: "",
    designation: "",
    visitfrom: "",
    visitto: "",
    natureofparticipation_value: "",
    country: "",
    city: "",
    claimtype: "",
    signingAuthority: "",
    toSection: [],
    remarks: "",
    priority: "17", // Standard ID for Normal priority
  });

  /** @type {Object} bodyData - State for the document's Subject, Body, and Reference fields */
  const [bodyData, setBodyData] = useState({
    referenceNo: "",
    referenceDate: "",
    subject: "",
    refsubject: "",
    body: "",
    header: "",
    footer: "",
    template: "",
  });

  /** UI State variables */
  const [showPreview, setShowPreview] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [isSavedSuccessfully, setIsSavedSuccessfully] = useState(false); // Tracks if draft is in sync with server
  const [previewData, setPreviewData] = useState(null);
  const [fileViewerData, setFileViewerData] = useState(null);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [taskId, setTaskId] = useState(null); // Workflow Task ID
  const [processId, setProcessId] = useState(1); // Workflow Process ID
  const [fieldErrors, setFieldErrors] = useState({});
  const [isClosingPreview, setIsClosingPreview] = useState(false); // Prevents state flickering on modal close
  const [isEfilePopupOpen, setIsEfilePopupOpen] = useState(false);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState(null);

  /** CC Roles states */
  const [toSectionOptions, setToSectionOptions] = useState([]);
  const [ccRolesLoading, setCcRolesLoading] = useState(false);

  /** Cookie-based session data */
  const sessionId = Cookies.get("session_id");
  const empId = Cookies.get("EmpId");
  const userRole = Cookies.get("selectedRole");
  const jwtToken = Cookies.get("HRToken");

  /** Static options for the signing authority dropdown */
  const signingOptions = [
    { value: "Assistant Registrar", label: "Assistant Registrar" },
    { value: "Deputy Registrar", label: "Deputy Registrar" },
    { value: "Registrar", label: "Registrar" },
  ];

  /** 
   * Computes the current selection object for the Signing Authority dropdown based on state.
   */
  const signingValue = useMemo(() => {
    if (!formData.signingAuthority || formData.signingAuthority.trim() === "") {
      // Return null/empty if none selected
    }

    const foundOption = signingOptions.find(
      (opt) => opt.value === formData.signingAuthority
    );

    return (
      foundOption || {
        value: formData.signingAuthority,
        label: formData.signingAuthority,
      }
    );
  }, [formData.signingAuthority]);

  /**
   * Updates the signing authority in state and handles validation errors.
   * 
   * @param {Object} selectedOption - The option selected from the dropdown.
   */
  const handleSigningChange = (selectedOption) => {
    if (!selectedOption || selectedOption.value === "") {
      setFormData((prev) => ({ ...prev, signingAuthority: "" }));
      setFieldErrors((prev) => ({
        ...prev,
        signingAuthority: "Signing Authority is required",
      }));
    } else {
      const newValue = selectedOption.value || "";
      setFormData((prev) => ({ ...prev, signingAuthority: newValue }));
      if (fieldErrors.signingAuthority) {
        setFieldErrors((prev) => ({ ...prev, signingAuthority: "" }));
      }
    }
    // Flag form as "dirty" if user changes data
    if (!isInitialLoad && !isClosingPreview) {
      setIsSavedSuccessfully(false);
    }
  };

  /**
   * Formats API date strings to YYYY-MM-DD for standard date inputs.
   */
  const formatDate = (dateValue) => {
    if (!dateValue) return "";
    const date = new Date(dateValue);
    return isNaN(date.getTime()) ? "" : date.toISOString().split("T")[0];
  };

  /**
   * Fetches the dynamic list of roles for the "CC Section" based on the employee ID.
   * 
   * @param {string} Employeeid - Target employee identifier.
   */
  const fetchCcRoles = useCallback(
    async (Employeeid) => {
      if (!sessionId || !Employeeid) {
        return;
      }

      setCcRolesLoading(true);
      try {
        const jwtToken = Cookies.get("HRToken");
        if (!jwtToken) throw new Error("Authentication token missing.");

        const payload = {
          token: "HRFGVJISOVp1fncC",
          P_id: sessionId,
          employee_id: Employeeid,
        };

        const encryptedPayload = await encryptPayloadForGo(payload);

        const response = await fetch(`${HostName}${CC_ROLES_ENDPOINT}`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${jwtToken}`,
          },
          body: JSON.stringify({ Data: encryptedPayload }),
        });

        if (!response.ok) {
          throw new Error(`CC Roles API error: ${response.status}`);
        }

        const encryptedResponse = await response.json();
        const encryptedData = encryptedResponse?.Data ?? encryptedResponse?.data;

        if (!encryptedData) {
          throw new Error("Encrypted Data missing in CC Roles response.");
        }

        const decryptedObj = await decryptData(encryptedData);
        let parsedResponse;

        try {
          parsedResponse =
            typeof decryptedObj === "string"
              ? JSON.parse(decryptedObj)
              : decryptedObj;
        } catch (e) {
          throw new Error("Failed to parse CC roles response");
        }

        const records = parsedResponse?.Data?.Records || [];

        // Format for Checkbox Dropdown
        const transformedOptions = records.map((record) => ({
          value: record.role_name,
          label: record.role_name,
        }));

        setToSectionOptions(transformedOptions);
      } catch (err) {
        Swal.fire({
          title: "Warning",
          text: "Could not fetch To Section options.",
          icon: "warning",
          timer: 3000,
          showConfirmButton: false,
        });
        setToSectionOptions([]);
      } finally {
        setCcRolesLoading(false);
      }
    },
    [sessionId]
  );

  /** Helper to get Employee ID for e-File purposes */
  const getEmployeeIdFromContext = () => {
    return formData.employeeid || "";
  };

  /** Opens the e-File Popup for the selected employee */
  const handleEFile = () => {
    const currentEmployeeId =
      formData.employeeid ||
      selectedEmployeeId ||
      getEmployeeIdFromContext();

    setSelectedEmployeeId(currentEmployeeId);
    setIsEfilePopupOpen(true);
  };

  /** Closes the e-File Popup */
  const handleCloseEfilePopup = () => {
    setIsEfilePopupOpen(false);
    setSelectedEmployeeId("");
  };

  /**
   * Retrieves the latest Task ID and Process ID for the current record.
   * Required for workflow operations like Preview or Submit.
   */
  const fetchTaskDetails = useCallback(
    async (coverpageno, employeeid) => {
      if (!sessionId || !coverpageno || !employeeid) {
        return { taskId: null, processId: 1 };
      }

      try {
        const jwtToken = Cookies.get("HRToken");
        if (!jwtToken) throw new Error("Authentication token missing.");

        const taskDetailsPayload = {
          P_id: sessionId,
          coverpageno,
          employeeid,
          token: "HRFGVJISOVp1fncC",
        };

        const encryptedPayload = await encryptPayloadForGo(taskDetailsPayload);

        const response = await fetch(
          `${HostName}/OfficeOrder_taskvisitdetails`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${jwtToken}`,
            },
            body: JSON.stringify({ Data: encryptedPayload }),
          }
        );

        if (!response.ok) {
          throw new Error(`Task Details API error: ${response.status}`);
        }

        const encryptedResponse = await response.json();
        const encryptedData =
          encryptedResponse?.Data ?? encryptedResponse?.data;
        if (!encryptedData)
          throw new Error("Encrypted Data missing in TaskDetails response.");

        const decryptedObj = await decryptData(encryptedData);
        let parsedResponse;
        try {
          parsedResponse =
            typeof decryptedObj === "string"
              ? JSON.parse(decryptedObj)
              : decryptedObj;
        } catch (e) {
          throw new Error("Failed to parse task details response");
        }

        const responseData =
          parsedResponse?.Data?.Records?.[0] || parsedResponse;
        const fetchedProcessId = responseData?.process_id || 1;
        const fetchedTaskId = responseData?.task_id;

        if (fetchedTaskId) {
          setTaskId(fetchedTaskId);
        }
        if (fetchedProcessId) {
          setProcessId(fetchedProcessId);
        }

        return {
          taskId: fetchedTaskId || null,
          processId: fetchedProcessId || 1,
        };
      } catch (err) {
        return { taskId: null, processId: 1 };
      }
    },
    [sessionId, jwtToken]
  );

  /**
   * Initial data fetcher for populating the draft form. 
   * Fetches visit details, signature metadata, and CC roles.
   */
  const fetchEmployeeDetails = async (coverpageno, employeeid) => {
    setLoading(true);
    setError("");

    try {
      const jwtToken = Cookies.get("HRToken");
      const sessionId = Cookies.get("session_id");

      if (!jwtToken) throw new Error("Authentication token missing.");
      if (!employeeid) throw new Error("Employee ID missing.");
      if (!coverpageno) throw new Error("Cover page number missing.");

      const requestBody = {
        employeeid,
        coverpageno,
        token: "HRFGVJISOVp1fncC",
        session_id: sessionId,
      };
      const encryptedPayload = await encryptPayloadForGo(requestBody);
      const apiUrl = `${HostName}/OfficeOrder_taskvisitdetails`;
      const response = await fetch(apiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ Data: encryptedPayload }),
      });

      if (!response.ok)
        throw new Error(`Failed to fetch data: ${response.status}`);
      const encryptedData = await response.json();
      const encryptedResponse = encryptedData?.Data ?? encryptedData?.data;
      if (!encryptedResponse)
        throw new Error("Encrypted Data missing in response");

      const decryptedString = await decryptData(encryptedResponse);
      const parsedData = validateJsonData(decryptedString)
        ? decryptedString
        : JSON.parse(decryptedString);

      const records = parsedData?.Records ?? parsedData?.Data?.Records ?? [];
      if (!records.length) throw new Error("No records found");

      const record = records[0];
      const rawCcList = record.cc_to || "";
      const ccSectionsArray = rawCcList
        ? rawCcList
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
        : [];

      let signingAuthorityValue = "";

      // Logic to parse the HTML-based signature back into a dropdown-compatible value
      if (record.signature_html) {
        const signatureText = record.signature_html
          .replace(/<[^>]*>/g, "")
          .trim();

        const matchedOption = signingOptions.find(
          (opt) => opt.label.toLowerCase() === signatureText.toLowerCase()
        );

        if (matchedOption) {
          signingAuthorityValue = matchedOption.value;
        } else {
          signingAuthorityValue = signatureText;
        }
      }

      const fetchedPriority = record.task_priority || record.priority;

      // Set Form State
      setFormData({
        employeeid: record.employee_id || "",
        facultyname: record.employee_name || "",
        department: record.department || "",
        designation: record.designation || "",
        visitfrom: formatDate(record.visit_from),
        visitto: formatDate(record.visit_to),
        natureofparticipation_value: record.nature_of_visit || "",
        country: record.country || "",
        city: record.city_town || "",
        claimtype: record.claim_type || "",
        signingAuthority: signingAuthorityValue,
        toSection: ccSectionsArray,
        remarks: record.remarks || "",
        priority: String(fetchedPriority || "17"),
      });

      // Set Document Body State
      setBodyData({
        referenceNo: record.order_no || "",
        referenceDate: formatDate(record.order_date),
        subject: record.subject || "",
        refsubject: record.reference || "",
        body: record.body_html || "",
        header: record.header_html || "",
        footer: record.footer_html || "",
        template: record.template_id || "",
      });

      await fetchTaskDetails(coverpageno, employeeid);

      setIsSavedSuccessfully(true);
      setIsInitialLoad(false);
    } catch (err) {
      setError(err.message || "Failed to fetch employee data");
    } finally {
      setLoading(false);
    }
  };

  /** Trigger data fetch on mount */
  useEffect(() => {
    const initializeData = async () => {
      if (record?.coverpageno && record?.employeeid) {
        await fetchEmployeeDetails(record.coverpageno, record.employeeid);
      }
    };
    initializeData();
  }, [record]);

  /** Trigger CC Roles fetch when employee ID changes */
  useEffect(() => {
    if (formData.employeeid && formData.employeeid.trim() !== "") {
      fetchCcRoles(formData.employeeid);
    }
  }, [formData.employeeid, fetchCcRoles]);

  /**
   * Central change handler for all input fields. 
   * Marks form as unsaved and updates state.
   */
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    if (!isInitialLoad && !isClosingPreview) {
      setIsSavedSuccessfully(false);
    }

    if (type === "checkbox") {
      setFormData((prev) => {
        const current = Array.isArray(prev.toSection) ? prev.toSection : [];
        const updated = checked
          ? [...current, value]
          : current.filter((v) => v !== value);

        if (!isInitialLoad && !isClosingPreview) {
          setIsSavedSuccessfully(false);
        }

        return { ...prev, toSection: updated };
      });
      if (fieldErrors.toSection) {
        setFieldErrors((prev) => ({ ...prev, toSection: "" }));
      }
    } else if (
      [
        "referenceNo", "referenceDate", "subject", "refsubject",
        "body", "header", "footer", "template",
      ].includes(name)
    ) {
      setBodyData((prev) => ({ ...prev, [name]: value }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
      if (name === "remarks" && fieldErrors.remarks) {
        setFieldErrors((prev) => ({ ...prev, remarks: "" }));
      }
    }
  };

  /**
   * Validates strictly required fields before final workflow submission.
   */
  const validateRequiredFieldsForSubmit = () => {
    const errors = {};

    if (
      !formData.signingAuthority ||
      formData.signingAuthority.trim() === "" ||
      formData.signingAuthority === "Select Signing Authority"
    ) {
      errors.signingAuthority = "Signing Authority is required";
    }

    if (!formData.toSection || formData.toSection.length === 0) {
      errors.toSection = "To Section is required";
    }

    setFieldErrors(errors);

    return Object.keys(errors).length === 0;
  };

  /**
   * Validates baseline requirements for saving as draft. 
   * Ensures dates are logical and mandatory fields are present.
   */
  const validateFormForDraft = () => {
    const missingFields = [];
    const invalidFields = [];

    const requiredFieldsForDraft = {
      natureofparticipation_value: "Nature of Visit",
      visitfrom: "Visit From Date",
      visitto: "Visit To Date",
      country: "Country",
      city: "City/Town",
    };

    for (const [key, label] of Object.entries(requiredFieldsForDraft)) {
      let value = formData[key];

      if (
        value === "" ||
        value === null ||
        value === undefined ||
        (typeof value === "string" && value.trim() === "")
      ) {
        missingFields.push(label);
      }
    }

    if (formData.visitfrom && formData.visitto) {
      const fromDate = new Date(formData.visitfrom);
      const toDate = new Date(formData.visitto);

      if (fromDate > toDate) {
        invalidFields.push(
          "Visit To Date must be equal to or after Visit From Date"
        );
      }
    }

    const errorMessages = [];

    if (missingFields.length > 0) {
      errorMessages.push(`Missing required fields: ${missingFields.join(", ")}`);
    }

    if (invalidFields.length > 0) {
      errorMessages.push(...invalidFields);
    }

    if (errorMessages.length > 0) {
      const message = errorMessages.join(". ");
      setError(message);

      Swal.fire({
        title: "Validation Error",
        html: errorMessages.map((msg) => `• ${msg}`).join("<br>"),
        icon: "warning",
      });

      return false;
    }

    setError("");
    return true;
  };

  /**
   * Generates the request payload for the Go API. 
   * Common for both Update Draft and Submit.
   */
  const createInsertPayload = (typeOfSubmit, taskStatusId, submitterRole) => {
    const selectedOption = signingOptions.find(
      (opt) => opt.value === formData.signingAuthority
    );
    const signatureText = selectedOption
      ? selectedOption.label
      : formData.signingAuthority || "Authority Not Specified";
    const signatureHtml = `<p>${signatureText}</p>`;
    const toColumnValue = getToColumnHtml(formData);
    const now = new Date().toISOString().replace("Z", "+05:30");
    const processId = record?.processid || record?.ProcessId || 1;
    const activitySeqNo =
      typeOfSubmit === "Submit"
        ? 1
        : record?.activityseqno || record?.ActivitySeqNo || 0;

    return {
      token: "HRFGVJISOVp1fncC",
      session_id: sessionId,
      typeofsubmit: typeOfSubmit,
      p_cover_page_no: record?.coverpageno || "",
      p_employee_id: formData.employeeid,
      p_employee_name: formData.facultyname,
      p_department: formData.department,
      p_designation: formData.designation,
      p_visit_from: formatTimestamp(formData.visitfrom, "09:00:00"),
      p_visit_to: formatTimestamp(formData.visitto, "17:00:00"),
      p_duration: calculateDuration(formData.visitfrom, formData.visitto),
      p_nature_of_visit: formData.natureofparticipation_value,
      p_claim_type: formData.claimtype || "",
      p_city_town: formData.city,
      p_country: formData.country,
      p_header_html: bodyData.header || "",
      p_order_no: bodyData.referenceNo || "",
      p_order_date:
        bodyData.referenceDate || new Date().toISOString().split("T")[0],
      p_to_column: toColumnValue,
      p_subject: bodyData.subject || "",
      p_reference: bodyData.refsubject,
      p_body_html: bodyData.body,
      p_signature_html: signatureHtml,
      p_cc_to: Array.isArray(formData.toSection)
        ? formData.toSection.join(",")
        : formData.toSection || "Office copy",
      p_footer_html: bodyData.footer || "",
      p_assign_to: typeOfSubmit === "draft" ? formData.employeeid : "",
      p_assigned_role: "",
      p_task_status_id: taskStatusId,
      p_activity_seq_no: activitySeqNo,
      p_is_task_return: false,
      p_is_task_approved: true,
      p_initiated_by: empId || "admin",
      p_initiated_on: now,
      p_updated_by: empId || "admin",
      p_updated_on: now,
      p_process_id: processId,
      p_remarks: formData.remarks,
      p_email_flag: false,
      p_reject_flag: 0,
      p_user_role: submitterRole || "",
      p_priority: formData.priority || "17",
    };
  };

  /**
   * Encrypted helper to get a status ID from the Status Master based on a description.
   * 
   * @param {string} statusDescription - e.g., "saveandhold", "ongoing", "Deleted".
   */
  const fetchStatusIdByDescription = useCallback(
    async (statusDescription) => {
      try {
        if (!sessionId) throw new Error("Session ID missing");
        const payload = {
          statusdescription: statusDescription,
          token: "HRFGVJISOVp1fncC",
          session_id: sessionId,
        };
        const response = await sendEncryptedData("/Statusmasternew", payload);
        const encryptedData = response.Data ?? response.data;

        if (!encryptedData)
          throw new Error("Encrypted data missing in response");

        const decrypted = await decryptData(encryptedData);
        const parsed = validateJsonData(decrypted)
          ? decrypted
          : JSON.parse(decrypted);

        if (!parsed || !parsed.Data?.Records?.[0]?.statusid) {
          throw new Error("Decrypted status response is invalid or empty");
        }
        return parsed.Data.Records[0].statusid;
      } catch (error) {
        throw error;
      }
    },
    [sessionId]
  );

  /**
   * Submits the form data to be updated as a draft ('draft' status).
   */
  const handleSave = async () => {
    if (!validateFormForDraft()) return;

    setLoading(true);
    setError("");

    try {
      if (!jwtToken) throw new Error("Authentication token missing.");
      const taskStatusId = await fetchStatusIdByDescription("saveandhold");
      const rawPayload = createInsertPayload("draft", taskStatusId, userRole);
      const encryptedPayload = await encryptPayloadForGo(rawPayload);
      const response = await fetch(
        `${HostName}/OfficeOrder_InsertOfficedetails`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${jwtToken}`,
          },
          body: JSON.stringify({ Data: encryptedPayload }),
        }
      );

      if (!response.ok) {
        throw new Error(`Server status: ${response.status}`);
      }

      await fetchTaskDetails(record?.coverpageno, formData.employeeid);
      setIsSavedSuccessfully(true);

      await Swal.fire({
        title: "Saved!",
        text: "Draft updated successfully. Preview is now enabled.",
        icon: "success",
        timer: 3000,
        showConfirmButton: false,
      });
    } catch (err) {
      setError(err.message || "Failed to save as draft");
      setIsSavedSuccessfully(false);
      Swal.fire({ title: "Error", text: err.message, icon: "error" });
    } finally {
      setLoading(false);
    }
  };

  /**
   * Prompts user for confirmation and then updates the task status to "Deleted".
   */
  const handleDelete = async () => {
    const confirmResult = await Swal.fire({
      title: "Are you sure?",
      text: "Do you want to delete the task? This action cannot be undone.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#ED553B",
      confirmButtonText: "Yes, Delete",
    });

    if (!confirmResult.isConfirmed) return;

    try {
      setLoading(true);
      setError("");
      if (!jwtToken) throw new Error("Authentication token missing.");

      const deletedStatusId = await fetchStatusIdByDescription("Deleted");
      const rawPayload = {
        token: "HRFGVJISOVp1fncC",
        session_id: sessionId,
        p_coverpageno: record.coverpageno,
        p_employeeid: record.employeeid,
        p_taskstatusid: String(deletedStatusId),
        p_updatedby: empId || "admin",
        p_updatedon: new Date().toISOString().replace("Z", "+05:30"),
      };

      const encryptedPayload = await encryptPayloadForGo(rawPayload);
      const response = await fetch(`${HostName}/OfficeOrder_statusupdate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ Data: encryptedPayload }),
      });

      if (!response.ok) {
        throw new Error(`Server status: ${response.status}`);
      }

      await Swal.fire({
        title: "Deleted!",
        text: "The task has been marked as deleted successfully.",
        icon: "success",
        timer: 2000,
        showConfirmButton: false,
      });

      onClose?.(true);
      if (onSuccess) onSuccess();
    } catch (err) {
      setError(err.message || "Failed to delete Office Order");
      Swal.fire({ title: "Error", text: err.message, icon: "error" });
    } finally {
      setLoading(false);
    }
  };

  /**
   * Finalizes the draft by submitting it into the main workflow ('ongoing' status).
   * 
   * @param {Event} e - Submit event.
   */
  const handleSubmit = async (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }

    if (!validateRequiredFieldsForSubmit()) {
      const missingFields = [];
      if (fieldErrors.signingAuthority) missingFields.push("Signing Authority");
      if (fieldErrors.toSection) missingFields.push("To Section");
      if (fieldErrors.remarks) missingFields.push("Remarks");

      let errorMessage = `Please fill the following required fields: ${missingFields.join(", ")}`;

      setError(errorMessage);
      Swal.fire({ title: "Required Fields Missing", text: errorMessage, icon: "warning" });
      return;
    }

    try {
      setLoading(true);
      setError("");
      if (!jwtToken) throw new Error("Authentication token missing.");
      if (!empId) throw new Error("Employee ID missing in cookies.");

      const taskStatusId = await fetchStatusIdByDescription("ongoing");
      const rawPayload = createInsertPayload("Submit", taskStatusId, userRole);
      const encryptedPayload = await encryptPayloadForGo(rawPayload);

      const response = await fetch(
        `${HostName}/OfficeOrder_InsertOfficedetails`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${jwtToken}`,
          },
          body: JSON.stringify({ Data: encryptedPayload }),
        }
      );

      if (!response.ok)
        throw new Error(`Server status: ${response.status}`);

      setLoading(false);
      setIsSavedSuccessfully(true);

      await Swal.fire({
        title: "Submitted!",
        text: "The task has been Submitted Successfully.",
        icon: "success",
        timer: 2000,
        showConfirmButton: false,
      });

      onClose?.(true);
      if (onSuccess) onSuccess();
    } catch (err) {
      setError(err.message || "Failed to insert Office Order");
      Swal.fire({ title: "Error", text: err.message, icon: "error" });
    } finally {
      setLoading(false);
    }
  };

  /**
   * Generates a request for a PDF preview using existing Task and Process IDs.
   * Requires form to be saved as draft first.
   */
  const handlePreview = async (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }

    if (!isSavedSuccessfully) {
      setError("Please save as draft before generating a preview.");
      Swal.fire({
        title: "Preview Error",
        text: "Please save as draft before generating a preview.",
        icon: "warning",
      });
      return;
    }

    setLoading(true);
    setError("");

    try {
      let currentTaskId = taskId;
      let currentProcessId = processId || 1;
      const session_id = Cookies.get("session_id");

      if (!currentTaskId) {
        const { taskId: fetchedTaskId, processId: fetchedProcessId } =
          await fetchTaskDetails(record.coverpageno, formData.employeeid);

        if (!fetchedTaskId) {
          throw new Error("Unable to retrieve Task ID. Please save as draft first.");
        } else {
          currentTaskId = fetchedTaskId;
          currentProcessId = fetchedProcessId;
        }
      }

      const payloadToEncrypt = {
        token: "HRFGVJISOVp1fncC",
        task_id: currentTaskId,
        process_id: currentProcessId,
        status: "draft",
        templatetype: "draft",
        P_id: session_id,
      };

      const encryptedPayload = await encryptPayloadForGo(payloadToEncrypt);
      const requestBody = { Data: encryptedPayload };
      setPreviewData({ requestBody });
      setShowPreview(true);
    } catch (err) {
      setError(err.message);
      Swal.fire({ title: "Preview Error", text: err.message, icon: "error" });
    } finally {
      setLoading(false);
    }
  };

  /** Handles the back button click to exit the form */
  const handleBack = () => onClose?.(false);

  /** Closes the PDF viewer and resets state flags safely */
  const handleClosePreview = () => {
    setIsClosingPreview(true);
    setShowPreview(false);
    setPreviewData(null);
    setIsSavedSuccessfully(true);
    setTimeout(() => {
      setIsClosingPreview(false);
    }, 50);
  };

  /** Closes the Resource viewer and revokes object URL to free memory */
  const handleCloseFileViewer = useCallback(() => {
    if (fileViewerData?.url) {
      window.URL.revokeObjectURL(fileViewerData.url);
    }
    setFileViewerData(null);
  }, [fileViewerData]);

  /** Memoized configuration for the Header icon set */
  const headerIconConfig = useMemo(() => ({
    guidelines: true,
    video: true,
    heldoc: true,
    flowchart: true,
  }), []);

  /** Loading screen for initial data retrieval */
  if (loading && isInitialLoad)
    return <div style={loadingStyle}>Loading employee data...</div>;

  /** File Viewer display mode */
  if (fileViewerData?.url) {
    return (
      <GenericFileViewerModal
        fileUrl={fileViewerData.url}
        title={fileViewerData.title}
        onClose={handleCloseFileViewer}
        loading={loading}
      />
    );
  }

  /** PDF Preview display mode */
  if (showPreview && previewData) {
    return (
      <OfficeOrderPreview
        requestBody={previewData.requestBody}
        onBack={handleClosePreview}
      />
    );
  }

  return (
    <div style={cardStyle}>
      {/* Page Header and Back Navigation */}
      <div style={{ position: "relative", marginBottom: "16px" }}>
        <div style={{ position: "absolute", top: "-50px", left: "0", zIndex: 2 }}>
          <BackButton onClick={handleBack} />
        </div>
        <HeaderSection
          processId="1"
          iconConfig={headerIconConfig}
          onEfileClick={handleEFile}
          showEfileButton
        />
      </div>

      <EmployeeEfilePopup
        type="efile"
        open={isEfilePopupOpen}
        onClose={handleCloseEfilePopup}
        employeeId={selectedEmployeeId}
        userRole={userRole}
        sessionId={sessionId}
      />

      {error && <Alerts type="error" variant="outlined" message={error} />}

      <div>
        {/* Section 1: Static Employee Metadata */}
        <FormSection>
          <h3 style={sectionHeadingStyle}>Employee Information</h3>
          <div style={gridRowStyle}>
            <TextField label="Employee ID" name="employeeid" value={formData.employeeid} InputProps={{ readOnly: true }} fullWidth />
            <TextField label="Employee Name" name="facultyname" value={formData.facultyname} InputProps={{ readOnly: true }} fullWidth />
            <TextField label="Department" name="department" value={formData.department} InputProps={{ readOnly: true }} fullWidth />
            <TextField label="Designation" name="designation" value={formData.designation} InputProps={{ readOnly: true }} fullWidth />
          </div>
          <div style={gridRowStyle}>
            <TextField label="Nature of Visit" name="natureofparticipation_value" value={formData.natureofparticipation_value} InputProps={{ readOnly: true }} fullWidth />
            <TextField type="date" label="Visit From" name="visitfrom" value={formData.visitfrom} InputProps={{ readOnly: true }} fullWidth />
            <TextField type="date" label="Visit To" name="visitto" value={formData.visitto} InputProps={{ readOnly: true }} fullWidth />
            <TextField label="Country" name="country" value={formData.country} InputProps={{ readOnly: true }} fullWidth />
          </div>
          <div style={gridRowStyle}>
            <TextField label="City/Town" name="city" value={formData.city} InputProps={{ readOnly: true }} fullWidth />
            <TextField label="Claim Type" name="claimtype" value={formData.claimtype} sx={{ display: "none" }} />
          </div>
        </FormSection>

        {/* Section 2: Editable Office Order Template Data */}
        <FormSection>
          <h3 style={sectionHeadingStyle}>Office Order Details</h3>
          <div style={gridRowTwoColumnStyles}>
            <TextField label="Reference Number" name="referenceNo" value={bodyData.referenceNo} InputProps={{ readOnly: true }} fullWidth />
            <TextField type="date" label="Reference Date" name="referenceDate" value={bodyData.referenceDate} InputProps={{ readOnly: true }} fullWidth />
          </div>
          <div style={gridRowTwoColumnStyles}>
            <TextField label="Subject" name="subject" value={bodyData.subject} InputProps={{ readOnly: true }} fullWidth multiline rows={2} />
            <TextField label="Ref" name="refsubject" value={bodyData.refsubject || ""} InputProps={{ readOnly: true }} fullWidth multiline rows={2} />
          </div>
          <div style={{ marginBottom: "16px" }}>
            <label style={labelStyle}>Body</label>
            <TextEdit
              value={bodyData.body}
              onChange={(value) => {
                setBodyData((prev) => ({ ...prev, body: value }));
                if (!isInitialLoad && !isClosingPreview) setIsSavedSuccessfully(false);
              }}
            />
          </div>
          <div style={gridRowTwoColumnStyles}>
            <Dropdown
              label="Signing Authority *"
              options={signingOptions}
              value={signingValue}
              onChange={handleSigningChange}
              error={!!fieldErrors.signingAuthority}
              helperText={fieldErrors.signingAuthority}
              isClearable={true}
            />
            <DropdownWithCheckboxes
              label="To Section *"
              options={toSectionOptions}
              value={formData.toSection}
              onChange={(selected) => {
                setFormData((prev) => ({ ...prev, toSection: selected }));
                if (!isInitialLoad && !isClosingPreview) setIsSavedSuccessfully(false);
                if (fieldErrors.toSection) setFieldErrors((prev) => ({ ...prev, toSection: "" }));
              }}
              error={!!fieldErrors.toSection}
              helperText={fieldErrors.toSection}
              loading={ccRolesLoading}
              placeholder={ccRolesLoading ? "Loading options..." : "Select options"}
            />
          </div>
        </FormSection>

        {/* Section 3: Workflow Actions and Feedback */}
        <FormSection>
          <h3 style={sectionHeadingStyle}>Remarks and Actions</h3>
          <RemarksAndActions
            remarks={formData.remarks}
            onRemarksChange={(value) => {
              setFormData((prev) => ({ ...prev, remarks: value }));
              if (!isInitialLoad && !isClosingPreview) setIsSavedSuccessfully(false);
              if (fieldErrors.remarks) setFieldErrors((prev) => ({ ...prev, remarks: "" }));
            }}
            remarksError={fieldErrors.remarks}
            priority={formData.priority}
            onPriorityChange={(value) => {
              setFormData((prev) => ({ ...prev, priority: value }));
              if (!isInitialLoad && !isClosingPreview) setIsSavedSuccessfully(false);
            }}
            onSave={handleSave}
            onSubmit={handleSubmit}
            onPreview={handlePreview}
            isSavedSuccessfully={isSavedSuccessfully}
            loading={loading}
            draft={true}
            initiator={true}
            onDelete={handleDelete}
            onCancel={handleBack}
          />
        </FormSection>
      </div>
    </div>
  );
};

/* Internal Styles */
const cardStyle = { width: "100%", maxWidth: "2000px", padding: "32px", borderRadius: "12px", boxShadow: "0 8px 16px rgba(0,0,0,0.1)", backgroundColor: "#fff", marginTop: "20px" };
const sectionHeadingStyle = { marginBottom: "16px", fontSize: "18px", fontWeight: "600", color: "#374151" };
const labelStyle = { display: "block", marginBottom: "6px", fontWeight: "500", color: "#374151" };
const gridRowStyle = { display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "16px", marginBottom: "16px" };
const gridRowTwoColumnStyles = { display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: "16px", marginBottom: "16px", width: "100%" };
const loadingStyle = { display: "flex", justifyContent: "center", alignItems: "center", height: "100vh", fontSize: "18px", color: "#6B7280" };

export default SaveandHold;