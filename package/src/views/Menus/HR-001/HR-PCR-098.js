/**
 * @file AdditionalDetails.js
 * @fileoverview 
 * This component handles the "Additional Details" phase of an Office Order workflow.
 * It is typically used when an official returns a task to the initiator for 
 * clarifications or corrections. It allows the user to edit the Office Order content, 
 * update remarks, and either save as a draft or re-submit the task.
 * 
 * Key functionalities include:f
 * - Data decryption and encryption for secure API communication.
 * - Dynamic fetching of "CC Roles" based on the employee ID.
 * - Rich text editing for the Office Order body.
 * - Workflow history (comments) visualization.
 * 
 * @module AdditionalDetails
 * @author Rakshana
 * @date 01/11/2025
 * @since 1.0.0
 * @modifiedby Rovita
 * @modifiedon 21-11-2025
 */

import React, { useState, useEffect, useMemo, useCallback } from "react";
import Cookies from "js-cookie";
import { FormControl, InputLabel, Select, MenuItem } from "@mui/material";
import TextField from "@mui/material/TextField";
import OfficeOrderPreview from "src/components/Process/PdfPreview.js";
import TextEdit from "src/views/Menus/HR-001/HR-PCR-006";
import Swal from "sweetalert2";
import { HostName } from "src/assets/host/Host";
import { useNavigate } from "react-router-dom";
import CommentsHistory from "src/components/Process/CommentsSection";
import Dropdown from "src/components/ui/Dropdown";
import DropdownWithCheckboxes from "src/components/ui/DropdownWithCheckBox";
import FormSection from "src/components/ui/TopColorCard.js";
import {
  sendEncryptedData,
  decryptData,
  encryptPayloadForGo,
  validateJsonData,
  encryptDataWithKey,
} from "src/components/Encryption/EncryptionKey";
import HeaderSection from "src/components/Process/HeaderSection";
import RemarksAndActions from "src/components/Process/RemarksAndActions";
import { Typography, Box } from "@mui/material";
import EmployeeEfilePopup from "src/views/Menus/HR-010/HR-EFL-003";

/** API Endpoints */
const TASK_DETAILS_ENDPOINT = "/OfficeOrder_taskvisitdetails";
const CC_ROLES_ENDPOINT = "/OfficeOrder_CcRoles";

/**
 * Generic modal component for viewing file resources.
 * Supports PDF, images, and videos via iframe or external link fallback.
 */
const GenericFileViewerModal = ({
  fileUrl,
  title,
  onClose,
  loading,
  mimeType,
}) => {
  const isIframeCompatible =
    mimeType?.includes("application/pdf") ||
    mimeType?.includes("image/") ||
    mimeType?.includes("video/") ||
    mimeType?.includes("text/");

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
          ) : isIframeCompatible ? (
            <iframe
              src={fileUrl}
              title={title}
              style={styles.iframe}
              frameBorder="0"
              allowFullScreen
            />
          ) : (
            <Box sx={{ p: 4, textAlign: "center" }}>
              <Typography variant="h6" color="error">
                File Type Not Viewable In-App: {mimeType}
              </Typography>
              <Typography sx={{ mt: 2, mb: 3 }}>
                This document type cannot be displayed directly. Click the link
                below to open the file in a new tab.
              </Typography>
              <a
                href={fileUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  wordBreak: "break-all",
                  display: "inline-block",
                  padding: "10px 20px",
                  backgroundColor: "#1976D2",
                  color: "white",
                  textDecoration: "none",
                  borderRadius: "6px",
                }}
              >
                Open / Download File: {title}
              </a>
            </Box>
          )}
        </div>
      </div>
    </div>
  );
};

/**
 * AdditionalDetails Component
 * 
 * @param {Object} props
 * @param {Object} props.taskData - Information about the current workflow task.
 * @param {Function} props.onClose - Callback to close the component.
 * @param {Object} props.record - Backup record source if taskData is minimal.
 */
