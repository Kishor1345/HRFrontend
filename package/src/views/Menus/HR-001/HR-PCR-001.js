/**
 * @file EmployeeVisitForm.js
 * @fileoverview
 * Main component for managing the Employee Permission Cum Relief (PCR) form.
 * Handles data fetching, encryption/decryption, form validation, draft saving,
 * workflow submission, and PDF preview generation.
 * 
 * @module EmployeeVisitForm
 * @author Rakshana
 * @date 01/11/2025
 * @since 1.0.0
 * @modifiedby Rovita
 * @modifiedon 21-11-2025
 */

import React, { useState, useEffect, useCallback, useMemo } from "react";
import Cookies from "js-cookie";
import TextField from "@mui/material/TextField";
import OfficeOrderPreview from "src/components/Process/PdfPreview.js";
import DropdownWithCheckboxes from "src/components/ui/DropdownWithCheckBox";
import Dropdown from "src/components/ui/Dropdown";
import Alerts from "src/components/ui/Alerts.js";
import TextEdit from "./HR-PCR-006";
import Swal from "sweetalert2";
import { HostName } from "src/assets/host/Host";

import FormSection from "src/components/ui/TopColorCard.js";
import { BackButton } from "src/components/ui/Button.js";
import RemarksAndActions from "src/components/Process/RemarksAndActions";
import {
  decryptData,
  encryptPayloadForGo,
  validateJsonData,
} from "src/components/Encryption/EncryptionKey";
import HeaderSection from "src/components/Process/HeaderSection";
import { Typography } from "@mui/material";
import EmployeeEfilePopup from "src/views/Menus/HR-010/HR-EFL-003";

/** API Endpoints configuration */
const TASK_DETAILS_ENDPOINT = "/OfficeOrder_taskvisitdetails";
const CC_ROLES_ENDPOINT = "/OfficeOrder_CcRoles";

/**
 * Generic modal for viewing external resources or attachments.
 * 
 * @param {object} props - Component props.
 * @param {string} props.fileUrl - URL of the file to display in iframe.
 * @param {string} props.title - Modal header title.
 * @param {function} props.onClose - Closure handler.
 * @param {boolean} props.loading - Loading state flag.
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
 * Strips non-English (non-ASCII) characters from the given text for safety and compatibility.
 * @param {string} text - The input text to process.
 * @returns {string} The processed text with non-ASCII characters removed.
 */
const stripNonEnglish = (text) => {
  if (typeof text !== "string") return text;
  return text.replace(/[^\x00-\x7F]/g, ""); // Basic ASCII filter for safety
};


/**
 * Formats a date string into an ISO timestamp with a specified hour and Indian timezone offset.
 * @param {string} dateStr - The date string in YYYY-MM-DD format.
 * @param {string} [hour="09:00:00"] - The hour in HH:MM:SS format to append.
 * @returns {string|null} The formatted ISO timestamp or null if input is invalid.
 */
