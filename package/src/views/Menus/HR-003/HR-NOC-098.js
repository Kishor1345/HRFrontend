/**
 * @fileoverview NOC component for handling NOC - No Objection Certificate requests.
 * Manages form data, validation, API interactions for editing additional details for the task, submitting,
 * for NOC related to employee.
 * @module NOC
 * @author Rovita
 * @date 23/01/2026
 * @lastmodifiedby Rakshana
 * @since 1.0.0
 * @version 1.0.0
 */

import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
  useImperativeHandle,
} from "react";
import { useLocation } from "react-router-dom";
import Cookies from "js-cookie";
import TextField from "@mui/material/TextField";
import { useNavigate } from "react-router-dom";
import Alerts from "src/components/ui/Alerts.js";
import Swal from "sweetalert2";
import FormSection from "src/components/ui/TopColorCard.js"; // New import for the FormSection component
import RemarksAndActions from "src/components/Process/RemarksSections_Additional";
import {
  decryptData,
  encryptPayloadForGo,
} from "src/components/Encryption/EncryptionKey";
import HeaderSection from "src/components/Process/HeaderSection";
import { Typography, Checkbox } from "@mui/material"; // For displaying resources
import DocumentsGrid from "src/components/Process/DocumentsGrid_2.js";
import CommentsHistory from "src/components/Process/CommentsSection";
import CertificateDetailsSD from "src/views/Menus/HR-003/HR-NOC-003";
import { HostName, HostName2 } from "src/assets/host/Host";

/**
 * Helper function to retrieve a cookie value by name.
 * @param {string} name - The name of the cookie to retrieve.
 * @returns {string|null} The cookie value if found, otherwise null.
 */
const getCookie = (name) => {
  if (typeof document === "undefined") return null;
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) return parts.pop().split(";").shift();
  return null;
};

const ACTIVITY_RESOURCES_HOST = HostName2;
const ACTIVITY_RESOURCES_ENDPOINT = "/ActivityResources";
const FILE_DOWNLOAD_ENDPOINT = `${HostName2}/FileDownload`; // New Download API
const DECLARATION_MASTER_HOST = HostName2;
const DECLARATION_MASTER_ENDPOINT = "/DeclarationMaster";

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
 * Main React component for the Employee Visit Form.
 * Handles form state, data fetching, validation, saving drafts, submission
 *
 * @component
 * @param {Object} props - Component props.
 * @param {Function} [props.onClose] - Callback function to close the form/modal.
 * @param {Object} [props.record] - Initial record data containing cover page number and employee ID.
 * @param {Function} [props.onSuccess] - Optional callback on successful submission.
 * @returns {JSX.Element} The rendered form component.
 */
const AdditionalDetails = ({
  onClose,
  record,
  onSuccess,
  color,
  ref,
  taskData,
  onFormChange,
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [formData, setFormData] = useState({
    employeeid: "",
    facultyname: "",
    employeegroup: "",
    department: "",
    designation: "",
    visitfrom: "",
    visitto: "",
    natureofparticipation_value: "",
    country: "",
    countrycode: "",
    stateid: "",
    state: "",
    city: "",
    claimtype: "",
    signingAuthority: "",
    toSection: [],
    remarks: "",
    priority: "17", // Normal

    leave: "",
    certificateType: "",
    passportType: "",
    passportNumber: "",
    passportIssueDate: "",
    passportTillDate: "",
    visapassportNumber: "",
    visapassportIssueDate: "",
    visapassportTillDate: "",
    reasonForVisit: "",
    nocForDependant: false,
    nocDeclaration: [],
    DateofAppointment: "",
    dependants: [],
    certificateId: "", // Add this
    purposeId: "", // Add this
    certificate_id: "", // Add this for typeOfCertificate
    typeOfCertificate: "", // Add this if missing
    serviceOptions: "", // Add this if missing
    dependent_name: "", // Add this if missing
    school_name: "", // Add this if missing
    school_address: "", // Add this if missing
    academic_year: "", // Add this if missing
    others: "",
    institution_name: "", // Matches "Name of the Institution / Organisation"
    institution_address: "", // Matches "Address of Institution / Organisation"
    post_name: "", // Matches "Post Name"
    duration: "", // Matches "Duration"
    from_date: "", // Matches "From Date"
    to_date: "", // Matches "To Date"
    is_honorarium: "No", // Matches "Is Honorarium" (Default to "No")
    honorariumDetails: "",
  });

  const [bodyData, setBodyData] = useState({
    referenceNo: "",
    referenceDate: "",
    subject: "",
    refsubject: "",
    body: "",
    header: "",
    footer: "",
    orderNo: "",
  });

  const [isEditMode, setIsEditMode] = useState(false);
  const [originalTaskId, setOriginalTaskId] = useState(null);
  const [fetchedDraftData, setFetchedDraftData] = useState(null);
  const [isLoadingDraft, setIsLoadingDraft] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [isSavedSuccessfully, setIsSavedSuccessfully] = useState(false);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState(null);
  const [taskId, setTaskId] = useState(null);
  const [processId, setProcessId] = useState(3); // Default to 1 as per payload
  const [activityResources, setActivityResources] = useState([]);
  const [fileViewerData, setFileViewerData] = useState(null); // State for file viewer
  const [isEfilePopupOpen, setIsEfilePopupOpen] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [declarations, setDeclarations] = useState([]); // Add this state
  const [showDocumentGridAtBottom, setShowDocumentGridAtBottom] =
    useState(true);
  const [declarationContent, setDeclarationContent] = useState({
    passport: "",
    residential: "",
  });
  const [isFetchingDeclaration, setIsFetchingDeclaration] = useState(false);
  const [certificateIds, setCertificateIds] = useState({
    certificate_id: "",
    purpose_id: "",
  });
  const [originalDesignationHistory, setoriginalDesignationHistory] = useState(
    [],
  );
  const [, setIsNocInboxPath] = useState(false);
  const documentsGridRef = useRef(null);
  const isNocInboxPath = location.pathname.includes("/HR-NOC-009");
  const [sendBackToMe, setSendBackToMe] = useState(false);
  const commentsHeaderColor = "#3F51B5";

  const triggerDocumentMove = () => {
    if (!showDocumentGridAtBottom) {
      setShowDocumentGridAtBottom(true);
    }
  };

  const getRecordField = (field) =>
    record && record[field] ? record[field] : undefined;
  const sessionId = Cookies.get("session_id");
  const userRole = Cookies.get("selectedRole");
  const jwtToken = Cookies.get("HRToken");

  /**
   * Fetch Declaration Content from API based on Certificate Type and Purpose
   */
  const fetchDeclarationContent = useCallback(async () => {
    if (!formData.typeOfCertificate || !formData.certificateType) return;

    try {
      setIsFetchingDeclaration(true);
      const jwtToken = Cookies.get("HRToken");
      const sessionId = Cookies.get("session_id");

      if (!jwtToken) throw new Error("Authentication token missing.");
      if (!sessionId) throw new Error("Session ID missing.");
      const Conditions = {
        certificate_type: formData.typeOfCertificate, // e.g., "No Objection / Identity Certificate"
        purpose: formData.certificateType, // e.g., "Higher Studies" or "Passport"
      };

      const payload = {
        token: "HRFGVJISOVp1fncC",
        P_id: sessionId,
        ProcessId: 3,
        Conditions: Conditions,
      };

      const encryptedPayload = await encryptPayloadForGo(payload);

      const response = await fetch(
        `${DECLARATION_MASTER_HOST}${DECLARATION_MASTER_ENDPOINT}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${jwtToken}`,
          },
          body: JSON.stringify({ Data: encryptedPayload }),
        },
      );

      if (!response.ok) {
        throw new Error(`Declaration API error: ${response.status}`);
      }

      const encryptedResponse = await response.json();
      const encryptedData = encryptedResponse?.Data ?? encryptedResponse?.data;

      if (!encryptedData) return;

      const decryptedObj = await decryptData(encryptedData);
      let parsedResponse =
        typeof decryptedObj === "string"
          ? JSON.parse(decryptedObj)
          : decryptedObj;

      if (parsedResponse?.Status === 200) {
        const records = parsedResponse?.Data?.Records || [];
        setDeclarations(records);
      } else {
        setDeclarations([]);
      }
    } catch (err) {
      console.error("Fetch Declaration Error:", err);
      setDeclarations([]);
    } finally {
      setIsFetchingDeclaration(false);
    }
  }, [
    formData.typeOfCertificate,
    formData.certificateType,
    sessionId,
    jwtToken,
  ]);