const AdditionalDetails = ({ taskData, onClose, record, showSnackbar }) => {
  const navigate = useNavigate();

  /** @type {Object} formData - Stores employee metadata and visit details */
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
    leave: "",
    subject: "",
    ref: "",
    referenceNumber: "",
    template: "",
    body: "",
    date: "",
    header: "",
    footer: "",
  });

  /** @type {Object} bodyData - Stores editable fields specifically for the Office Order document */
  const [bodyData, setBodyData] = useState({
    referencenumber: "",
    subject: "",
    body: "",
    refsubject: "",
    Date: "",
    Ref: "",
  });

  /** State variables for UI control, workflow, and loading */
  const [showPreview, setShowPreview] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [previewCoverPageNo, setPreviewCoverPageNo] = useState(null);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState(null);
  const [approverRemarks, setApproverRemarks] = useState("");
  const [approvalAction, setApprovalAction] = useState("");
  const [initiatorComments, setInitiatorComments] = useState([]);
  const [isSavedSuccessfully, setIsSavedSuccessfully] = useState(false);
  const [pdfUrl, setPdfUrl] = useState(null);
  const [isOfficeOrderEditable, setIsOfficeOrderEditable] = useState(false);
  const [isOfficeOrderExpanded, setIsOfficeOrderExpanded] = useState(false);
  const [returnToUser, setReturnToUser] = useState("");
  const [sendBackToMe, setSendBackToMe] = useState(false);
  const [apiReturnUserOptions, setApiReturnUserOptions] = useState([]);
  const [fileViewerData, setFileViewerData] = useState(null);
  const [previewData, setPreviewData] = useState(null);
  const [taskId, setTaskId] = useState(null);
  const [processId, setProcessId] = useState(null);
  const commentsHeaderColor = "#3F51B5";
  const [priority, setPriority] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [isEfilePopupOpen, setIsEfilePopupOpen] = useState(false);
  const userRole = Cookies.get("selectedRole");
  const [processName, setProcessName] = useState("");

  /** Dynamic roles for CC Section */
  const [toSectionOptions, setToSectionOptions] = useState([]);
  const [ccRolesLoading, setCcRolesLoading] = useState(false);

  /**
   * Memoized object to pass current state to the PDF Preview component.
   */
  const currentPreviewData = useMemo(() => {
    return {
      formData: {
        ...formData,
        signingAuthorityLabel: formData.signingAuthority,
      },
      bodyData: {
        ...bodyData,
      },
    };
  }, [formData, bodyData]);

  /**
   * Memoized task information normalized from different potential input formats.
   */
  const actualTaskData = useMemo(() => {
    if (!taskData) {
      return null;
    }
    if (taskData.TaskId) {
      return {
        ...taskData,
        Processid: taskData.ProcessId || taskData.Processid || "1",
      };
    }
    if (
      taskData.Data &&
      taskData.Data.Records &&
      taskData.Data.Records.length > 0
    ) {
      const extractedRecord = taskData.Data.Records[0];
      return {
        ...extractedRecord,
        TaskId: extractedRecord.taskid || extractedRecord.TaskId,
        EmployeeID: extractedRecord.employeeid || extractedRecord.EmployeeID,
        CoverPageNo: extractedRecord.coverpageno || extractedRecord.CoverPageNo,
        ProcessId: extractedRecord.processid || extractedRecord.ProcessId,
        ActivitySeqNo:
          extractedRecord.activityseqno || extractedRecord.ActivitySeqNo,
        Processid:
          extractedRecord.processid || extractedRecord.ProcessId || "1",
      };
    }
    return null;
  }, [taskData]);

  const sessionId = Cookies.get("session_id");

  /** Static Authority selection options */
  const signingAuthorityOptions = [
    { value: "Assistant Registrar", label: "Assistant Registrar" },
    { value: "Deputy Registrar", label: "Deputy Registrar" },
    { value: "Registrar", label: "Registrar" },
  ];

  /**
   * Fetches CC (Carbon Copy) roles from the database via API for a given employee.
   * This populates the "To Section" checkbox dropdown.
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

        const transformedOptions = records.map((record) => ({
          value: record.role_name,
          label: record.role_name,
        }));

        setToSectionOptions(transformedOptions);
      } catch (err) {
        Swal.fire({
          title: "Warning",
          text: "Could not fetch To Section options. Please try again or contact support.",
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


  /**
   * Combined list of users to whom the task can be returned.
   */
  const returnUserOptions = useMemo(() => {
    const initialOption = { value: "", label: "Select Next/Return User" };
    return [initialOption, ...apiReturnUserOptions];
  }, [apiReturnUserOptions]);

  /** Removes HTML tags for clean text extraction */
  const stripHtml = (htmlString) => {
    if (!htmlString) return "";
    const div = document.createElement("div");
    div.innerHTML = htmlString;
    return div.textContent || div.innerText || "";
  };

  /** Formats date to YYYY-MM-DD for standard date input elements */
  const formatDateInput = (dateValue) => {
    if (!dateValue) return "";
    const date = new Date(dateValue);
    return isNaN(date.getTime()) ? "" : date.toISOString().split("T")[0];
  };

  /** Formats date into Go-compatible ISO format with IST offset */
  const formatDateForAPI = (dateString, time = "09:00:00") => {
    if (!dateString || dateString.trim() === "") return null;
    const datePart = new Date(dateString);
    if (isNaN(datePart.getTime())) return null;
    const [hours, minutes, seconds] = time.split(":");
    const year = datePart.getFullYear();
    const month = String(datePart.getMonth() + 1).padStart(2, "0");
    const day = String(datePart.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}+05:30`;
  };

  /** Calculation of total duration in days */
  const calculateDuration = (from, to) => {
    if (!from || !to || from.trim() === "" || to.trim() === "") return 0;
    const fromDate = new Date(from);
    const toDate = new Date(to);
    if (isNaN(fromDate.getTime()) || isNaN(toDate.getTime())) return 0;
    const diff = toDate - fromDate;
    return Math.ceil(diff / (1000 * 60 * 60 * 24)) + 1;
  };

  const sanitizeField = (value) => {
    if (value === null || value === undefined || value === "") return "";
    return value;
  };

  /** Translates status descriptions (like "saveandhold") into numerical IDs from the Master table */
  const fetchStatusIdByDescription = async (statusDescription) => {
    try {
      if (!sessionId) throw new Error("Session ID missing");
      const payload = {
        statusdescription: statusDescription,
        token: "HRFGVJISOVp1fncC",
        session_id: sessionId,
      };
      const response = await sendEncryptedData("/Statusmasternew", payload);
      const decrypted = await decryptData(response.Data ?? response.data);
      if (!validateJsonData(decrypted))
        throw new Error("Decrypted status response is invalid");
      return decrypted?.Data?.Records?.[0]?.statusid ?? 8;
    } catch (error) {
      throw error;
    }
  };

  /**
   * Fetch system metadata (Process ID, Task ID) for the specific document context.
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
    [sessionId]
  );

  /** Generates the HTML string for the "To" address block of the Office Order */
  const generateToColumnHtml = () => {
    const name = sanitizeField(formData.facultyname);
    const id = sanitizeField(formData.employeeid);
    const dept = sanitizeField(formData.department);
    return `<p><strong>To</strong><br>${name} (ID No. ${id})<br>Thro the Head, ${dept}</p><p><strong>Sir,</strong></p>`;
  };

  /**
   * Fetches the list of previous officials who commented, enabling the "Return To" functionality.
   */
  const fetchApiReturnUsers = useCallback(async () => {
    const taskId = actualTaskData?.TaskId;
    const sessionId = Cookies.get("session_id");

    if (!taskId) return;

    try {
      const jwtToken = Cookies.get("HRToken");
      if (!jwtToken) throw new Error("Authentication token missing.");

      const body = {
        token: "HRFGVJISOVp1fncC",
        session_id: sessionId,
        task_id: taskId,
      };
      const encryptedPayload = await encryptPayloadForGo(body);
      const response = await fetch(`${HostName}/OfficeOrder_ReturnDropdown`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ Data: encryptedPayload }),
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch return users: ${response.status}`);
      }
      const encryptedResponse = await response.json();
      const encryptedData = encryptedResponse?.Data ?? encryptedResponse?.data;

      if (!encryptedData) {
        throw new Error("Encrypted Data missing in return users response");
      }

      const decryptedString = await decryptData(encryptedData);
      const parsedData = validateJsonData(decryptedString)
        ? decryptedString
        : JSON.parse(decryptedString);

      const records = parsedData?.Records ?? parsedData?.Data?.Records ?? [];
      const uniqueUsers = new Set();
      const options = [];

      records.forEach((r) => {
        const userId = r.comment_by;
        if (userId && !uniqueUsers.has(userId)) {
          uniqueUsers.add(userId);
          const role = r.comment_role || "";
          options.push({ value: userId, label: role });
        }
      });

      const initiatorId = actualTaskData?.InitiatedBy;
      if (initiatorId && !uniqueUsers.has(initiatorId)) {
        options.push({
          value: initiatorId,
          label: `${initiatorId} - Initiator`,
        });
      }

      options.sort((a, b) => a.label.localeCompare(b.label));
      setApiReturnUserOptions(options);
    } catch (err) {
      Swal.fire({
        title: "Error",
        text:
          err.userMessage ||
          "Failed to load return user options. Please try again.",
        icon: "error",
      });
    }
  }, [actualTaskData?.TaskId, sessionId, actualTaskData?.InitiatedBy]);

  /**
   * Fetches main employee visit data and decrypts it to populate form fields.
   */
  const fetchEmployeeData = useCallback(async () => {
    const employeeId =
      actualTaskData?.EmployeeID ||
      actualTaskData?.employeeid ||
      actualTaskData?.EmployeeId ||
      record?.employeeid ||
      record?.EmployeeID;

    const coverPageNo =
      actualTaskData?.CoverPageNo ||
      actualTaskData?.coverpageno ||
      record?.coverpageno ||
      actualTaskData?.TaskId;

    if (!employeeId || !coverPageNo) {
      setError(
        "Required document parameters missing (EmployeeID or CoverPageNo)."
      );
      return;
    }

    setLoading(true);
    setError("");

    const cleanSubject = (subject) => {
      if (!subject) return { mainSubject: "", reference: "" };
      let cleaned = subject.replace(/^Sir,\s*/i, "");
      const refIndex = cleaned.indexOf("Ref:");
      let mainSubject = cleaned;
      let reference = "";
      if (refIndex !== -1) {
        mainSubject = cleaned.slice(0, refIndex).trim();
        reference = cleaned.slice(refIndex + 4).trim();
      }
      return { mainSubject, reference };
    };

    try {
      const jwtToken = Cookies.get("HRToken");
      const sessionId = Cookies.get("session_id");
      if (!jwtToken) throw new Error("Authentication token missing.");
      if (!sessionId) throw new Error("Session ID missing.");

      const endpoint = `${HostName}/OfficeOrder_taskvisitdetails`;

      const requestPayload = {
        token: "HRFGVJISOVp1fncC",
        employeeid: employeeId,
        coverpageno: coverPageNo,
        session_id: sessionId,
      };
      const encryptedPayload = await encryptPayloadForGo(requestPayload);
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ Data: encryptedPayload }),
      });

      if (!response.ok) throw new Error(`Server Error: ${response.status}`);
      const encryptedResponse = await response.json();
      const encryptedData = encryptedResponse?.Data ?? encryptedResponse?.data;
      if (!encryptedData)
        throw new Error("Encrypted Data missing in visit details response.");

      const decryptedObj = await decryptData(encryptedData);
      const parsed =
        typeof decryptedObj === "string"
          ? JSON.parse(decryptedObj)
          : decryptedObj;

      if (!validateJsonData(parsed))
        throw new Error("Invalid response format from server.");

      const records = parsed?.Records ?? parsed?.Data?.Records ?? [];
      if (records.length === 0)
        throw new Error("No records found in visit details response.");

      const dataRecord = records[0];
      const { mainSubject, reference } = cleanSubject(dataRecord.subject || "");

      let signingAuthorityValue = dataRecord.signing_authority || "";
      if (!signingAuthorityValue && dataRecord.signature_html) {
        const signatureText = stripHtml(dataRecord.signature_html).trim();
        const matchedOption = signingAuthorityOptions.find(
          (opt) => opt.label.toLowerCase() === signatureText.toLowerCase()
        );
        signingAuthorityValue = matchedOption
          ? matchedOption.value
          : signatureText;
      }
      const employeeData = {
        employeeid: dataRecord.employee_id || "",
        facultyname: dataRecord.employee_name || "",
        department: dataRecord.department || "",
        designation: dataRecord.designation || "",
        visitfrom: formatDateInput(dataRecord.visit_from),
        visitto: formatDateInput(dataRecord.visit_to),
        natureofparticipation_value: dataRecord.nature_of_visit || "",
        country: dataRecord.country?.trim() || "",
        city: dataRecord.city_town || "",
        claimtype: dataRecord.claim_type || "",
        signingAuthority: signingAuthorityValue,
        remarks: dataRecord.remarks || "",
        subject: mainSubject,
        ref: reference || stripHtml(dataRecord.reference) || "",
        referenceNumber: dataRecord.order_no || "",
        body: dataRecord.body_html || "",
        date: formatDateInput(dataRecord.order_date),
        header: stripHtml(dataRecord.header_html) || "",
        footer: stripHtml(dataRecord.footer_html) || "",
        toSection: dataRecord.cc_to
          ? dataRecord.cc_to
            .split(",")
            .map((s) => s.trim())
            .filter((s) => s)
          : [],
      };

      setFormData(employeeData);
      setBodyData({
        referencenumber: dataRecord.order_no || "",
        subject: mainSubject,
        body: dataRecord.body_html || "",
        refsubject: reference || stripHtml(dataRecord.reference) || "",
        Date: formatDateInput(dataRecord.order_date),
      });
      setPreviewCoverPageNo(coverPageNo);
      setSelectedEmployeeId(employeeId);
      setTaskId(dataRecord.task_id || actualTaskData?.TaskId);
      setProcessId(dataRecord.process_id || actualTaskData?.Processid || 1);
      setPriority(String(dataRecord.priority || "17"));

    } catch (err) {
      setError(err.message || "Failed to fetch employee visit details");
    } finally {
      setLoading(false);
    }
  }, [actualTaskData, record, sessionId]);

  /**
   * Fetches historical remarks/comments for this task to show workflow audit trail.
   */
  const fetchCommentsData = useCallback(async () => {
    const officeOrderId = actualTaskData?.TaskId;
    const processId = actualTaskData?.Processid;

    if (!officeOrderId || !processId) return;

    try {
      const jwtToken = Cookies.get("HRToken");
      const sessionId = Cookies.get("session_id");

      if (!jwtToken) throw new Error("Authentication token missing.");
      if (!sessionId) throw new Error("Session ID missing.");

      const endpoint = `${HostName}/OfficeOrder_approval_remarks`;

      const requestPayload = {
        token: "HRFGVJISOVp1fncC",
        taskid: officeOrderId,
        session_id: sessionId,
        process_id: Number(processId),
      };

      const encryptedPayload = await encryptPayloadForGo(requestPayload);

      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ Data: encryptedPayload }),
      });

      if (!response.ok) {
        throw new Error(`Server Error: ${response.status}`);
      }

      const encryptedResponse = await response.json();
      const encryptedData = encryptedResponse?.Data ?? encryptedResponse?.data;

      if (!encryptedData)
        throw new Error("Encrypted Data missing in comments response.");

      const decryptedObj = await decryptData(encryptedData);
      const parsed =
        typeof decryptedObj === "string"
          ? JSON.parse(decryptedObj)
          : decryptedObj;
      if (!validateJsonData(parsed)) {
        throw new Error("Decrypted response has unexpected format.");
      }

      const records = parsed?.Records ?? parsed?.Data?.Records ?? [];
      const commentsArray = records.map((r, index) => ({
        id: index + 1,
        commenter: r.UpdatedBy || r.UserID || "Unknown",
        role: r.UserRole || "",
        comment: r.Remarks || "",
        date: r.UpdatedOn
          ? new Date(r.UpdatedOn).toLocaleString("en-IN", {
            dateStyle: "medium",
            timeStyle: "short",
          })
          : "",
      }));

      setInitiatorComments(commentsArray);
    } catch (err) {
    }
  }, [actualTaskData?.TaskId, actualTaskData?.Processid]);

  const getEmployeeIdFromContext = () => {
    return formData.employeeid || "";
  };

  /** Opens the e-File Popup for viewing employee's historical document file */
  const handleEFile = () => {
    const currentEmployeeId =
      formData.employeeid ||
      selectedEmployeeId ||
      getEmployeeIdFromContext();
    setSelectedEmployeeId(currentEmployeeId);
    setIsEfilePopupOpen(true);
  };

  const handleCloseEfilePopup = () => {
    setIsEfilePopupOpen(false);
    setSelectedEmployeeId("");
  };

  /** Navigation handler to return to the inbox/dashboard */
  const handleBack = useCallback(() => {
    if (onClose) {
      onClose();
    } else {
      navigate(-1);
    }
  }, [onClose, navigate]);

  /** Initialization hook to trigger all necessary API calls on mount */
  useEffect(() => {
    const loadAllData = async () => {
      if (!actualTaskData?.TaskId) {
        return;
      }
      setLoading(true);
      try {
        await Promise.all([
          fetchEmployeeData(),
          fetchCommentsData(),
          fetchApiReturnUsers(),
        ]);
      } catch (error) {
        setError(
          error.message || "An error occurred during initial data loading."
        );
      } finally {
        setLoading(false);
      }
    };

    loadAllData();
  }, [
    actualTaskData?.TaskId,
    fetchEmployeeData,
    fetchCommentsData,
    fetchApiReturnUsers,
  ]);

  /** Effect hook to fetch CC Roles whenever employee ID becomes available */
  useEffect(() => {
    if (formData.employeeid && formData.employeeid.trim() !== "") {
      fetchCcRoles(formData.employeeid);
    }
  }, [formData.employeeid, fetchCcRoles]);

  /**
   * Generic input change handler for standard fields and special document template fields.
   */
  const handleChange = (e) => {
    const { name, value, type, checked, disabled } = e.target;
    if (disabled) return;
    if (name === "remarks") {
      setFormData((prev) => ({ ...prev, [name]: value }));
      return;
    }
    if (isOfficeOrderEditable) {
      if (type === "checkbox") {
        setFormData((prev) => {
          const current = Array.isArray(prev.toSection) ? prev.toSection : [];
          const updated = checked
            ? [...current, value]
            : current.filter((v) => v !== value);
          return { ...prev, toSection: updated };
        });
      } else if (
        [
          "referencenumber",
          "subject",
          "Date",
          "refsubject",
          "header",
          "footer",
        ].includes(name)
      ) {
        setBodyData((prev) => ({
          ...prev,
          [name === "Date" ? "Date" : name]: value,
        }));
        setFormData((prev) => ({
          ...prev,
          [name === "Date" ? "date" : name]: value,
        }));
      } else {
        setFormData((prev) => ({ ...prev, [name]: value }));
      }
    }
  };

  /** Specific body change handler for rich text editor component */
  const handleBodyChange = (value) => {
    if (!isOfficeOrderEditable) return;
    setBodyData((prev) => ({ ...prev, body: value }));
    setFormData((prev) => ({ ...prev, body: value }));
  };

  /** Handles the selection/deselection of Carbon Copy recipients */
  const handleToSectionChange = useCallback(
    (selected) => {
      if (!isOfficeOrderEditable) return;
      setFormData((prev) => ({ ...prev, toSection: selected }));
      if (fieldErrors.toSection) {
        setFieldErrors((prev) => ({ ...prev, toSection: "" }));
      }
    },
    [isOfficeOrderEditable, fieldErrors.toSection]
  );

  const handlePriorityChange = useCallback((value) => {
    setPriority(value);
  }, []);

  /**
   * Constructs the encrypted payload for the main data insertion/update API.
   * Logic handles both 'draft' (status update) and 'submit' (re-submission to workflow).
   */
  const createInsertPayload = (typeOfSubmit, taskStatusId, submitterRole) => {
    const empId = Cookies.get("EmpId");
    const now = new Date().toISOString();
    const coverPageNo = sanitizeField(
      actualTaskData?.CoverPageNo || actualTaskData?.coverpageno
    );

    return {
      token: "HRFGVJISOVp1fncC",
      session_id: sessionId,
      typeofsubmit: typeOfSubmit,
      p_cover_page_no: coverPageNo,
      p_employee_id: sanitizeField(formData.employeeid),
      p_employee_name: sanitizeField(formData.facultyname),
      p_department: sanitizeField(formData.department),
      p_designation: sanitizeField(formData.designation),
      p_visit_from: formatDateForAPI(formData.visitfrom, "09:00:00"),
      p_visit_to: formatDateForAPI(formData.visitto, "17:00:00"),
      p_duration: calculateDuration(formData.visitfrom, formData.visitto),
      p_nature_of_visit: sanitizeField(formData.natureofparticipation_value),
      p_claim_type: sanitizeField(formData.claimtype),
      p_city_town: sanitizeField(formData.city),
      p_country: sanitizeField(formData.country),
      p_header_html: sanitizeField(formData.header),
      p_order_no: sanitizeField(bodyData.referencenumber),
      p_order_date:
        formatDateForAPI(bodyData.Date, "00:00:00")?.split("T")[0] || "",
      p_to_column: generateToColumnHtml(),
      p_subject: sanitizeField(bodyData.subject),
      p_reference: sanitizeField(bodyData.refsubject),
      p_body_html: sanitizeField(bodyData.body),
      p_signature_html: sanitizeField(String(formData.signingAuthority)),
      p_cc_to: Array.isArray(formData.toSection)
        ? formData.toSection.join(",")
        : "",
      p_footer_html: sanitizeField(formData.footer),
      p_assign_to: typeOfSubmit === "draft" ? empId : "",
      p_assigned_role:
        typeOfSubmit === "draft" ? Cookies.get("selectedRole") : "",
      p_task_status_id: taskStatusId,
      p_activity_seq_no: actualTaskData?.ActivitySeqNo || 1,
      p_is_task_return: false,
      p_is_task_approved: true,
      p_initiated_by: sanitizeField(actualTaskData?.InitiatedBy || empId),
      p_initiated_on: actualTaskData?.InitiatedOn || now,
      p_updated_by: sanitizeField(empId),
      p_updated_on: now,
      p_process_id: Number(
        actualTaskData?.Processid || actualTaskData?.ProcessId
      ),
      p_remarks: sanitizeField(formData.remarks),
      p_email_flag: false,
      p_reject_flag: 0,
      p_user_role: submitterRole,
      p_task_id: actualTaskData?.TaskId,
      p_priority: sanitizeField(String(priority)),
    };
  };

  /**
   * Persists the current changes as a draft in the workflow (Status 22 / Save and Hold).
   */
  const handleSave = async () => {
    try {
      setLoading(true);
      const jwtToken = Cookies.get("HRToken");
      const empId = Cookies.get("EmpId");
      if (!jwtToken || !empId)
        throw new Error("Authentication details missing.");

      const userRole = Cookies.get("selectedRole");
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

      if (!response.ok)
        throw new Error(`Failed to save Office Order. Server status: ${response.status}`);
      await fetchTaskDetails(previewCoverPageNo, formData.employeeid, true);

      Swal.fire({
        title: "Saved!",
        text: "The task has been saved successfully.",
        icon: "success",
        timer: 2000,
        showConfirmButton: false,
      });

      setIsSavedSuccessfully(true);
    } catch (err) {
      Swal.fire({
        title: "Error",
        text: err.message || "Failed to save Office Order",
        icon: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  /**
   * Validation for the mandatory workflow fields.
   */
  const validateRequiredFieldsForSubmit = () => {
    const errors = {};
    if (!formData.signingAuthority || formData.signingAuthority.trim() === "") {
      errors.signingAuthority = "Signing Authority is required";
    }
    if (!formData.toSection || formData.toSection.length === 0) {
      errors.toSection = "To Section is required";
    }
    if (!formData.remarks || formData.remarks.trim() === "") {
      errors.remarks = "Official Remarks are required";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  /**
   * Final workflow re-submission handler.
   * Moves the task back into the "ongoing" pool for approval after corrections.
   */
  const handleSubmit = async () => {
    if (!validateRequiredFieldsForSubmit()) {
      const missingFields = [];
      if (fieldErrors.signingAuthority) missingFields.push("Signing Authority");
      if (fieldErrors.toSection) missingFields.push("To Section");
      if (fieldErrors.remarks) missingFields.push("Official Remarks");

      let errorMessage = "";
      if (missingFields.length === 3) {
        errorMessage = "Required fields are missing";
      }
      else if (missingFields.length > 0) {
        errorMessage = `Required fields ${missingFields.join(", ")} are missing`;
      }

      setError(errorMessage);
      setFieldErrors((prev) => ({ ...prev }));
      Swal.fire({ title: "Required Fields Missing", text: errorMessage, icon: "warning" });
      return;
    }
    try {
      setLoading(true);
      const jwtToken = Cookies.get("HRToken");
      const empId = Cookies.get("EmpId");
      if (!jwtToken || !empId)
        throw new Error("Authentication details missing.");

      const userRole = Cookies.get("selectedRole");
      const taskStatusId = await fetchStatusIdByDescription("ongoing");
      const rawPayload = createInsertPayload("submit", taskStatusId, userRole);
      rawPayload.p_assign_to = "";
      rawPayload.p_assigned_role = "";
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
        throw new Error(`Failed to submit Office Order. Server status: ${response.status}`);

      Swal.fire({
        title: "Re-Submitted!",
        text: "The task has been re-submitted successfully.",
        icon: "success",
        timer: 2000,
        showConfirmButton: false,
      });

      setTimeout(() => navigate("/HR-INB-001"), 2000);
    } catch (err) {
      Swal.fire({ title: "Error", text: err.message || "Failed to submit Office Order", icon: "error" });
    } finally {
      setLoading(false);
    }
  };

  /**
   * Generates a PDF preview by hitting the server-side generation endpoint with current draft state.
   */
  const handlePreview = async (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }

    setLoading(true);
    setError("");

    try {
      let currentTaskId = taskId || actualTaskData?.TaskId;
      let currentProcessId = processId || actualTaskData?.Processid || 1;
      const session_id = Cookies.get("session_id");
      if (!currentTaskId) {

        const { taskId: fetchedTaskId, processId: fetchedProcessId } =
          await fetchTaskDetails(
            record.coverpageno,
            formData.employeeid,
            false
          );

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
      const errorMessage = err.message || "An unexpected error occurred.";
      setError(errorMessage);
      Swal.fire({ title: "Preview Error", text: errorMessage, icon: "error" });
    } finally {
      setLoading(false);
    }
  };

  /** Returns from PDF preview to the edit form */
  const handleClosePreview = () => {
    setShowPreview(false);
    setPreviewData(null);
  };

  const handleCancel = () => {
    handleBack();
  };

  /** Cleanup for memory: revokes blob URL when closing the viewer */
  const handleCloseFileViewer = useCallback(() => {
    if (fileViewerData?.url) {
      URL.revokeObjectURL(fileViewerData.url);
    }
    setFileViewerData(null);
  }, [fileViewerData]);

  /** Memoized config for Header Icons */
  const headerIconConfig = useMemo(() => ({
    guidelines: true,
    video: true,
    heldoc: true,
    flowchart: true,
  }), []);

  if (loading) return <div style={loadingStyle}>Loading employee data...</div>;

  if (fileViewerData?.url) {
    return (
      <GenericFileViewerModal
        fileUrl={fileViewerData.url}
        title={fileViewerData.title}
        onClose={handleCloseFileViewer}
        loading={loading}
        mimeType={fileViewerData.mimeType}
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
    <div style={containerStyle}>
      <div style={cardStyle}>
        {/* Dynamic Header Component */}
        <HeaderSection
          processId="1"
          onProcessNameLoaded={(name) => setProcessName(name)}
          title={`${processName} Additional Details`}
          iconConfig={headerIconConfig}
          onEfileClick={handleEFile}
          showEfileButton
        />

        <EmployeeEfilePopup
          type="efile"
          open={isEfilePopupOpen}
          onClose={handleCloseEfilePopup}
          employeeId={selectedEmployeeId}
          userRole={userRole}
          sessionId={sessionId}
        />

        {error && <div style={errorBannerStyle}>{error}</div>}

        <div style={scrollContainerStyle}>
          <form onSubmit={(e) => e.preventDefault()} style={{ padding: "15px" }}>

            {/* Section: Action Buttons and Remarks */}
            <RemarksAndActions
              remarks={formData.remarks}
              onRemarksChange={(value) => {
                setFormData((prev) => ({ ...prev, remarks: value }));
                if (fieldErrors.remarks) {
                  setFieldErrors((prev) => ({ ...prev, remarks: "" }));
                }
              }}
              priority={priority}
              onPriorityChange={handlePriorityChange}
              onSave={handleSave}
              onSubmit={handleSubmit}
              onPreview={handlePreview}
              isSavedSuccessfully={isSavedSuccessfully}
              loading={loading}
              additionalDetails={true}
              remarksError={fieldErrors.remarks}
            />

            {/* Audit Section: Previous Workflow Comments */}
            <CommentsHistory
              taskId={actualTaskData?.TaskId}
              processId={actualTaskData?.Processid}
              sessionId={sessionId}
              headerColor={commentsHeaderColor}
            />

            {/* Read-Only Employee Metadata */}
            <FormSection style={readOnlySectionStyle}>
              <div style={sectionHeaderStyle}>
                <h3 style={sectionHeadingStyle}>Employee Information</h3>
              </div>
              <div style={gridRowStyle}>
                <TextField label="Employee ID" value={formData.employeeid} InputProps={{ readOnly: true }} variant="outlined" fullWidth size="small" />
                <TextField label="Employee Name" value={formData.facultyname} InputProps={{ readOnly: true }} variant="outlined" fullWidth size="small" />
                <TextField label="Department" value={formData.department} InputProps={{ readOnly: true }} variant="outlined" fullWidth size="small" />
                <TextField label="Designation" value={formData.designation} InputProps={{ readOnly: true }} variant="outlined" fullWidth size="small" />
              </div>
              <div style={gridRowStyle}>
                <TextField label="Nature of Visit" value={formData.natureofparticipation_value} InputProps={{ readOnly: true }} variant="outlined" fullWidth size="small" />
                <TextField type="date" label="Visit From" value={formData.visitfrom} InputProps={{ readOnly: true }} variant="outlined" fullWidth size="small" InputLabelProps={{ shrink: true }} />
                <TextField type="date" label="Visit To" value={formData.visitto} InputProps={{ readOnly: true }} variant="outlined" fullWidth size="small" InputLabelProps={{ shrink: true }} />
                <TextField label="Country" value={formData.country} InputProps={{ readOnly: true }} variant="outlined" fullWidth size="small" />
              </div>
            </FormSection>

            {/* Section: Collapsible Office Order Content */}
            <FormSection style={officeOrderSectionStyle}>
              <div
                style={{ ...officeOrderHeaderStyle, backgroundColor: isOfficeOrderEditable ? "#FFFBEB" : "#ECEFF1" }}
                onClick={() => setIsOfficeOrderExpanded(!isOfficeOrderExpanded)}
              >
                <div style={{ display: "flex", alignItems: "center", flexGrow: 1 }}>
                  <h3 style={{ ...sectionHeadingStyle, color: isOfficeOrderEditable ? "#9D5A00" : "#263238", marginRight: "15px" }}>
                    Office Order Content & Details
                  </h3>
                  <span style={editBadgeStyle}>{isOfficeOrderEditable ? "EDITING" : "READ-ONLY"}</span>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (isOfficeOrderEditable) { setIsOfficeOrderEditable(false); }
                      else { setIsOfficeOrderEditable(true); if (!isOfficeOrderExpanded) setIsOfficeOrderExpanded(true); }
                    }}
                    style={{ ...buttonStyle, backgroundColor: isOfficeOrderEditable ? "#EF4444" : "#10B981" }}
                  >
                    {isOfficeOrderEditable ? "Exit Edit Mode" : "Edit Content"}
                  </button>
                </div>
              </div>

              {isOfficeOrderExpanded && (
                <div style={expandedContainerStyle}>
                  <div style={{ ...gridRowStyle, gridTemplateColumns: "1fr 1fr 2fr 2fr" }}>
                    <TextField label="Ref No" name="referencenumber" value={bodyData.referencenumber} onChange={handleChange} InputProps={{ readOnly: !isOfficeOrderEditable }} fullWidth size="small" />
                    <TextField label="Date" name="Date" type="date" value={bodyData.Date} onChange={handleChange} InputProps={{ readOnly: !isOfficeOrderEditable }} fullWidth size="small" InputLabelProps={{ shrink: true }} />
                  </div>
                  <div style={gridRowTwoColumnStyles}>
                    <TextField label="Subject" name="subject" value={bodyData.subject} onChange={handleChange} multiline rows={2} InputProps={{ readOnly: !isOfficeOrderEditable }} fullWidth size="small" />
                    <TextField label="Ref" name="refsubject" value={bodyData.refsubject} onChange={handleChange} multiline rows={2} InputProps={{ readOnly: !isOfficeOrderEditable }} fullWidth size="small" />
                  </div>
                  <div style={{ marginBottom: "12px" }}>
                    <label style={labelStyle}>Body</label>
                    <TextEdit value={bodyData.body} onChange={handleBodyChange} readOnly={!isOfficeOrderEditable} />
                  </div>
                  <div style={gridRowTwoColumnStyles}>
                    <div>
                      {isOfficeOrderEditable ? (
                        <FormControl fullWidth size="small" error={!!fieldErrors.signingAuthority}>
                          <InputLabel>Signing Authority*</InputLabel>
                          <Select
                            value={formData.signingAuthority || ""}
                            label="Signing Authority*"
                            onChange={(e) => setFormData(prev => ({ ...prev, signingAuthority: e.target.value }))}
                            displayEmpty
                            sx={{ height: "52px" }}
                          >
                            {signingAuthorityOptions.map((option) => (
                              <MenuItem key={option.value} value={option.value}>{option.label}</MenuItem>
                            ))}
                          </Select>
                        </FormControl>
                      ) : (
                        <TextField label="Signing Authority*" value={signingAuthorityOptions.find(opt => opt.value === formData.signingAuthority)?.label || formData.signingAuthority || "N/A"} InputProps={{ readOnly: true }} fullWidth size="small" sx={{ "& .MuiInputBase-root": { height: "52px" } }} InputLabelProps={{ shrink: true }} />
                      )}
                    </div>
                    <div>
                      <DropdownWithCheckboxes
                        label="To Section*"
                        options={toSectionOptions}
                        value={formData.toSection}
                        onChange={handleToSectionChange}
                        disabled={!isOfficeOrderEditable}
                        error={!!fieldErrors.toSection}
                        loading={ccRolesLoading}
                        placeholder={ccRolesLoading ? "Loading roles..." : "Select options"}
                      />
                    </div>
                  </div>
                </div>
              )}
            </FormSection>
          </form>
        </div>
      </div>
    </div>
  );
};

/* Styles */
const containerStyle = { width: "100%", minHeight: "100vh", display: "flex", justifyContent: "center", alignItems: "flex-start", padding: "10px" };
const cardStyle = { width: "100%", maxWidth: "1800px", padding: "24px", borderRadius: "16px", boxShadow: "0 10px 25px rgba(0,0,0,0.1)", backgroundColor: "#fff", marginTop: "10px" };
const errorBannerStyle = { marginBottom: "16px", padding: "12px", backgroundColor: "#FEF2F2", border: "1px solid #FECACA", borderRadius: "8px", color: "#DC2626", fontSize: "14px", fontWeight: "500" };
const scrollContainerStyle = { maxHeight: "100%", overflowY: "auto", border: "1px solid #E5E7EB", borderRadius: "12px", backgroundColor: "#FFFFFF", boxShadow: "0 2px 8px rgba(0, 0, 0, 0.08)" };
const labelStyle = { display: "block", marginBottom: "6px", fontWeight: "600", color: "#374151", fontSize: "12px", textTransform: "uppercase" };
const buttonStyle = { padding: "6px 12px", border: "none", borderRadius: "4px", color: "#fff", cursor: "pointer", fontWeight: "600", fontSize: "12px" };
const gridRowStyle = { display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "12px", marginBottom: "12px" };
const gridRowTwoColumnStyles = { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "12px", width: "70%" };
const loadingStyle = { display: "flex", justifyContent: "center", alignItems: "center", height: "100vh", fontSize: "18px", color: "#6B7280" };
const sectionHeadingStyle = { margin: 0, fontSize: "16px", fontWeight: "600" };
const sectionHeaderStyle = { display: "flex", alignItems: "center", marginBottom: "16px", borderBottom: "1px solid #CFD8DC", paddingBottom: "8px" };
const readOnlySectionStyle = { marginBottom: "16px", padding: "16px", border: "1px solid #E5E7EB", borderRadius: "8px", backgroundColor: "#F9FAFB" };
const officeOrderSectionStyle = { marginBottom: "16px", border: "1px solid #CFD8DC", borderRadius: "8px", backgroundColor: "#FFFFFF", overflow: "hidden" };
const officeOrderHeaderStyle = { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 16px", cursor: "pointer" };
const expandedContainerStyle = { padding: "16px", backgroundColor: "#F9FAFB" };
const editBadgeStyle = { fontSize: "12px", fontWeight: "500", color: "#546E7A", backgroundColor: "#E0F7FA", padding: "2px 6px", borderRadius: "3px" };

export default AdditionalDetails;