const formatTimestamp = (dateStr, hour = "09:00:00") => {
  if (!dateStr || !dateStr.trim()) return null;
  const date = new Date(`${dateStr}T${hour}`);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}T${hour}+05:30`;
};

/**
 * Calculates the duration in days between two dates, inclusive.
 * @param {string} from - The start date string.
 * @param {string} to - The end date string.
 * @returns {number} The calculated duration in days.
 */
const calculateDuration = (from, to) => {
  if (!from || !to) return 0;
  const diff = new Date(to) - new Date(from);
  return Math.ceil(diff / (1000 * 60 * 60 * 24)) + 1;
};

/**
 * Generates HTML for the "To" column based on form data.
 * @param {Object} formData - The form data object containing signing authority and employee details.
 * @returns {string} The formatted HTML string for the "To" column.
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
 * Main functional component for the Employee Visit Form.
 * Handles the lifecycle of an Office Order from creation to submission.
 *
 * @param {object} props - Component props.
 * @param {function} props.onClose - Handler to return to the table view.
 * @param {object} props.record - Data passed from the row click (contains coverpageno, employeeid).
 * @param {function} props.onSuccess - Optional success callback.
 */
const EmployeeVisitForm = ({ onClose, record, onSuccess }) => {
  /** 
   * Main state for employee-specific details and workflow configuration.
   */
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
    priority: "normal",
    leave: "",
  });

  /** 
   * State for the Office Order document content (Template fields).
   */
  const [bodyData, setBodyData] = useState({
    referenceNo: "",
    referenceDate: "",
    subject: "",
    refsubject: "",
    body: "",
    header: "",
    footer: "",
    template: "",
    orderNo: "",
  });

  /** UI and Workflow states */
  const [showPreview, setShowPreview] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [isSavedSuccessfully, setIsSavedSuccessfully] = useState(false);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [previewData, setPreviewData] = useState(null);
  const [previewCoverPageNo, setPreviewCoverPageNo] = useState(null);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState(null);
  const [taskId, setTaskId] = useState(null);
  const [processId, setProcessId] = useState(1);
  const [fileViewerData, setFileViewerData] = useState(null);
  const [isEfilePopupOpen, setIsEfilePopupOpen] = useState(false);
  const [isClosingPreview, setIsClosingPreview] = useState(false);

  /** Validation states */
  const [fieldErrors, setFieldErrors] = useState({});
  const [toSectionOptions, setToSectionOptions] = useState([]);
  const [ccRolesLoading, setCcRolesLoading] = useState(false);

  /** 
   * Helper to safely extract values from the initial record object.
   */
  const getRecordField = (field) =>
    record && record[field] ? record[field] : undefined;

  /** Cookie-based credentials */
  const sessionId = Cookies.get("session_id");
  const empId = Cookies.get("EmpId");
  const userRole = Cookies.get("selectedRole");
  const jwtToken = Cookies.get("HRToken");

  /**
   * Fetches the roles to be used in the "CC to" (To Section) dropdown based on the employee's ID.
   * @type {Function}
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

        // Transform API results for Checkbox Dropdown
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

  /** List of standard signing authorities for the dropdown */
  const baseSigningOptions = useMemo(
    () => [
      { value: "Assistant Registrar", label: "Assistant Registrar" },
      { value: "Deputy Registrar", label: "Deputy Registrar" },
      { value: "Registrar", label: "Registrar" },
    ],
    []
  );

  /** 
   * Memoized logic to find the selected signing authority object for the UI dropdown.
   */
  const signingValue = useMemo(() => {
    if (!formData.signingAuthority || formData.signingAuthority.trim() === "") {
      return null;
    }
    return (
      baseSigningOptions.find(
        (opt) => opt.value === formData.signingAuthority
      ) || {
        value: formData.signingAuthority,
        label: formData.signingAuthority,
      }
    );
  }, [formData.signingAuthority, baseSigningOptions]);

  /** Trigger CC Role fetch whenever employee ID changes */
  useEffect(() => {
    if (formData.employeeid && formData.employeeid.trim() !== "") {
      fetchCcRoles(formData.employeeid);
    }
  }, [formData.employeeid, fetchCcRoles]);

  /**
   * Handles selection changes for Signing Authority.
   * @param {string|object} selectedOption - The selection from dropdown.
   */
  const handleSigningChange = (selectedOption) => {
    let finalValue = selectedOption;
    if (
      typeof selectedOption === "object" &&
      selectedOption !== null &&
      "value" in selectedOption
    ) {
      finalValue = selectedOption.value;
    }

    setFormData((prev) => ({ ...prev, signingAuthority: finalValue }));

    if (!finalValue || finalValue.trim() === "") {
      setFieldErrors((prev) => ({
        ...prev,
        signingAuthority: "Signing Authority is required",
      }));
    } else {
      if (fieldErrors.signingAuthority) {
        setFieldErrors((prev) => ({ ...prev, signingAuthority: "" }));
      }
    }

    if (!isInitialLoad && !isClosingPreview) {
      setIsSavedSuccessfully(false);
    }
  };

  /**
   * Handles multi-select changes for CC Section.
   * @param {string[]} selected - Array of selected roles.
   */
  const handleToSectionChange = (selected) => {
    setFormData((prev) => ({ ...prev, toSection: selected }));

    if (!selected || selected.length === 0) {
      setFieldErrors((prev) => ({
        ...prev,
        toSection: "To Section is required",
      }));
    } else {
      if (fieldErrors.toSection) {
        setFieldErrors((prev) => ({ ...prev, toSection: "" }));
      }
    }

    if (!isInitialLoad && !isClosingPreview) {
      setIsSavedSuccessfully(false);
    }
  };

  /**
   * Constructs the final payload for inserting or updating Office Order details.
   * Logic handles draft vs submission assignments.
   * 
   * @param {string} actionType - 'saveasdraft', 'submit', or 'preview'.
   * @param {number} taskStatusId - Workflow status ID.
   * @param {string} userRole - Current user's role.
   * @returns {object} Encrypted payload ready for Go API.
   */
  const createPayload = (actionType, taskStatusId, userRole) => {
    let assignedRole, typeofsubmit;
    const currentInitiator = empId || "admin";

    if (actionType === "saveasdraft") {
      typeofsubmit = "draft";
      assignedRole = "Reviewer";
    } else if (actionType === "submit") {
      typeofsubmit = "submit";
      assignedRole = "Approver";
    } else if (actionType === "preview") {
      typeofsubmit = "preview";
      assignedRole = "WF_Initiator";
    }

    let toColumnValue = getToColumnHtml(formData);

    let signatureHtml = "";
    if (actionType === "submit" || actionType === "saveasdraft") {
      signatureHtml = formData.signingAuthority;
    }

    const processType = getRecordField("processtype")?.toLowerCase() || "PCR";
    const isAmendment = processType === "amendment";
    const isCancellation = processType === "cancellation";
    let orderType = "PCR";
    if (isAmendment) {
      orderType = "AMENDMENT";
    } else if (isCancellation) {
      orderType = "CANCELLATION";
    }

    const originalOrderNo =
      isAmendment || isCancellation
        ? bodyData.orderNo || ""
        : "";

    let apiPriority = formData.priority;
    if (apiPriority === "normal" || apiPriority === "") {
      apiPriority = "17";
    }

    return {
      token: "HRFGVJISOVp1fncC",
      session_id: sessionId,
      typeofsubmit,
      p_cover_page_no: record?.coverpageno || "",
      p_employee_id: formData.employeeid,
      p_employee_name: formData.facultyname,
      p_department: formData.department,
      p_designation: formData.designation,
      p_visit_from: formatTimestamp(formData.visitfrom, "09:00:00"),
      p_visit_to: formatTimestamp(formData.visitto, "09:00:00"),
      p_duration: calculateDuration(formData.visitfrom, formData.visitto),
      p_nature_of_visit: formData.natureofparticipation_value,
      p_claim_type: formData.claimtype,
      p_city_town: formData.city,
      p_country: formData.country,
      p_header_html: bodyData.header || "",
      p_order_no: bodyData.referenceNo || "",
      p_order_date:
        bodyData.referenceDate || new Date().toISOString().split("T")[0],
      p_to_column: toColumnValue,
      p_subject: bodyData.subject || "",
      p_reference: bodyData.refsubject || "",
      p_body_html: bodyData.body || "",
      p_signature_html: signatureHtml,
      p_cc_to: Array.isArray(formData.toSection)
        ? formData.toSection.join(",")
        : formData.toSection || "",
      p_footer_html: bodyData.footer || "",
      p_task_status_id: taskStatusId,
      p_activity_seq_no: 1,
      p_is_task_return: false,
      p_is_task_approved: actionType === "submit",
      p_initiated_by: currentInitiator,
      p_initiated_on: new Date().toISOString(),
      p_updated_by: currentInitiator,
      p_updated_on: new Date().toISOString(),
      p_process_id: processId || 1,
      p_remarks: formData.remarks,
      p_priority: apiPriority,
      p_email_flag: false,
      p_reject_flag: 0,
      p_user_role: userRole,
      p_order_type: orderType,
      p_original_order_no: originalOrderNo,
    };
  };

  /**
   * Fetches Task ID and Process ID for a given cover page and employee.
   * Vital for generating PDF previews which require specific workflow IDs.
   */
  const fetchTaskDetails = useCallback(
    async (coverpageno, employeeid, isPostSave = false) => {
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
          `${HostName}${TASK_DETAILS_ENDPOINT}`,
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
        if (isPostSave) {
          setProcessId(1);
        } else {
          setError("Failed to fetch task details.");
        }
        return { taskId: null, processId: 1 };
      }
    },
    [sessionId, jwtToken]
  );

  /**
   * Logic to open the e-File popup for viewing historical records of an employee.
   */
  const handleEFile = () => {
    const currentEmployeeId = formData.employeeid || selectedEmployeeId;
    setSelectedEmployeeId(currentEmployeeId);
    setIsEfilePopupOpen(true);
  };

  /**
   * Cleanup for e-File popup.
   */
  const handleCloseEfilePopup = () => {
    setIsEfilePopupOpen(false);
    setSelectedEmployeeId("");
  };

  /**
   * Master function to initialize the form. 
   * Fetches the data template (pre-filled fields) from the server.
   * Handles complex HTML table formatting logic for leave details.
   */
  const fetchAllData = async (coverpageno, employeeid) => {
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
        session_id: sessionId,
        token: "HRFGVJISOVp1fncC",
      };

      const processtype = getRecordField("processtype");
      if (processtype) requestBody.processtype = processtype;

      const encryptedPayload = await encryptPayloadForGo(requestBody);

      const apiUrl = `${HostName}/OfficeOrder_datatemplate`;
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
      const encryptedPayloadData = encryptedData?.Data ?? encryptedData?.data;

      if (!encryptedPayloadData) throw new Error("Encrypted Data missing");

      const decryptedString = await decryptData(encryptedPayloadData);
      let parsedData;
      try {
        parsedData = validateJsonData(decryptedString)
          ? JSON.parse(decryptedString)
          : decryptedString;
      } catch {
        parsedData = decryptedString;
      }

      if (!parsedData?.Data?.Records?.length) {
        throw new Error("No records found in API response");
      }

      const record = parsedData.Data.Records[0];

      /** Formats API date strings to YYYY-MM-DD for standard HTML input elements */
      const formatDate = (dateValue) => {
        if (!dateValue) return "";
        if (typeof dateValue === 'string' && dateValue.match(/^\d{2}-\d{2}-\d{4}$/)) {
          const [day, month, year] = dateValue.split('-');
          return `${year}-${month}-${day}`;
        }
        const date = new Date(dateValue);
        return isNaN(date.getTime()) ? "" : date.toISOString().split("T")[0];
      };

      /**
       * Injects custom styling into the HTML table string returned by the API for Leave Details.
       */
      const formatHtmlTable = (htmlString) => {
        if (!htmlString || typeof htmlString !== "string") return htmlString;
        const tempDiv = document.createElement("div");
        tempDiv.innerHTML = htmlString;
        const table = tempDiv.querySelector("table");
        if (!table) return htmlString;

        const rows = Array.from(table.querySelectorAll("tr"));
        let bodyRowsHtml = "";

        const cleanDate = (str) => {
          if (!str) return "";
          const match = str.match(/(\d{4}-\d{2}-\d{2})/);
          return match ? match[1] : str.trim();
        };

        const looksLikeDate = (str) => /(\d{4}-\d{2}-\d{2})/.test(str);
        let startIndex = 0;

        for (let i = 0; i < rows.length; i++) {
          const row = rows[i];
          const text = row.textContent.trim().toLowerCase();
          const cells = Array.from(row.querySelectorAll("td, th"));

          const isHeaderText =
            (text.includes("leave type") &&
              text.includes("from") &&
              text.includes("to")) ||
            cells.every((cell) => {
              const cellText = cell.textContent.trim().toLowerCase();
              return (
                cellText === "leave type" ||
                cellText === "from" ||
                cellText === "to"
              );
            });

          if (isHeaderText) {
            startIndex = i + 1;
            continue;
          }

          if (cells.length >= 3) {
            const hasData = cells.some((cell) => {
              const cellText = cell.textContent.trim();
              return (
                cellText &&
                !cellText.toLowerCase().includes("leave type") &&
                !cellText.toLowerCase().includes("from") &&
                !cellText.toLowerCase().includes("to")
              );
            });
            if (hasData) {
              startIndex = i;
              break;
            }
          }
        }

        for (let i = startIndex; i < rows.length; i++) {
          const cells = Array.from(rows[i].querySelectorAll("td, th"));
          if (cells.length < 3) continue;

          let leaveType = cells[0]?.textContent.trim() || "";
          let fromDate = cleanDate(cells[1]?.textContent.trim() || "");
          let toDate = cleanDate(cells[2]?.textContent.trim() || "");

          if (
            looksLikeDate(leaveType) &&
            !looksLikeDate(fromDate) &&
            fromDate
          ) {
            const temp = leaveType;
            leaveType = fromDate;
            fromDate = cleanDate(temp);
          }

          if (leaveType || fromDate || toDate) {
            bodyRowsHtml += `
            <tr>
              <td style="border: 1px solid #000; padding: 8px; text-align: center;">${leaveType}</td>
              <td style="border: 1px solid #000; padding: 8px; text-align: center;">${fromDate}</td>
              <td style="border: 1px solid #000; padding: 8px; text-align: center;">${toDate}</td>
            </tr>
          `;
          }
        }

        const newTableHtml = `
        <table style="width: 100%; border-collapse: collapse; border: 1px solid #000;">
          <thead>
            <tr>
              <th style="border: 1px solid #000; padding: 8px; text-align: center; background-color: #f2f2f2; font-weight: bold;">Leave Type</th>
              <th style="border: 1px solid #000; padding: 8px; text-align: center; background-color: #f2f2f2; font-weight: bold;">From</th>
              <th style="border: 1px solid #000; padding: 8px; text-align: center; background-color: #f2f2f2; font-weight: bold;">To</th>
            </tr>
          </thead>
          <tbody>
            ${bodyRowsHtml ||
          '<tr><td colspan="3" style="border: 1px solid #000; padding: 8px; text-align: center;">-</td></tr>'
          }
          </tbody>
        </table>
      `;

        table.outerHTML = newTableHtml;
        return tempDiv.innerHTML;
      };

      setFormData((prev) => ({
        ...prev,
        employeeid: record.Employeeid || "",
        facultyname: record.Employeename || "",
        department: record.Department || "",
        designation: record.Designation || "",
        visitfrom: formatDate(record.VisitFrom),
        visitto: formatDate(record.VisitTo),
        natureofparticipation_value: record.NatureOfVisit || "",
        country: record.Country?.trim() || "",
        city: record.CityTown || "",
        claimtype: record.ClaimType || "",
        signingAuthority: "",
        toSection: [],
        remarks: "",
        priority: record.Priority || "normal",
      }));

      const destination = record.Country || "";
      let processedSubject = (record.Subject || "").replace(
        /\{\{\.Destination\}\}/g,
        destination
      );
      const referenceText = record.Reference || "";

      setBodyData((prev) => ({
        ...prev,
        referenceNo: record.ReferenceNumber || "",
        orderNo: record.OrderNo || "",
        referenceDate: record.ReferenceDate || "",
        subject: stripNonEnglish(processedSubject),
        refsubject: referenceText,
        body: formatHtmlTable(record.Body || ""),
        header: record.Header || "",
        footer: record.Footer || "",
        template: stripNonEnglish(record.filled_template || ""),
      }));

      setTaskId(record.p_id || null);
      setIsSavedSuccessfully(true);
      setPreviewCoverPageNo(coverpageno);
      setSelectedEmployeeId(employeeid);

      if (record.Employeeid) {
        fetchCcRoles(record.Employeeid);
      }
    } catch (err) {
      setError(err.message || "Failed to fetch data");
    } finally {
      setLoading(false);
    }
  };

  /** Initialization effect to fetch data when the component mounts with a valid record */
  useEffect(() => {
    const initializeData = async () => {
      if (isInitialLoad && record?.coverpageno && record?.employeeid) {
        setLoading(true);
        await fetchAllData(record.coverpageno, record.employeeid);
        setIsInitialLoad(false);
        setLoading(false);
      }
    };
    initializeData();
  }, [record, sessionId, isInitialLoad]);

  /** 
   * Generic input change handler for standard TextFields and Body Template fields.
   */
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    if (!isInitialLoad && !isClosingPreview) setIsSavedSuccessfully(false);
    setFieldErrors((prev) => ({ ...prev, [name]: "" }));

    if (type === "checkbox") {
      setFormData((prev) => {
        const current = Array.isArray(prev.toSection) ? prev.toSection : [];
        const updated = checked
          ? [...current, value]
          : current.filter((v) => v !== value);
        if (!isInitialLoad && !isClosingPreview) setIsSavedSuccessfully(false);
        return { ...prev, toSection: updated };
      });
    } else if (
      [
        "referenceNo", "referenceDate", "subject", "refsubject",
        "body", "header", "footer", "template", "orderNo",
      ].includes(name)
    ) {
      setBodyData((prev) => ({ ...prev, [name]: value }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  /**
   * Validation logic to check if required fields are filled.
   * Logic differs slightly for Draft (less strict) vs Submission.
   * 
   * @param {boolean} isDraft - Flag to bypass certain strict checks.
   * @returns {boolean}
   */
  const validateForm = (isDraft = false) => {
    const validationErrors = {};
    const invalidFields = [];

    const processType = getRecordField("processtype");
    const isAmendment = processType === "amendment";
    const isCancellation = processType === "cancellation";

    const requiredFields = {
      signingAuthority: "Signing Authority",
      toSection: "To Section",
    };

    if (!isDraft) {
      requiredFields.remarks = "Remarks";
    }

    if ((isAmendment || isCancellation) && !isDraft) {
      if (!bodyData.orderNo?.trim()) {
        validationErrors.orderNo =
          "Original Order No. is required for amendment/cancellation.";
      }
    }

    for (const [key, label] of Object.entries(requiredFields)) {
      const value = formData[key];
      if (
        !value ||
        (Array.isArray(value) && value.length === 0) ||
        (typeof value === "string" && !value.trim())
      ) {
        validationErrors[key] = `${label} is required.`;
      }
    }

    setFieldErrors(validationErrors);
    const allErrors = [
      ...Object.values(validationErrors).filter((m) => m.includes("required")),
      ...invalidFields,
    ];

    if (allErrors.length > 0) {
      const msg = Array.from(new Set(allErrors.filter(Boolean))).join(". ");
      setError(msg);
      Swal.fire({
        title: "Required Fields are Missing",
        text: msg,
        icon: "warning",
      });
      return false;
    }

    setError("");
    return true;
  };

  /**
   * Persists form data as a 'Draft' in the workflow system.
   */
  const handleSave = async (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (!validateForm(true)) return;

    try {
      setLoading(true);
      setError("");

      const jwtToken = Cookies.get("HRToken");
      if (!jwtToken) throw new Error("Authentication token missing.");

      const taskStatusId = 6; // Status for Draft
      const reqpayload = createPayload("saveasdraft", taskStatusId, userRole);
      const encryptedPayload = await encryptPayloadForGo(reqpayload);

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

      if (!response.ok) throw new Error("Failed to insert Office Order");

      const encryptedResponse = await response.json();
      if (encryptedResponse?.Data || encryptedResponse?.data) {
        const encryptedPayloadData = encryptedResponse?.Data ?? encryptedResponse?.data;
        const decryptedObj = await decryptData(encryptedPayloadData);
        let parsedResponse = typeof decryptedObj === "string" ? JSON.parse(decryptedObj) : decryptedObj;

        const newTaskId = parsedResponse?.task_id;
        if (newTaskId) {
          setTaskId(newTaskId);
        }
      }

      await fetchTaskDetails(record?.coverpageno, formData.employeeid, true);
      setIsSavedSuccessfully(true);

      await Swal.fire({
        title: "Saved!",
        text: "The task has been saved as a draft successfully.",
        icon: "success",
        timer: 3000,
        showConfirmButton: false,
      });
    } catch (err) {
      setError(err.message || "Failed to insert Office Order");
      Swal.fire({ title: "Error", text: err.message || "Failed to save draft", icon: "error" });
    } finally {
      setLoading(false);
    }
  };

  /**
   * Final validation check before pushing the task to the next stage in workflow.
   */
  const validateRequiredFieldsForSubmit = () => {
    const errors = {};
    if (!formData.signingAuthority || formData.signingAuthority.trim() === "") errors.signingAuthority = "Signing Authority is required";
    if (!formData.toSection || formData.toSection.length === 0) errors.toSection = "To Section is required";
    if (!formData.remarks || formData.remarks.trim() === "") errors.remarks = "Remarks are required";
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  /**
   * Handles the workflow Submission logic. 
   * Moves the task from Draft to the next appropriate assigned role (e.g., Approver).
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
      const errorMessage = missingFields.join(", ");
      setError(errorMessage);
      Swal.fire({ title: "Required Fields Missing", text: errorMessage, icon: "warning" });
      return;
    }

    if (!validateForm()) return;

    try {
      setLoading(true);
      setError("");

      const jwtToken = Cookies.get("HRToken");
      if (!jwtToken) throw new Error("Authentication token missing.");

      const taskStatusId = 4; // Status for Submission
      const requestpayload = createPayload("submit", taskStatusId, userRole);
      const encryptedPayload = await encryptPayloadForGo(requestpayload);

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

      if (!response.ok) throw new Error("Failed to insert Office Order");

      const encryptedResponse = await response.json();
      if (encryptedResponse?.Data || encryptedResponse?.data) {
        const encryptedPayloadData = encryptedResponse?.Data ?? encryptedResponse?.data;
        const decryptedObj = await decryptData(encryptedPayloadData);
        let parsedResponse = typeof decryptedObj === "string" ? JSON.parse(decryptedObj) : decryptedObj;
        const newTaskId = parsedResponse?.task_id;
        if (newTaskId) {
          setTaskId(newTaskId);
        }
      }

      setLoading(false);
      setIsSavedSuccessfully(true);

      await Swal.fire({
        title: "Submitted!",
        text: "The task has been submitted successfully.",
        icon: "success",
        timer: 3000,
        showConfirmButton: false,
      });

      onClose?.(true);
    } catch (err) {
      setError(err.message || "Failed to insert Office Order");
      Swal.fire({ title: "Error", text: "Failed to submit office order", icon: "error" });
    } finally {
      setLoading(false);
    }
  };

  /**
   * Generates a PDF preview by sending task and process IDs to the PDF viewer component.
   */
  const handlePreview = async (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }

    if (!formData.signingAuthority) {
      setError("Please select a Signing Authority before generating preview.");
      Swal.fire({ title: "Mandatory fields missing", text: "Please select a Signing Authority.", icon: "warning" });
      setFieldErrors((prev) => ({ ...prev, signingAuthority: "Signing Authority required for Preview" }));
      return;
    }
    setFieldErrors((prev) => ({ ...prev, signingAuthority: "" }));

    setLoading(true);
    setError("");

    try {
      let currentTaskId = taskId;
      let currentProcessId = processId || 1;
      const session_id = Cookies.get("session_id");
      if (!currentTaskId) {
        const { taskId: fetchedTaskId, processId: fetchedProcessId } =
          await fetchTaskDetails(record.coverpageno, formData.employeeid, false);

        if (!fetchedTaskId) {
          throw new Error("Unable to retrieve Task ID. Please save as draft first.");
        }

        currentTaskId = fetchedTaskId;
        currentProcessId = fetchedProcessId;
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

  /** Returns from PDF preview to Form view */
  const handleClosePreview = () => {
    setIsClosingPreview(true);
    setShowPreview(false);
    setPreviewData(null);
    setIsSavedSuccessfully(true);
    setTimeout(() => { setIsClosingPreview(false); }, 50);
  };

  /** Simple back button handler */
  const handleBack = () => onClose?.(false);

  /** File Viewer cleanup */
  const handleCloseFileViewer = useCallback(() => {
    if (fileViewerData?.url) {
      window.URL.revokeObjectURL(fileViewerData.url);
    }
    setFileViewerData(null);
  }, [fileViewerData]);

  /** Memoized configuration for the dynamic process header */
  const headerIconConfig = useMemo(() => ({
    guidelines: true,
    video: true,
    heldoc: true,
    flowchart: true,
  }), []);

  if (loading && isInitialLoad)
    return <div style={loadingStyle}>Loading employee data...</div>;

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
      <div style={{ position: "relative", marginBottom: "16px" }}>
        <div style={{ position: "absolute", top: "-50px", left: "0", zIndex: 2 }}>
          <BackButton onClick={handleBack} />
        </div>
        <HeaderSection
          processId="1"
          iconConfig={headerIconConfig}
          onEfileClick={handleEFile}
          showEfileButton={true}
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

      <form onSubmit={handleSubmit}>
        {/* SECTION 1: Static Employee Metadata */}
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

        {/* SECTION 2: Dynamic Office Order Content */}
        <FormSection>
          <h3 style={sectionHeadingStyle}>Office Order Details</h3>
          <div style={gridRowTwoColumnStyles}>
            <TextField
              label="Subject"
              name="subject"
              value={bodyData.subject}
              onChange={handleChange}
              InputProps={{
                readOnly:
                  getRecordField("processtype")?.toLowerCase() !== "amendment" &&
                  getRecordField("processtype")?.toLowerCase() !== "cancellation",
              }}
              fullWidth
              multiline
              rows={1}
              error={!!fieldErrors.subject}
            />
            <TextField
              label="Ref"
              name="refsubject"
              value={bodyData.refsubject || ""}
              InputProps={{
                readOnly:
                  getRecordField("processtype")?.toLowerCase() !== "amendment" &&
                  getRecordField("processtype")?.toLowerCase() !== "cancellation",
              }}
              onChange={handleChange}
              fullWidth
              multiline
              rows={1}
            />
          </div>

          <div style={{ marginBottom: "16px" }}>
            <label style={labelStyle}>Body</label>
            <TextEdit
              value={bodyData.body}
              onChange={(value) => {
                setBodyData((prev) => ({ ...prev, body: value }));
                if (!isInitialLoad && !isClosingPreview) setIsSavedSuccessfully(false);
                setFieldErrors((prev) => ({ ...prev, body: "" }));
              }}
            />
          </div>

          {/* Workflow Roles Dropdowns */}
          <div style={gridRowTwoColumnStyles}>
            <Dropdown
              label="Signing Authority *"
              options={baseSigningOptions}
              value={signingValue}
              onChange={handleSigningChange}
              error={!!fieldErrors.signingAuthority}
              helperText={fieldErrors.signingAuthority}
            />
            <DropdownWithCheckboxes
              label="To Section *"
              options={toSectionOptions}
              value={formData.toSection}
              onChange={handleToSectionChange}
              error={!!fieldErrors.toSection}
              helperText={fieldErrors.toSection}
              loading={ccRolesLoading}
              placeholder={ccRolesLoading ? "Loading options..." : "Select options"}
            />
          </div>
        </FormSection>

        {/* SECTION 3: Remarks and Workflow Actions */}
        <FormSection>
          <h3 style={sectionHeadingStyle}>Remarks and Actions</h3>
          <RemarksAndActions
            remarks={formData.remarks}
            onRemarksChange={(value) => {
              setFormData((prev) => ({ ...prev, remarks: value }));
              if (!isInitialLoad && !isClosingPreview) setIsSavedSuccessfully(false);
              if (!value || value.trim() === "") {
                setFieldErrors((prev) => ({ ...prev, remarks: "Remarks are required" }));
              } else {
                if (fieldErrors.remarks) setFieldErrors((prev) => ({ ...prev, remarks: "" }));
              }
            }}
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
            initiator={true}
            remarksError={fieldErrors.remarks}
          />
        </FormSection>
      </form>
    </div>
  );
};

/* ---------- STYLES (Internal) ---------- */
const cardStyle = { width: "100%", maxWidth: "2000px", padding: "32px", borderRadius: "12px", boxShadow: "0 8px 16px rgba(0,0,0,0.1)", backgroundColor: "#fff", marginTop: "20px" };
const sectionHeadingStyle = { marginBottom: "16px", fontSize: "18px", fontWeight: "600", color: "#374151" };
const labelStyle = { display: "block", marginBottom: "6px", fontWeight: "500", color: "#374151" };
const gridRowStyle = { display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "16px", marginBottom: "16px" };
const gridRowTwoColumnStyles = { display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: "16px", marginBottom: "16px", width: "100%" };
const loadingStyle = { display: "flex", justifyContent: "center", alignItems: "center", height: "100vh", fontSize: "18px", color: "#6B7280" };

export default EmployeeVisitForm;