useEffect(() => {
  if (isEditMode && declarations.length > 0) return; 

  const type = formData.typeOfCertificate;
  const purpose = formData.certificateType;
  const shouldFetch =
    (type === "No Objection / Identity Certificate" &&
      (purpose === "Passport" || purpose === "Higher Studies")) ||
    type === "Residential Certificate";

  if (shouldFetch) {
    fetchDeclarationContent();
  } else {
    if (!isEditMode) setDeclarations([]);
  }
}, [formData.typeOfCertificate, formData.certificateType, fetchDeclarationContent, isEditMode]);


  /**
   * Fetch Employee Details from API
   */
  const fetchEmployeeDetails = useCallback(async () => {
    try {
      const jwtToken = Cookies.get("HRToken");
      const sessionId = Cookies.get("session_id");
      const employeeId = Cookies.get("EmpId");

      if (!jwtToken) throw new Error("Authentication token missing.");
      if (!sessionId) throw new Error("Session ID missing.");
      if (!employeeId) throw new Error("Employee ID missing from cookies");

      const payload = {
        token: "HRFGVJISOVp1fncC",
        P_id: sessionId,
        employeeid: employeeId,
      };

      const encryptedPayload = await encryptPayloadForGo(payload);

      const response = await fetch(`${HostName}/Employeeinfo`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ Data: encryptedPayload }),
      });

      if (!response.ok)
        throw new Error(`Failed to fetch employee details: ${response.status}`);

      const encryptedResponse = await response.json();
      const encryptedData = encryptedResponse?.Data ?? encryptedResponse?.data;
      const decryptedValue = await decryptData(encryptedData);

      const parsed =
        typeof decryptedValue === "string"
          ? JSON.parse(decryptedValue)
          : decryptedValue;
      if (parsed?.Status !== 200) {
        throw new Error(parsed?.message || "Failed to fetch employee details");
      }

      const emp = parsed?.Data?.Records?.[0];
      if (!emp) throw new Error("No employee record found");
      const cleanValue = (value) => {
        if (value === null || value === undefined) return "";
        return typeof value === "string" ? value.trim() : String(value);
      };

      const convertToISODate = (ddmmyyyy) => {
        if (!ddmmyyyy) return "";
        const [dd, mm, yyyy] = ddmmyyyy.split("-");
        return `${yyyy}-${mm}-${dd}`; // YYYY-MM-DD
      };
      setFormData((prev) => ({
        ...prev,
        employeeid: cleanValue(emp.EmployeeID),
        facultyname: cleanValue(emp.EmployeeName),
        fathername: cleanValue(emp.FatherName),
        department: cleanValue(emp.Department),
        designation: cleanValue(emp.Designation),
        employeegroup: cleanValue(emp.EmployeeGroup),
        Category: cleanValue(emp.Category),
        EmployeeType: cleanValue(emp.EmployeeType),
        GradePayPayInfo: cleanValue(emp.GradePayAndPayInfo),
        spouse: cleanValue(emp.Spouse),
        DateofBirth: emp.DateOfBirth,
        DateofAppointment: emp.DateOfAppointment,
        DateofJoining: emp.DateOfJoining,
        DateofRetirement: emp.DateOfRetirement,
        DateofConfirmation: emp.DateOfConfirmation,
        DateofProbation: emp.ProbationPeriod,
        DateofAppointmentinPresentPost: emp.DateOfAppointmentInPresentPost,
        poshTrainingCompletedOn: emp.PoshTrainingCompletedOn
          ? convertToISODate(emp.PoshTrainingCompletedOn)
          : "",
        iprCompletedOn: emp.IPRCompletedOn
          ? convertToISODate(emp.IPRCompletedOn)
          : "",
        serviceAtIITM: cleanValue(emp.ServiceAtIITM),
      }));
    } catch (err) {
      console.error("API ERROR:", err);
      Swal.fire({
        title: "Error",
        text: err.message || "Failed to load employee information",
        icon: "error",
      });
    }
  }, []);

  useEffect(() => {
    if (!formData.employeeid && !loading) {
      fetchEmployeeDetails();
    }
  }, [formData.employeeid, fetchEmployeeDetails, loading]);

  const normalizeApiDate = (dateStr) => {
    if (!dateStr) return null;
    const parts = dateStr.split("-");
    if (parts.length === 3 && parts[0].length === 2) {
      return `${parts[2]}-${parts[1]}-${parts[0]}`;
    }

    return dateStr;
  };
  const formatDependentData = (dependants) => {
    if (!dependants || !Array.isArray(dependants) || dependants.length === 0) {
      return null;
    }
    const formattedDependents = dependants.map((dependent) => {
      return {
        name: dependent.name || dependent.dependentName || "",
        relation: dependent.relation || dependent.relationship || "",
        age: dependent.age || dependent.dependentAge || 0,
      };
    });

    return {
      dependents: formattedDependents,
    };
  };

  const parseApiDependentData = (apiData) => {
    if (!apiData?.dependents || !Array.isArray(apiData.dependents)) {
      return [];
    }

    return apiData.dependents.map((dep) => ({
      name: dep["01_name"] || dep.name || "",
      relation: dep["02_relation"] || dep.relation || "",
      age: dep["03_age"] || dep.age || 0,
    }));
  };
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    const selectedOption = e.target.selectedOption;

    if (name === "priority") {
      setFormData((prev) => ({ ...prev, [name]: String(value) }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
    if (name === "typeOfCertificate" && selectedOption) {
      setCertificateIds((prev) => ({
        ...prev,
        certificate_id: selectedOption.id || "",
      }));
    }

    if (name === "certificateType" && selectedOption) {
      setCertificateIds((prev) => ({
        ...prev,
        purpose_id: selectedOption.id || "",
      }));
      if (selectedOption.originalData?.certificate_id) {
        setFormData((prev) => ({
          ...prev,
          certificateId: selectedOption.originalData.certificate_id,
        }));
      }
    }
    if (name === "purposeId") {
      setCertificateIds((prev) => ({
        ...prev,
        purpose_id: value,
      }));
    }

    if (name === "certificateId") {
      setCertificateIds((prev) => ({
        ...prev,
        certificate_id: value,
      }));
    }

    if (name === "country") {
      setFormData((prev) => ({
        ...prev,
        country: value,
        countrycode: e.target.countrycode,
        state: "",
        stateid: "",
        city: "",
      }));
      return;
    }

    if (name === "state") {
      setFormData((prev) => ({
        ...prev,
        state: value,
        stateid: e.target.stateid,
        city: "",
      }));
      return;
    }

    if (name === "city") {
      setFormData((prev) => ({
        ...prev,
        city: value,
        cityid: e.target.cityid,
      }));
      return;
    }

    if (name === "is_honorarium") {
      setFormData((prev) => ({
        ...prev,
        [name]: value,
        honorariumDetails:
          value === "No" || value === "false" ? "" : prev.honorariumDetails,
      }));
      return;
    }
    if (name === "dependants") {
      setFormData((prev) => ({ ...prev, dependants: value }));
      return;
    }
    if (!isInitialLoad) setIsSavedSuccessfully(false);
    setFieldErrors((prev) => ({ ...prev, [name]: "" }));

    if (type === "checkbox") {
      setFormData((prev) => {
        const current = Array.isArray(prev.toSection) ? prev.toSection : [];
        const updated = checked
          ? [...current, value]
          : current.filter((v) => v !== value);

        if (
          !isInitialLoad &&
          JSON.stringify(current.sort()) === JSON.stringify(updated.sort())
        ) {
          return prev;
        }

        if (!isInitialLoad) setIsSavedSuccessfully(false);
        return { ...prev, toSection: updated };
      });
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const validateForm = (isDraft = false) => {
    if (isDraft) {
      const draftErrors = {};
      if (!formData.certificateType) {
        draftErrors.certificateType =
          "Certificate Type is required even for draft";
        setFieldErrors(draftErrors);

        Swal.fire({
          title: "Required Field Missing",
          text: "Certificate Type is required even for draft",
          icon: "warning",
        });
        return false;
      }

      setFieldErrors({});
      setError("");
      return true;
    }
    const validationErrors = {};
    const missingFields = [];

    const addError = (fieldName, label) => {
      validationErrors[fieldName] = `${label} is required.`;
      missingFields.push(label);
    };
    const requiredFields = {
      remarks: "Remarks",
    };

    for (const [key, label] of Object.entries(requiredFields)) {
      const value = formData[key];
      if (
        !value ||
        (Array.isArray(value) && value.length === 0) ||
        (typeof value === "string" && !value.trim())
      ) {
        addError(key, label);
      }
    }
    if (formData.certificateType === "Passport") {
      if (!formData.passportType) {
        addError("passportType", "NOC Passport for");
      }

      if (
        ["Renewal", "Additional Booklet", "Others"].includes(
          formData.passportType,
        )
      ) {
        if (!formData.passportNumber)
          addError("passportNumber", "Passport Number");
        if (!formData.passportIssueDate)
          addError("passportIssueDate", "Date of Issue");
        if (!formData.passportTillDate)
          addError("passportTillDate", "Till Date");
      }

      if (!formData.nocDeclaration) {
        addError("nocDeclaration", "Declaration");
      }
    }
    if (formData.certificateType === "Visa") {
      const visaFields = {
        passport_number: "Passport Number",
        issued_date: "Date of Issue",
        valid_till: "Till Date",
        visit_from_date: "From Date",
        visit_to_date: "To Date",
        country: "Country",
        state: "State",
        city: "City",
        purpose_of_visit: "Purpose of Visit",
      };

      for (const [key, label] of Object.entries(visaFields)) {
        if (!formData[key]) addError(key, label);
      }
    }
    if (formData.certificateType === "Outside Assignment") {
      addError("institution_name", "Institution/Organization Name");
      addError("institution_address", "Institution/Organization Address");
      addError("post_name", "Post Name");
      addError("duration", "Duration");
      addError("from_date", "From Date");
      addError("to_date", "To Date");
      const isHonorarium =
        formData.is_honorarium === "Yes" ||
        formData.is_honorarium === "true" ||
        formData.is_honorarium === true ||
        formData.is_honorarium === "1";

      if (isHonorarium) {
        addError("honorariumDetails", "Honorarium/Monetary benefit details");
      }
    }

    setFieldErrors(validationErrors);
    return true;
  };

  /**
   * Fetch Activity Resources securely from the API.
   */
  const fetchActivityResources = useCallback(async () => {
    const processId = getRecordField("ProcessId") || 3;
    const activityId = getRecordField("ActivityId") || 1;
    const pId = sessionId;

    try {
      if (!jwtToken) throw new Error("Authentication token missing.");
      if (!sessionId) throw new Error("Session ID missing.");

      const rawPayload = {
        token: "HRFGVJISOVp1fncC",
        P_id: pId, // Correctly using sessionId for P_id
        ProcessId: processId,
        ActivityId: activityId,
        session_id: sessionId,
      };

      const encryptedPayload = await encryptPayloadForGo(rawPayload);

      const response = await fetch(
        `${ACTIVITY_RESOURCES_HOST}${ACTIVITY_RESOURCES_ENDPOINT}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${jwtToken}`,
          },
          body: JSON.stringify({ Data: encryptedPayload }),
        },
      );

      if (!response.ok)
        throw new Error(`ActivityResources API error: ${response.status}`);

      const encryptedResponse = await response.json();
      const encryptedData = encryptedResponse?.Data ?? encryptedResponse?.data;
      if (!encryptedData)
        throw new Error(
          "Encrypted Data missing in ActivityResources response.",
        );

      const decryptedObj = await decryptData(encryptedData);
      const parsed =
        typeof decryptedObj === "string"
          ? JSON.parse(decryptedObj)
          : decryptedObj;

      const records = parsed?.Data?.Records ?? [];
      setActivityResources(records);
    } catch (err) {
      console.error("🔴 Fetch Activity Resources Error:", err);
    }
  }, [sessionId, getRecordField, jwtToken]);

  const actualTaskData = useMemo(() => {
    const data = taskData || location.state?.taskData || {};
    if (data.TaskId) {
      return {
        ...data,
        Processid: data.ProcessId || data.Processid || "3",
        order_type: data.order_type || data.ProcessKeyword || "NOC",
        original_order_no: data.original_order_no || data.OriginalOrderNo || "",
        ProcessKeyword: data.order_type || data.ProcessKeyword || "NOC",
        OriginalOrderNo: data.original_order_no || data.OriginalOrderNo || "",
      };
    }
    if (data.Data?.Records?.length > 0) {
      const extractedRecord = data.Data.Records[0];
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
        order_type:
          extractedRecord.order_type || extractedRecord.ProcessKeyword || "NOC",
        original_order_no:
          extractedRecord.original_order_no ||
          extractedRecord.OriginalOrderNo ||
          "",
        ProcessKeyword:
          extractedRecord.order_type || extractedRecord.ProcessKeyword || "NOC",
        OriginalOrderNo:
          extractedRecord.original_order_no ||
          extractedRecord.OriginalOrderNo ||
          "",
      };
    }
    return null;
  }, [taskData, location.state]);

  /**
   * Helper function to find a resource by its type.
   * @param {string} type - The resource_type (e.g., 'guidelines', 'video').
   * @returns {Object|null} The resource object or null.
   */
  const findResource = useCallback(
    (type) => {
      return (
        activityResources.find(
          (res) => res.resource_type?.toLowerCase() === type.toLowerCase(),
        ) || null
      );
    },
    [activityResources],
  );

  /**
   * Handles the secure file download via a dedicated API endpoint.
   * Modififed to show file in an iframe instead of downloading.
   * @param {Object} resource - The resource object with file_name and file_path.
   */
  const downloadFileHandler = useCallback(
    async (resource) => {
      setLoading(true);
      setFileViewerData(null); // Clear previous viewer data

      let urlToRevoke = null;
      try {
        const rawPayload = {
          file_name: resource.file_name,
          file_path: resource.file_path,
          token: "HRFGVJISOVp1fncC",
          Session_id: sessionId, // Use Session_id as per API spec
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

        if (!response.ok) {
          const errorText = await response.text();
          let errorMsg = `View File failed: ${response.status}.`;
          try {
            const errorJson = JSON.parse(errorText);
            errorMsg = errorJson.message || errorText;
          } catch {
            errorMsg = errorText;
          }
          throw new Error(errorMsg);
        }

        const blob = await response.blob();
        const mimeType =
          response.headers.get("Content-Type") || "application/octet-stream";
        const finalBlob = new Blob([blob], { type: mimeType });
        urlToRevoke = window.URL.createObjectURL(finalBlob);

        setFileViewerData({
          url: urlToRevoke,
          title: resource.title || resource.file_name,
          type: mimeType,
        });
      } catch (viewError) {
        console.error("Secure File View Error:", viewError);
        if (urlToRevoke) window.URL.revokeObjectURL(urlToRevoke);
        Swal.fire({
          title: "View File Failed",
          text: `Could not retrieve the file: ${viewError.message}`,
          icon: "error",
        });
      } finally {
        setLoading(false);
      }
    },
    [sessionId, jwtToken],
  );

  const getConditionChoice = () => {
    if (
      formData.typeOfCertificate === "Forwarding of Application" &&
      formData.certificateType === "Intimation"
    ) {
      const selectedOptions = [];

      if (formData.is_service_certificate_needed) {
        selectedOptions.push("Service Certificate");
      }
      if (formData.is_vigilance_certificate_needed) {
        selectedOptions.push("Vigilance Certificate");
      }
      if (formData.is_noc_needed) {
        selectedOptions.push("No Objection Certificate");
      }
      if (formData.is_forward_by_email) {
        selectedOptions.push("Application Forwarding (By Post/ Email)");
      }
      if (selectedOptions.length === 0) {
        return "Intimation";
      }
      return selectedOptions.join(",");
    }
    if (
      formData.typeOfCertificate === "No Objection / Identity Certificate" &&
      formData.certificateType === "Outside Assignment"
    ) {
      const selectedOptions = ["Outside Assignment"];
      if (
        formData.is_honorarium === true ||
        String(formData.is_honorarium) === "1" ||
        String(formData.is_honorarium) === "true"
      ) {
        selectedOptions.push("IsHonorium");
      }

      return selectedOptions.join("_");
    }
    return formData.certificateType || "";
  };

  const formatDateDDMMYYYY = (dateStr) => {
    if (!dateStr || dateStr.trim() === "") return null;
    if (typeof dateStr === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      const [year, month, day] = dateStr.split("-");
      return `${day}/${month}/${year}`;
    }
    try {
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) return null;
      const dd = String(date.getDate()).padStart(2, "0");
      const mm = String(date.getMonth() + 1).padStart(2, "0");
      const yyyy = date.getFullYear();
      return `${dd}/${mm}/${yyyy}`;
    } catch {
      return null;
    }
  };


const formatDesignationDataForApi = (records) => {
    if (!records || !Array.isArray(records) || records.length === 0) {
      return null;
    }

    return records.map((record) => {
      if (!record || typeof record !== "object") {
        return { "01_post": "-", "02_from": "", "03_to": "" };
      }
      const postName =
        record.post || record.post_name || record.postName || record["01_post"] || "-";
      const fromYear = 
        record.from || record.from_date || record.fromDate || record["02_from"] || "-";
      const toYear = 
        record.to || record.to_date || record.toDate || record["03_to"] || "-";

      return {
        "01_post": postName,
        "02_from": fromYear,
        "03_to": toYear,
      };
    });
  };
  

const handleSave = async (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }

    if (!certificateIds.purpose_id && formData.certificateType) {
      console.warn(
        "⚠️ purpose_id is empty but certificateType is selected:",
        formData.certificateType,
      );
      const purposeId =
        certificateIds.purpose_id ||
        (formData.certificateType === "Passport"
          ? "passport_purpose_id"
          : formData.certificateType === "Visa"
            ? "visa_purpose_id"
            : formData.certificateType === "Higher Studies"
              ? "hs_purpose_id"
              : formData.certificateType === "Outside Assignment"
                ? "oa_purpose_id"
                : "");

      setCertificateIds((prev) => ({
        ...prev,
        purpose_id: purposeId,
      }));
    }
    if (!validateForm(false)) return;
    if (
      documentsGridRef.current &&
      documentsGridRef.current.validate &&
      !documentsGridRef.current.validate()
    ) {
      Swal.fire({
        title: "Missing Documents",
        text: "Please upload all mandatory documents before submitting.",
        icon: "warning",
      });
      return;
    }

    try {
      setLoading(true);
      setError("");

      const jwtToken = Cookies.get("HRToken");
      const sessionId = Cookies.get("session_id");
      const userId = Cookies.get("EmpId");
      const userRole = Cookies.get("selectedRole");

      if (!jwtToken || !sessionId || !userId) {
        throw new Error("Authentication/session missing");
      }
      const certificateId =
        certificateIds.certificate_id || formData.certificateId || "";
      const purposeId = certificateIds.purpose_id || formData.purposeId || "";
      let taskIdValue = taskId;
      if (
        taskIdValue &&
        taskIdValue !== "" &&
        taskIdValue !== "null" &&
        taskIdValue !== "undefined"
      ) {
        taskIdValue = parseInt(taskIdValue, 10);
      } else {
        taskIdValue = null;
      }

      const pConditions = {
        EmployeeGroup: formData.employeegroup || "",
        purpose: formData.certificateType || "",
        certificate_type: formData.typeOfCertificate || "",
      };
      const pResDepInfo =
        formData.typeOfCertificate === "Residential Certificate"
          ? formatDependentData(formData.dependants)
          : null;
      const formatDateForApi = (dateStr) => {
        if (!dateStr || dateStr.trim() === "") return null;
        try {
          const date = new Date(dateStr);
          if (isNaN(date.getTime())) return null;
          return date.toISOString().split("T")[0]; // Returns YYYY-MM-DD
        } catch {
          return null;
        }
      };

      const formattedDesignationHistory = formatDesignationDataForApi(
        formData.prev_desig || originalDesignationHistory,
      );
      const pChoiceValue = getConditionChoice();
      const requestpayload = {
        token: "HRFGVJISOVp1fncC",
        P_id: sessionId,
        typeofsubmit: "draft",
        p_process_id: 3,
        p_employee_id: formData.employeeid,
        p_employee_name: formData.facultyname,
        p_certificate_type: certificateId ? parseInt(certificateId, 10) : null,
        p_certificate_type: certificateId
          ? parseInt(certificateId, 10)
          : formData.certificateId
            ? parseInt(formData.certificateId, 10)
            : null,

        p_purpose: purposeId
          ? parseInt(purposeId, 10)
          : formData.purposeId
            ? parseInt(formData.purposeId, 10)
            : null,
        p_service_at_iitm: formData.serviceAtIITM || "",
        p_task_status_id: 22,
        p_activity_seq_no: parseInt(actualTaskData?.ActivitySeqNo),
        p_current_activity_seq_no: parseInt(actualTaskData?.ActivitySeqNo),
        
        p_is_task_approved: 1,
        p_is_task_return: 0,
        p_role: null,
        p_requested_user: null,
        p_return_to_role: null,
        p_return_to_user: null,
        p_send_back_to_me: false,
        p_send_back_to_user: null,
        p_initiated_by: userId,
        p_current_user: userId,
        p_status: 1,
        p_badge: 17,
        p_priority: Number(formData.priority || 17),
        p_starred: 0,
        p_comment: formData.remarks || "",
        p_comment_user: userId,
        p_user_id: userId,
        p_user_role: userRole,
        p_reject_role: "",
        p_conditions: pConditions, // Proper JSON object
        p_choice: pChoiceValue,
        p_task_id: isEditMode && originalTaskId ? originalTaskId : null,
        p_pass_noc_for: formData.passportType || "",
        p_pass_no: formData.passportNumber || "",
        p_pass_issue: formatDateForApi(formData.passportIssueDate),
        p_pass_valid: formatDateForApi(formData.passportTillDate),
        p_pass_decl: formData.nocDeclaration ? 1 : 0,
        p_pass_other:
          formData.typeOfCertificate ===
            "No Objection / Identity Certificate" &&
          formData.certificateType === "Others"
            ? formData.others || null
            : null,
        p_serv_other:
          formData.typeOfCertificate === "Service Certificate" &&
          formData.certificateType === "Others"
            ? formData.others || null
            : null,
        p_visa_pass_no: formData.passport_number || "",
        p_visa_issue: formatDateForApi(formData.issued_date),
        p_visa_valid: formatDateForApi(formData.valid_till),
        p_visa_from: formatDateForApi(formData.visit_from_date),
        p_visa_to: formatDateForApi(formData.visit_to_date),
        p_visa_country: formData.country || "",
        p_visa_state: formData.state || "",
        p_visa_city: formData.city || "",
        p_visa_purpose: formData.purpose_of_visit || "",
        p_visa_fin_assist: formData.financialassistance || "",
        p_visa_proj_type: formData.financialDetails || "",
        p_assign_to: userId,
        p_assigned_role: null,
        p_hs_programme: formData.programme || "",
        p_hs_mode: formData.mode_of_study || "",
        p_hs_duration: formData.duration || "",
        p_hs_univ: formData.university_name || "",
        p_hs_prospectus: 0,
        p_hs_duty_affect: 0,
        p_hs_hod_rec: 0,

        p_oa_inst_name: formData.institution_name || "",
        p_oa_inst_addr: formData.institution_address || "",
        p_oa_post_name: formData.post_name || "",
        p_oa_is_hon:
          formData.is_honorarium === "Yes" ||
          formData.is_honorarium === "true" ||
          formData.is_honorarium === true
            ? 1
            : 0,

        p_oa_hon_details: formData.honorariumDetails || "",
        p_oa_duration: formData.duration ? parseInt(formData.duration) || 0 : 0,
        p_oa_from: formatDateDDMMYYYY(formData.from_date),
        p_oa_to: formatDateDDMMYYYY(formData.to_date),
        p_res_addr: formData.residential_address || "",
        p_res_purpose: formData.certificateType || "",
        p_res_other:
          formData.typeOfCertificate === "Residential Certificate" &&
          formData.certificateType === "Others"
            ? formData.others || null
            : null,
        p_res_dep_info: pResDepInfo, // null instead of empty array
        p_res_decl: formData.is_declaration ? 1 : 0,
        p_serv_dep_name: formData.dependent_name || "",
        p_serv_school_name: formData.school_name || "",
        p_serv_school_addr: formData.school_address || "",
        p_serv_acad_year: formData.academic_year || "",

        p_fa_data: {
          adv_no: formData.advertisement_no,
          adv_date: formData.advertisement_date,
          post_name: formData.post_name,
          inst_name: formData.institution_name,
          prev_desig: formattedDesignationHistory || [], 
          last_date: formData.last_date_for_application,
          nature_post: formData.nature_of_post_applied,
          post_under: formData.post_applied_under,
          position_details: formData.position_details,
          entry_service_date: normalizeApiDate(formData.DateofJoining),
          apps_yearly: formData.applicationsForwardedYearly,
          training_2yrs: formData.trainingProgramsLastTwoYears,
          posh_training: formatDateForApi(
            normalizeApiDate(formData.poshTrainingCompletedOn),
          ),
          previous_ipr: formatDateForApi(
            normalizeApiDate(formData.iprCompletedOn),
          ),
          need_cert: formData.is_service_certificate_needed ? 1 : 0,
          need_vigilance: formData.is_vigilance_certificate_needed ? 1 : 0,
          need_noc: formData.is_noc_needed ? 1 : 0,
          forward_by_post: formData.is_forward_by_email ? 1 : 0,
        },
      };
      try {
        JSON.stringify(requestpayload);
      } catch (jsonError) {
        console.error("Invalid JSON in payload:", jsonError);
        throw new Error("Invalid data format in form");
      }
      const encryptedPayload = await encryptPayloadForGo(requestpayload);
      const multipartData = new FormData();
      multipartData.append("Data", encryptedPayload);
      if (documentsGridRef.current?.getFiles) {
        const allFiles = documentsGridRef.current.getFiles();

        allFiles.forEach((doc, index) => {
          if (doc.file) {
            multipartData.append("file", doc.file, doc.file.name);
          }
        });
      }
      const response = await fetch(`${HostName}/nocsubmit`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${jwtToken}`,
        },
        body: multipartData,
      });

      const responseText = await response.text();
      if (!response.ok) {
        let errorMessage = `Failed to submit NOC (${response.status})`;
        try {
          const errorJson = JSON.parse(responseText);
          errorMessage =
            errorJson.Message ||
            errorJson.message ||
            errorJson.Data?.status_message ||
            errorMessage;
        } catch {
          errorMessage = responseText || errorMessage;
        }
        throw new Error(errorMessage);
      }
      const parsedResponse = JSON.parse(responseText);
      if (parsedResponse?.Data) {
        try {
          const decryptedData = await decryptData(parsedResponse.Data);
          const finalResponse =
            typeof decryptedData === "string"
              ? JSON.parse(decryptedData)
              : decryptedData;
        } catch (decryptError) {
          console.error("Decryption error:", decryptError);
        }
      }
      setIsSavedSuccessfully(true);
      await Swal.fire({
        title: "Submitted!",
        text: "The NOC request and documents have been saved as draft successfully.",
        icon: "success",
        timer: 3000,
        showConfirmButton: false,
      });
    } catch (err) {
      console.error("Submit Error:", err);
      setError(err.message || "Failed to submit NOC");
      Swal.fire({
        title: "Error",
        text: err.message.includes("pq:")
          ? "Database error: Invalid data format. Please check all fields."
          : err.message || "Failed to submit",
        icon: "error",
      });
    } finally {
      setLoading(false);
    }
  };


  useEffect(() => {
    const determineMode = () => {
      const isNocInboxPath = location.pathname.includes("/HR-NOC-009");
      setIsNocInboxPath(isNocInboxPath); // Store this in state
      const taskIdFromLocation =
        location.state?.taskData?.TaskId || location.state?.taskId;

      const taskIdFromProps = taskData?.TaskId;

      if (isNocInboxPath || taskIdFromLocation || taskIdFromProps) {
        setIsEditMode(true);
        const taskId = taskIdFromLocation || taskIdFromProps;
        if (taskId) {
          setTaskId(taskId);
          setOriginalTaskId(taskId);
        }
        return true;
      }
      setIsEditMode(false);
      return false;
    };

    determineMode();
  }, [location, taskData]);
  const fetchDraftData = useCallback(
    async (taskId) => {
      if (!taskId || !isEditMode) return;

      setIsLoadingDraft(true);
      try {
        const jwtToken = Cookies.get("HRToken");
        const sessionId = Cookies.get("session_id");

        if (!jwtToken || !sessionId) {
          throw new Error("Authentication/session missing");
        }

        const payload = {
          token: "HRFGVJISOVp1fncC",
          P_id: sessionId,
          task_id: taskId,
        };

        const encryptedPayload = await encryptPayloadForGo(payload);

        const response = await fetch(`${HostName}/noc_approver`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${jwtToken}`,
          },
          body: JSON.stringify({ Data: encryptedPayload }),
        });

        if (!response.ok) {
          throw new Error(`Failed to fetch draft data: ${response.status}`);
        }

        const encryptedResponse = await response.json();
        const encryptedData =
          encryptedResponse?.Data ?? encryptedResponse?.data;

        if (!encryptedData) {
          throw new Error("No encrypted data in response");
        }

        const decryptedObj = await decryptData(encryptedData);
        const parsedResponse =
          typeof decryptedObj === "string"
            ? JSON.parse(decryptedObj)
            : decryptedObj;

        if (parsedResponse?.Status !== 200) {
          throw new Error(
            parsedResponse?.message || "Failed to fetch draft data",
          );
        }

        const records = parsedResponse?.Data?.Records;
        if (records && records.length > 0) {
          const draftData = records[0];
          setFetchedDraftData(draftData);
          populateFormWithDraftData(draftData);
          return draftData;
        }
        return null;
      } catch (error) {
        console.error("Error fetching draft data:", error);
        Swal.fire({
          title: "Error",
          text: `Failed to load draft data: ${error.message}`,
          icon: "error",
        });
        return null;
      } finally {
        setIsLoadingDraft(false);
      }
    },
    [isEditMode],
  );



const populateFormWithDraftData = useCallback((draftData) => {
    if (!draftData) return;

    /**
     * Helper to ensure dates are in YYYY-MM-DD format for HTML5 Date inputs
     */
    const formatDateForInput = (dateStr) => {
      if (!dateStr) return "";
      if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;

      try {
        const date = new Date(dateStr);
        if (isNaN(date.getTime())) {
          if (typeof dateStr === "string" && dateStr.includes("-")) {
            const parts = dateStr.split("-");
            if (parts.length === 3 && parts[0].length === 2) {
              return `${parts[2]}-${parts[1].padStart(2, "0")}-${parts[0].padStart(2, "0")}`;
            }
          }
          return dateStr;
        }
        return date.toISOString().split("T")[0];
      } catch {
        return dateStr;
      }
    };

    const certDetails = draftData.certificate_details || {};
    const apiDeclarations = draftData.declaration_details || [];
    const formattedDeclarations = apiDeclarations.map((dec) => ({
      id: dec.declaration_id,      // Using declaration_id as the unique ID
      content: dec.declaration_content, // The HTML string
    }));
    setDeclarations(formattedDeclarations);
    const autoCheckedDeclarationIds = apiDeclarations.map((dec) => 
      dec.declaration_id.toString()
    );
    let dependentsData = [];
    if (certDetails.dependent_info?.dependents) {
      dependentsData = certDetails.dependent_info.dependents.map((dep) => ({
        name: dep["01_name"] || dep.name || "",
        relation: dep["02_relation"] || dep.relation || "",
        age: dep["03_age"] || dep.age || 0,
      }));
    }
    const mappedData = {
      employeeid: draftData.EmployeeId || draftData.employee_id || "",
      facultyname: draftData["Employee Name"] || draftData.employee_name || "",
      fathername: draftData["Father's Name"] || "",
      spouse: draftData["Spouse"] || draftData.spouse || "",
      department: draftData.Department || "",
      designation: draftData.Designation || "",
      employeegroup: draftData["Employee Group"] || "",
      Category: draftData.Category || "",
      EmployeeType: draftData["Employee Type"] || "",
      GradePayPayInfo: draftData["Grade Pay & Pay Info"] || "",
      DateofBirth: formatDateForInput(draftData["Date of Birth"]),
      DateofAppointment: formatDateForInput(draftData["Date of Appointment"]),
      DateofJoining: formatDateForInput(draftData["Date of Joining"]),
      DateofRetirement: formatDateForInput(draftData["Date of Retirement"]),
      DateofConfirmation: formatDateForInput(draftData["Date of Confirmation"]),
      DateofProbation: draftData["Probation Period"] || "",
      DateofAppointmentinPresentPost: formatDateForInput(
        draftData["Date of Appointment in Present Post"]
      ),
      poshTrainingCompletedOn: formatDateForInput(
        draftData["Posh Training Completed On"]
      ),
      iprCompletedOn: formatDateForInput(draftData["IPR Completed On"]),
      serviceAtIITM: draftData["Service at IITM"] || draftData.service_at_iitm || "",
      typeOfCertificate: certDetails.certificate_type_name || "",
      certificateType: certDetails.purpose_name || "",
      certificateId: certDetails.certificate_type?.toString() || "",
      purposeId: certDetails.purpose?.toString() || "",
      priority: certDetails.priority?.toString() || "17",
      remarks: draftData.comment || "",
      nocDeclaration: autoCheckedDeclarationIds,
      institution_name: certDetails.institution_name || "",
      institution_address: certDetails.institution_address || "",
      post_name: certDetails.post_name || "",
      duration: certDetails.duration || "",
      from_date: formatDateForInput(certDetails.from_date),
      to_date: formatDateForInput(certDetails.to_date),
      is_honorarium:
        certDetails.is_honorarium === 1 || certDetails.is_honorarium === "1"
          ? "Yes"
          : "No",
      honorariumDetails: certDetails.honorarium_details || "",
      passport_number: draftData.passport_number || "",
      issued_date: formatDateForInput(draftData.issued_date),
      valid_till: formatDateForInput(draftData.valid_till),
      visit_from_date: formatDateForInput(draftData.visit_from_date),
      visit_to_date: formatDateForInput(draftData.visit_to_date),
      country: draftData.country || "",
      state: draftData.state || "",
      city: draftData.city || "",
      purpose_of_visit: draftData.purpose_of_visit || "",
      financialassistance: draftData.financial_assistance || "",
      financialDetails: draftData.project_type || "",
      passportType: draftData.pass_noc_for || "",
      passportNumber: draftData.pass_no || "",
      passportIssueDate: formatDateForInput(draftData.pass_issue),
      passportTillDate: formatDateForInput(draftData.pass_valid),
      dependants: dependentsData,
      residential_address: certDetails.residential_address || "",
      others: draftData.pass_other || draftData.res_other || draftData.serv_other || "",
    };
    setFormData((prev) => ({
      ...prev,
      ...mappedData,
    }));

    setCertificateIds({
      certificate_id: certDetails.certificate_type?.toString() || "",
      purpose_id: certDetails.purpose?.toString() || "",
    });

    if (certDetails.task_id) {
      setTaskId(certDetails.task_id);
      setOriginalTaskId(certDetails.task_id);
    }
  }, [setDeclarations]);


  useEffect(() => {
    if (isEditMode && taskId) {
      fetchDraftData(taskId);
    }
  }, [isEditMode, taskId, fetchDraftData]);
  useEffect(() => {
    if (
      formData.certificateId &&
      formData.certificateId !== certificateIds.certificate_id
    ) {
      setCertificateIds((prev) => ({
        ...prev,
        certificate_id: formData.certificateId,
      }));
    }

    if (
      formData.purposeId &&
      formData.purposeId !== certificateIds.purpose_id
    ) {
      setCertificateIds((prev) => ({
        ...prev,
        purpose_id: formData.purposeId,
      }));
    }
  }, [formData.certificateId, formData.purposeId]);


const handleSubmit = async (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }

    if (!certificateIds.purpose_id && formData.certificateType) {
      console.warn(
        "⚠️ purpose_id is empty but certificateType is selected:",
        formData.certificateType,
      );
      const purposeId =
        certificateIds.purpose_id ||
        (formData.certificateType === "Passport"
          ? "passport_purpose_id"
          : formData.certificateType === "Visa"
            ? "visa_purpose_id"
            : formData.certificateType === "Higher Studies"
              ? "hs_purpose_id"
              : formData.certificateType === "Outside Assignment"
                ? "oa_purpose_id"
                : "");

      setCertificateIds((prev) => ({
        ...prev,
        purpose_id: purposeId,
      }));
    }
    if (!validateForm(false)) return;
    if (
      documentsGridRef.current &&
      documentsGridRef.current.validate &&
      !documentsGridRef.current.validate()
    ) {
      Swal.fire({
        title: "Missing Documents",
        text: "Please upload all mandatory documents before submitting.",
        icon: "warning",
      });
      return;
    }

    try {
      setLoading(true);
      setError("");

      const jwtToken = Cookies.get("HRToken");
      const sessionId = Cookies.get("session_id");
      const userId = Cookies.get("EmpId");
      const userRole = Cookies.get("selectedRole");

      if (!jwtToken || !sessionId || !userId) {
        throw new Error("Authentication/session missing");
      }
      const certificateId =
        formData.certificateId || certificateIds.certificate_id || "";
      const purposeId = formData.purposeId || certificateIds.purpose_id || "";
      let taskIdValue = taskId;
      if (
        taskIdValue &&
        taskIdValue !== "" &&
        taskIdValue !== "null" &&
        taskIdValue !== "undefined"
      ) {
        taskIdValue = parseInt(taskIdValue, 10);
      } else {
        taskIdValue = null;
      }

      const pConditions = {
        EmployeeGroup: formData.employeegroup || "",
        purpose: formData.certificateType || "",
        certificate_type: formData.typeOfCertificate || "",
      };

      const pChoiceValue = getConditionChoice();
      const pResDepInfo =
        formData.typeOfCertificate === "Residential Certificate"
          ? formatDependentData(formData.dependants)
          : null;
      const formatDateForApi = (dateStr) => {
        if (!dateStr || dateStr.trim() === "") return null;
        try {
          const date = new Date(dateStr);
          if (isNaN(date.getTime())) return null;
          return date.toISOString().split("T")[0]; // Returns YYYY-MM-DD
        } catch {
          return null;
        }
      };


       const formattedDesignationHistory = formatDesignationDataForApi(
        formData.prev_desig || originalDesignationHistory,
      );

      const requestpayload = {
        token: "HRFGVJISOVp1fncC",
        P_id: sessionId,
        typeofsubmit: "submit",
        p_process_id: 3,
        p_employee_id: formData.employeeid,
        p_employee_name: formData.facultyname,
        p_certificate_type: certificateId ? parseInt(certificateId, 10) : null,
        p_purpose: purposeId ? parseInt(purposeId, 10) : null,
        p_service_at_iitm: formData.serviceAtIITM || "",
        p_task_status_id: 4,
        p_activity_seq_no: parseInt(actualTaskData?.ActivitySeqNo),
        p_current_activity_seq_no: parseInt(actualTaskData?.ActivitySeqNo),
        
        p_is_task_approved: 1,
        p_is_task_return: 0,
        p_role: null,
        p_requested_user: null,
        p_return_to_role: null,
        p_return_to_user: null,
        p_send_back_to_me: false,
        p_send_back_to_user: null,
        p_initiated_by: userId,
        p_current_user: userId,
        p_status: 1,
        p_badge: 17,
        p_priority: Number(formData.priority || 17),
        p_starred: 0,
        p_comment: formData.remarks || "",
        p_comment_user: userId,
        p_user_id: userId,
        p_user_role: userRole,
        p_reject_role: "",
        p_conditions: pConditions, // Proper JSON object
        p_choice: pChoiceValue,
        p_task_id: isEditMode && originalTaskId ? originalTaskId : null,
        p_pass_noc_for: formData.passportType || "",
        p_pass_no: formData.passportNumber || "",
        p_pass_issue: formatDateForApi(formData.passportIssueDate),
        p_pass_valid: formatDateForApi(formData.passportTillDate),
        p_pass_decl: formData.nocDeclaration ? 1 : 0,
        p_pass_other:
          formData.typeOfCertificate ===
            "No Objection / Identity Certificate" &&
          formData.certificateType === "Others"
            ? formData.others || null
            : null,
        p_serv_other:
          formData.typeOfCertificate === "Service Certificate" &&
          formData.certificateType === "Others"
            ? formData.others || null
            : null,
        p_visa_pass_no: formData.passport_number || "",
        p_visa_issue: formatDateForApi(formData.issued_date),
        p_visa_valid: formatDateForApi(formData.valid_till),
        p_visa_from: formatDateForApi(formData.visit_from_date),
        p_visa_to: formatDateForApi(formData.visit_to_date),
        p_visa_country: formData.country || "",
        p_visa_state: formData.state || "",
        p_visa_city: formData.city || "",
        p_visa_purpose: formData.purpose_of_visit || "",
        p_visa_fin_assist: formData.financialassistance || "",
        p_visa_proj_type: formData.financialDetails || "",
        p_assign_to: "",
        p_assigned_role: null,
        p_hs_programme: formData.programme || "",
        p_hs_mode: formData.mode_of_study || "",
        p_hs_duration: formData.duration || "",
        p_hs_univ: formData.university_name || "",
        p_hs_prospectus: 0,
        p_hs_duty_affect: 0,
        p_hs_hod_rec: 0,

        p_oa_inst_name: formData.institution_name || "",
        p_oa_inst_addr: formData.institution_address || "",
        p_oa_post_name: formData.post_name || "",
        p_oa_is_hon:
          formData.is_honorarium === "Yes" ||
          formData.is_honorarium === "true" ||
          formData.is_honorarium === true
            ? 1
            : 0,

        p_oa_hon_details: formData.honorariumDetails || "",
        p_oa_duration: formData.duration ? parseInt(formData.duration) || 0 : 0,
        p_oa_from: formatDateDDMMYYYY(formData.from_date),
        p_oa_to: formatDateDDMMYYYY(formData.to_date),
        p_res_addr: formData.residential_address || "",
        p_res_purpose: formData.certificateType || "",
        p_res_other:
          formData.typeOfCertificate === "Residential Certificate" &&
          formData.certificateType === "Others"
            ? formData.others || null
            : null,
        p_res_dep_info: pResDepInfo, // null instead of empty array
        p_res_decl: formData.is_declaration ? 1 : 0,
        p_serv_dep_name: formData.dependent_name || "",
        p_serv_school_name: formData.school_name || "",
        p_serv_school_addr: formData.school_address || "",
        p_serv_acad_year: formData.academic_year || "",

        p_fa_data: {
          adv_no: formData.advertisement_no,
          adv_date: formatDateForApi(formData.advertisement_date),
          post_name: formData.post_name,
          inst_name: formData.institution_name,
          prev_desig: formattedDesignationHistory || [], 
          last_date: formatDateForApi(formData.last_date_for_application),
          nature_post: formData.nature_of_post_applied,
          post_under: formData.post_applied_under,
          position_details: formData.position_details,
          entry_service_date: formatDateForApi(
            normalizeApiDate(formData.DateofJoining),
          ),
          apps_yearly: formData.applicationsForwardedYearly,
          training_2yrs: formData.trainingProgramsLastTwoYears,
          posh_training: formatDateForApi(
            normalizeApiDate(formData.poshTrainingCompletedOn),
          ),
          previous_ipr: formatDateForApi(
            normalizeApiDate(formData.iprCompletedOn),
          ),
          need_cert: formData.is_service_certificate_needed ? 1 : 0,
          need_vigilance: formData.is_vigilance_certificate_needed ? 1 : 0,
          need_noc: formData.is_noc_needed ? 1 : 0,
          forward_by_post: formData.is_forward_by_email ? 1 : 0,
        },
      };
      try {
        JSON.stringify(requestpayload);
      } catch (jsonError) {
        console.error("Invalid JSON in payload:", jsonError);
        throw new Error("Invalid data format in form");
      }
      const encryptedPayload = await encryptPayloadForGo(requestpayload);
      const multipartData = new FormData();
      multipartData.append("Data", encryptedPayload);
      if (documentsGridRef.current?.getFiles) {
        const allFiles = documentsGridRef.current.getFiles();

        allFiles.forEach((doc, index) => {
          if (doc.file) {
            multipartData.append("file", doc.file, doc.file.name);
          }
        });
      }

      const response = await fetch(`${HostName}/nocsubmit`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${jwtToken}`,
        },
        body: multipartData,
      });

      const responseText = await response.text();

      if (!response.ok) {
        let errorMessage = `Failed to submit NOC (${response.status})`;
        try {
          const errorJson = JSON.parse(responseText);
          errorMessage =
            errorJson.Message ||
            errorJson.message ||
            errorJson.Data?.status_message ||
            errorMessage;
        } catch {
          errorMessage = responseText || errorMessage;
        }
        throw new Error(errorMessage);
      }
      const parsedResponse = JSON.parse(responseText);
      if (parsedResponse?.Data) {
        try {
          const decryptedData = await decryptData(parsedResponse.Data);
          const finalResponse =
            typeof decryptedData === "string"
              ? JSON.parse(decryptedData)
              : decryptedData;
        } catch (decryptError) {
          console.error("Decryption error:", decryptError);
        }
      }
      setIsSavedSuccessfully(true);
      await Swal.fire({
        title: "Submitted!",
        text: "The NOC request has been submitted successfully.",
        icon: "success",
        timer: 3000,
        showConfirmButton: false,
        willClose: () => {
          navigate("/HR-INB-001");
        },
      });

      navigate("/HR-INB-001");
    } catch (err) {
      console.error("Submit Error:", err);
      setError(err.message || "Failed to submit NOC");
      Swal.fire({
        title: "Error",
        text: err.message.includes("pq:")
          ? "Database error: Invalid data format. Please check all fields."
          : err.message || "Failed to submit",
        icon: "error",
      });
    } finally {
      setLoading(false);
    }
  };


  useEffect(() => {
    fetchEmployeeDetails(); // 🔥 GET EMPLOYEE DETAILS ON LOAD
  }, [fetchEmployeeDetails]);

  useEffect(() => {
    const initializeData = async () => {
      if (isInitialLoad && record?.coverpageno && record?.employeeid) {
        setLoading(true);
        await fetchAllData(record.coverpageno, record.employeeid);
        await fetchActivityResources();

        setIsInitialLoad(false);
        setLoading(false);
      }
    };
    initializeData();
  }, [record, sessionId, isInitialLoad, fetchActivityResources]); // Added fetchActivityResources dependency



const renderDeclarationSection = () => {
  if (declarations.length === 0) return null;

  return (
    <FormSection sx={{ marginBottom: "20px" }}>
      <h3 style={sectionHeadingStyle}>Declaration</h3>

      <div
        style={{
          marginTop: "10px",
          padding: "24px",
          border: "1px solid #E0E0E0",
          borderRadius: "8px",
          backgroundColor: "#FAFAFA",
        }}
      >
        {declarations.map((dec, index) => {
          const hasHeader = dec.content?.includes("<strong>I certify that:</strong>");
          const isChecked = formData.nocDeclaration?.includes(dec.id?.toString());
          
          let displayContent = dec.content;
          if (hasHeader) {
            displayContent = dec.content.replace(/<p><strong>I certify that:<\/strong><\/p>/g, "").trim();
          }

          return (
            <div key={dec.id || index}>
              {index === 0 && hasHeader && (
                <div
                  style={{
                    marginBottom: "16px",
                    paddingBottom: "8px",
                    borderBottom: "1px solid #E5E7EB",
                    fontSize: "15px",
                    fontWeight: "600",
                    color: "#1F2937",
                  }}
                >
                  I certify that:
                </div>
              )}

              <div
                style={{
                  display: "flex",
                  alignItems: "flex-start", // Keeps checkbox at top for multi-line
                  gap: "12px",
                  marginBottom: index < declarations.length - 1 ? "12px" : "0",
                }}
              >
                {/* 1. Checkbox Wrapper with precise top padding */}
                <div style={{ display: "flex", alignItems: "center", paddingTop: "5px" }}> 
                  <Checkbox
                    checked={Boolean(isChecked)}
                    disabled={isNocInboxPath}
                    onChange={(e) => {
                      const id = dec.id.toString();
                      const updated = e.target.checked
                        ? [...(formData.nocDeclaration || []), id]
                        : (formData.nocDeclaration || []).filter((x) => x !== id);

                      setFormData((prev) => ({ ...prev, nocDeclaration: updated }));
                    }}
                    sx={{
                      padding: 0,
                      color: isChecked ? "#10B981" : "#9CA3AF",
                      "&.Mui-checked": { color: "#10B981" },
                    }}
                  />
                </div>

                {/* 2. Content Wrapper with Reset Styles */}
                <div
                  className="declaration-text"
                  style={{
                    flex: 1,
                    fontSize: "14.5px",
                    lineHeight: "1.6",
                    color: "#374151",
                    /* 🔥 CSS RESET: This forces the inner <p> tags to align with the checkbox */
                    display: "block",
                  }}
                >
                   {/* We use a style tag to target the inner HTML tags like <p> */}
                   <style>{`
                      .declaration-text p {
                        margin: 0 !important;
                        padding: 0 !important;
                        display: inline; /* Makes text flow next to checkbox correctly */
                      }
                      .declaration-text {
                        padding-top: 4px; /* Tiny adjustment to match checkbox baseline */
                      }
                   `}</style>
                   <div dangerouslySetInnerHTML={{ __html: displayContent }} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </FormSection>
  );
};

  /**
   * Closes the file viewer modal and revokes the URL.
   */
  const handleCloseFileViewer = useCallback(() => {
    if (fileViewerData?.url) {
      window.URL.revokeObjectURL(fileViewerData.url); // Revoke the created URL
    }
    setFileViewerData(null);
  }, [fileViewerData]);

  const getEmployeeIdFromContext = () => {
    return formData.employeeid || "";
  };

  {
    loading && isInitialLoad && (
      <div style={loadingStyle}>Loading employee data...</div>
    );
  }

  {
    fileViewerData?.url && (
      <GenericFileViewerModal
        fileUrl={fileViewerData.url}
        title={fileViewerData.title}
        onClose={handleCloseFileViewer}
        loading={loading}
      />
    );
  }

  useEffect(() => {
    if (taskId) {
      setInternalApiPayload((prev) => ({
        ...prev,
        TaskId: taskId,
      }));
    }
  }, [taskId]);

  const pId = getCookie("session_id");

  const buildPayload = useCallback(
    (updatedTaskId, certificateType, typeOfCertificate) => {
      const finalCertificateType =
        certificateType || formData.certificateType || "";
      const finalTypeOfCertificate =
        typeOfCertificate || formData.typeOfCertificate || "";

      return {
        token: "HRFGVJISOVp1fncC",
        P_id: pId,
        ProcessId: 3,
        CurrentActivity: 1,
        TaskId: updatedTaskId || taskId || "",
        Context: {
          EmployeeGroup: formData.employeegroup || "",
          purpose: finalCertificateType,
          certificate_type: finalTypeOfCertificate,
        },
      };
    },
    [
      pId,
      taskId,
      formData.employeegroup,
      formData.certificateType,
      formData.typeOfCertificate,
    ],
  );
  const [internalApiPayload, setInternalApiPayload] = useState(() => {
    const initialCertificateType = formData.certificateType || "";
    const initialTypeOfCertificate = formData.typeOfCertificate || "";

    return {
      token: "HRFGVJISOVp1fncC",
      P_id: pId,
      ProcessId: 3,
      CurrentActivity: 1,
      TaskId: taskId || "",
      Context: {
        EmployeeGroup: formData.employeegroup || "",
        purpose: initialCertificateType,
        certificate_type: initialTypeOfCertificate,
      },
    };
  });
  useEffect(() => {
    if (formData.certificateType || formData.typeOfCertificate) {
      setInternalApiPayload((prev) => ({
        ...prev,
        Context: {
          EmployeeGroup: formData.employeegroup || "",
          purpose: formData.certificateType || "",
          certificate_type: formData.typeOfCertificate || "",
        },
      }));
    }
  }, [
    formData.certificateType,
    formData.typeOfCertificate,
    formData.employeegroup,
  ]);

  /**
   * Effect to fetch declaration when certificate type changes
   */
  useEffect(() => {
    if (
      formData.typeOfCertificate === "No Objection / Identity Certificate" &&
      formData.certificateType === "Passport"
    ) {
      fetchDeclarationContent("Passport");
    } else if (formData.typeOfCertificate === "Residential Certificate") {
      fetchDeclarationContent("Residential Certificate");
    }
  }, [
    formData.typeOfCertificate,
    formData.certificateType,
    fetchDeclarationContent,
  ]);

  /**
   * 👇 EXPOSE THE SUBMIT FUNCTION TO PARENT
   */
  useImperativeHandle(ref, () => ({
    submit: async (updatedTaskId, certificateType, typeOfCertificate) => {
      try {
        const certType = certificateType || formData.certificateType || "";
        const certTypeOf =
          typeOfCertificate || formData.typeOfCertificate || "";
        if (!certType && !certTypeOf) {
          throw new Error(
            "Certificate information is required for document submission",
          );
        }
        const finalPayload = buildPayload(updatedTaskId, certType, certTypeOf);
        setInternalApiPayload(finalPayload);
        await new Promise((resolve) => setTimeout(resolve, 100));
        if (documentsGridRef.current?.submit) {
          const result = await documentsGridRef.current.submit(updatedTaskId);
          return result;
        } else {
          console.warn("⚠ DocumentsGrid submit function not available");
          return {
            success: false,
            message: "Documents component not ready",
            shouldRetry: true,
          };
        }
      } catch (error) {
        console.error("❌ DocumentsDetails.submit error:", error);
        return {
          success: false,
          message: error.message || "Failed to submit documents",
          error: error,
        };
      }
    },
    getDocumentsStatus: () => {
      if (documentsGridRef.current?.getDocumentsStatus) {
        return documentsGridRef.current.getDocumentsStatus();
      }
      return {
        hasPendingDocuments: false,
        pendingCount: 0,
        uploadedCount: 0,
        missingMandatory: 0,
        totalDocuments: 0,
        isReadyForSubmit: false,
      };
    },
    hasPendingDocuments: () => {
      if (documentsGridRef.current?.getDocumentsStatus) {
        const status = documentsGridRef.current.getDocumentsStatus();
        return status.hasPendingDocuments;
      }
      return false;
    },
  }));

  const getCertificateTypeForDocuments = useMemo(() => {
    if (
      formData.typeOfCertificate === "Residential Certificate" ||
      formData.typeOfCertificate === "Forwarding of Application"
    ) {
      return {
        certificateType: formData.typeOfCertificate,
        typeOfCertificate: formData.typeOfCertificate,
      };
    }
    return {
      certificateType: formData.certificateType || "",
      typeOfCertificate: formData.typeOfCertificate || "",
    };
  }, [formData.certificateType, formData.typeOfCertificate]);
  useEffect(() => {
    const certInfo = getCertificateTypeForDocuments;
    if (certInfo.certificateType || certInfo.typeOfCertificate) {
      setInternalApiPayload((prev) => ({
        ...prev,
        Context: {
          purpose: certInfo.certificateType,
          certificate_type: certInfo.typeOfCertificate,
        },
      }));
    }
  }, [getCertificateTypeForDocuments]);
  const shouldShowDocumentsGrid = useMemo(() => {
    const validCertificateTypes = [
      "Passport",
      "Visa",
      "Higher Studies",
      "Outside Assignment",
    ];
    const validTypeOfCertificates = [
      "Residential Certificate",
      "Forwarding of Application",
    ];

    return (
      validCertificateTypes.includes(formData.certificateType) ||
      validTypeOfCertificates.includes(formData.typeOfCertificate)
    );
  }, [formData.certificateType, formData.typeOfCertificate]);

  const headerIconConfig = useMemo(
    () => ({
      guidelines: true,
      video: true,
      heldoc: true,
      flowchart: true,
    }),
    [],
  );

  const handleBack = () => onClose?.(false);

  return (
    <div style={cardStyle}>
      {/* 🔹 Header Wrapper (BackButton slightly raised) */}
      <div style={{ position: "relative", marginBottom: "16px" }}>
        {/* <HeaderSection title="NOC - No Objection Certificate" {...headerHandlers} /> */}

        <HeaderSection
          processId="3"
          iconConfig={headerIconConfig}
          showEfileButton
        />
      </div>

      {error && <Alerts type="error" variant="outlined" message={error} />}

      <RemarksAndActions
        remarks={formData.remarks} // Ensure 'remarks' prop is mapped to formData.remarks
        onRemarksChange={(value) => {
          setFormData((prev) => ({ ...prev, remarks: value }));
          if (fieldErrors.remarks) {
            setFieldErrors((prev) => ({ ...prev, remarks: "" }));
          }
        }}
        priority={String(formData.priority)}
        onPriorityChange={(value) => {
          setFormData((prev) => ({
            ...prev,
            priority: Number(value), // Convert back to number for API
          }));
          if (!isInitialLoad) {
            setIsSavedSuccessfully(false);
          }
        }}
        onSave={handleSave}
        onSubmit={handleSubmit}
        isSavedSuccessfully={isSavedSuccessfully}
        loading={loading}
        initiator={true}
        additionalDetails={true}
        draft={true} // Enable draft mode so the Delete button logic checks for taskId
        taskId={taskId} // Required for the Delete API
        processId={processId} // Required for the Delete API
        HostName={HostName} // Ensure the API Host is passed correctly
        onDeleteSuccess={() => {
          navigate("/HR-INB-001");
        }}
        onCancel={handleBack}
      />

      <CommentsHistory
        taskId={actualTaskData?.TaskId}
        processId={actualTaskData?.Processid || actualTaskData?.ProcessId}
        sessionId={sessionId}
        headerColor={commentsHeaderColor}
      />

      <form onSubmit={handleSubmit}>
        {/* Employee Info */}
        <FormSection>
          <h3 style={sectionHeadingStyle}>Employee Information</h3>

          {/* Row 1: Employee ID, Name, Father's Name, Department */}
          <div style={gridRowStyle}>
            <TextField
              label="Employee ID"
              name="employeeid"
              value={formData.employeeid}
              InputProps={{ readOnly: true }}
              fullWidth
            />

            <TextField
              label="Employee Name"
              name="facultyname"
              value={formData.facultyname}
              InputProps={{ readOnly: true }}
              fullWidth
            />

            <TextField
              label="Father's Name"
              name="fathername"
              value={formData.fathername}
              InputProps={{ readOnly: true }}
              InputLabelProps={{ shrink: true }}
              fullWidth
            />
            <TextField
              label="Spouse Name"
              name="spouse"
              value={formData.spouse || ""} // This should now show "afsff"
              InputProps={{ readOnly: true }}
              fullWidth
            />
          </div>

          {/* Row 2: Designation, Employee Type, Category, Grade Pay */}
          <div style={gridRowStyle}>
            <TextField
              label="Department"
              name="department"
              value={formData.department}
              InputProps={{ readOnly: true }}
              fullWidth
            />
            <TextField
              label="Designation"
              name="designation"
              value={formData.designation}
              InputProps={{ readOnly: true }}
              fullWidth
            />

            <TextField
              label="Employee Type"
              name="EmployeeType"
              value={formData.EmployeeType || ""}
              InputProps={{ readOnly: true }}
              fullWidth
            />

            <TextField
              label="Category (SC/ST/OBC)"
              name="Category"
              value={formData.Category || ""}
              InputProps={{ readOnly: true }}
              fullWidth
            />
          </div>

          {/* Row 3: Date of Birth, Date of Appointment, Date of Joining, Date of Retirement */}
          <div style={gridRowStyle}>
            <TextField
              label="Grade Pay / Basic Pay / Pay Info"
              name="GradePayPayInfo"
              value={formData.GradePayPayInfo || ""}
              InputProps={{ readOnly: true }}
              fullWidth
            />
            <TextField
              label="Date of Birth"
              name="DateofBirth"
              value={formData.DateofBirth || ""}
              InputProps={{ readOnly: true }}
              InputLabelProps={{ shrink: true }}
              fullWidth
            />

            <TextField
              label="Date of Appointment"
              name="DateofAppointment"
              value={formData.DateofAppointment || ""}
              InputProps={{ readOnly: true }}
              InputLabelProps={{ shrink: true }}
              fullWidth
            />

            <TextField
              label="Date of Joining"
              name="DateofJoining"
              value={formData.DateofJoining || ""}
              InputProps={{ readOnly: true }}
              InputLabelProps={{ shrink: true }}
              fullWidth
            />
          </div>

          {/* Row 4: Date of Confirmation, Date of Probation, Present Post, Service */}
          <div style={gridRowStyle}>
            <TextField
              label="Date of Retirement"
              name="DateofRetirement"
              value={formData.DateofRetirement || ""}
              InputProps={{ readOnly: true }}
              InputLabelProps={{ shrink: true }}
              fullWidth
            />
            <TextField
              label="Date of Confirmation"
              name="DateofConfirmation"
              value={formData.DateofConfirmation || ""}
              InputProps={{ readOnly: true }}
              InputLabelProps={{ shrink: true }}
              fullWidth
            />

            <TextField
              label="Date of Probation"
              name="DateofProbation"
              value={formData.DateofProbation || ""}
              InputProps={{ readOnly: true }}
              InputLabelProps={{ shrink: true }}
              fullWidth
            />

            <TextField
              label="Date of Appointment in Present Post"
              name="DateofAppointmentinPresentPost"
              value={formData.DateofAppointmentinPresentPost || ""}
              InputProps={{ readOnly: true }}
              InputLabelProps={{ shrink: true }}
              fullWidth
            />

            <TextField
              label="Service at IITM"
              name="serviceAtIITM"
              value={formData.serviceAtIITM || ""}
              InputProps={{ readOnly: true }}
              fullWidth
            />
          </div>
        </FormSection>

        <FormSection>
          <h3 style={sectionHeadingStyle}>Certificate Details</h3>

          {isNocInboxPath ? (
            <CertificateDetailsSD
              formData={formData}
              onFormChange={handleChange}
              fieldErrors={fieldErrors}
              triggerDocumentMove={triggerDocumentMove}
              taskData={actualTaskData}
              taskId={actualTaskData?.TaskId}
              type={formData.passportType || ""}
              onBodyDataChange={(updatedData) =>
                setBodyData((prev) => ({ ...prev, ...updatedData }))
              }
              showCertificateTemplate={false}
            />
          ) : (
            <>
              {isEditMode && !isNocInboxPath && (
                <CertificateDetailsSD
                  formData={formData}
                  onFormChange={handleChange}
                  fieldErrors={fieldErrors}
                  triggerDocumentMove={triggerDocumentMove}
                  taskData={actualTaskData}
                  taskId={actualTaskData?.TaskId}
                  type={formData.passportType || ""}
                  onBodyDataChange={(updatedData) =>
                    setBodyData((prev) => ({ ...prev, ...updatedData }))
                  }
                  showCertificateTemplate={false}
                  isReadOnly={false} // ✅ Make sure this is explicitly set to false
                />
              )}
            </>
          )}
        </FormSection>



        <div
          style={{
            gridColumn: "1 / -1",
          }}
        ></div>
        <div
          style={{
            display: "flex",
            gap: "20px",
            alignItems: "flex-start",
            width: "100%", // ✅ REQUIRED
            overflow: "visible",
          }}
        >
          {shouldShowDocumentsGrid && (
            <DocumentsGrid
              ref={documentsGridRef}
              color={color}
              apiPayload={internalApiPayload}
              certificateType={getCertificateTypeForDocuments.certificateType}
              typeOfCertificate={
                getCertificateTypeForDocuments.typeOfCertificate
              }
              EmployeeID={formData.employeeid || actualTaskData?.InitiatedBy}
            />
          )}
        </div>
                {renderDeclarationSection()}
      </form>
    </div>
  );
};

/* ---------- STYLES ---------- */
const cardStyle = {
  width: "100%",
  maxWidth: "2000px",
  padding: "32px",
  borderRadius: "12px",
  boxShadow: "0 8px 16px rgba(0,0,0,0.1)",
  backgroundColor: "#fff",
  marginTop: "20px",
};

const sectionHeadingStyle = {
  marginBottom: "16px",
  fontSize: "18px",
  fontWeight: "600",
  color: "#374151",
};

const gridRowStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(4, minmax(250px, 1fr))",
  gap: "18px",
  marginBottom: "20px",
  maxWidth: "1600px",
};

const loadingStyle = {
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  height: "100vh",
  fontSize: "18px",
  color: "#6B7280",
};

export default AdditionalDetails;
