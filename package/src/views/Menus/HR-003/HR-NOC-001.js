
/**
 * @fileoverview NOC component for handling NOC - All the Type of Certificate requests.
 * Manages form data, validation, API interactions for saving drafts, submitting,
 * for NOC related to employee.
 * @module NOC
 * @author Rovita
 * @date 06/12/2025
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
import FormSection from "src/components/ui/TopColorCard.js";
import RemarksSectionNoPreview from "src/components/Process/RemarksSectionNoPreview";
import {
  decryptData,
  encryptPayloadForGo,
} from "src/components/Encryption/EncryptionKey";
import HeaderSection from "src/components/Process/HeaderSection";
import { Typography, Checkbox } from "@mui/material";
import DocumentsGrid from "src/components/Process/DocumentsGrid_2.js";
import CertificateDetails from "./HR-NOC-008";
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
 */
const EmployeeVisitForm = ({
  record,
  onSuccess,
  color,
  ref,
  taskData,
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
    certificateId: "",
    purposeId: "",
    certificate_id: "",
    typeOfCertificate: "",
    serviceOptions: "",
    dependent_name: "",
    school_name: "",
    school_address: "",
    academic_year: "",
    others: "",
    referenceNo: "",

    higher_studies_type: "",
    programme: "",
    course_name: "",
    duration_hours: "",
    // academic_year: "",
    start_of_program: "",
    program_delivery_mode: "",
    course_delivery_mode: "",
    prospectus_enclosed: false,
    duties_affected: false,
    hod_recommendation: false,
    fathername: "",
    spouse: "",
    serviceAtIITM: "",
    DateofBirth: "",
    DateofJoining: "",
    DateofRetirement: "",
    DateofConfirmation: "",
    DateofProbation: "",
    DateofAppointmentinPresentPost: "",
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
  const [taskId, setTaskId] = useState(null);
  const [activityResources, setActivityResources] = useState([]);
  const [fileViewerData, setFileViewerData] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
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
  const isMountedRef = useRef(true);
  const prevCertificateTypeRef = useRef("");
  const lastFetchedCertTypeRef = useRef("");

  const triggerDocumentMove = () => {
    if (!showDocumentGridAtBottom) {
      setShowDocumentGridAtBottom(true);
    }
  };

  /**
   * FIX #1: Wrapped getRecordField in useCallback to prevent infinite loop.
   * Prevents fetchActivityResources from being recreated on every render.
   */
  const getRecordField = useCallback(
    (field) => {
      return record && record[field] ? record[field] : undefined;
    },
    [record],
  );

  const sessionId = Cookies.get("session_id");
  const userRole = Cookies.get("selectedRole");
  const jwtToken = Cookies.get("HRToken");
  useEffect(() => {
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const fetchDeclarationContent = useCallback(
    async (apiType) => {
      if (!apiType || !isMountedRef.current) return [];

      try {
        setIsFetchingDeclaration(true);
        const jwtToken = Cookies.get("HRToken");
        const sessionId = Cookies.get("session_id");
        const Conditions = {
          purpose: formData.certificateType || "",
          certificate_type: formData.typeOfCertificate || "",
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

        if (!response.ok) throw new Error(`API error: ${response.status}`);

        const encryptedResponse = await response.json();
        const decryptedObj = await decryptData(
          encryptedResponse?.Data ?? encryptedResponse?.data,
        );

        const parsedResponse =
          typeof decryptedObj === "string"
            ? JSON.parse(decryptedObj)
            : decryptedObj;

        if (parsedResponse?.Status === 200 && isMountedRef.current) {
          const records = parsedResponse?.Data?.Records || [];
          const stateKey = apiType.toLowerCase().replace(/\s+/g, "_");
          setDeclarationContent((prev) => ({
            ...prev,
            [stateKey]: records,
          }));
          return records;
        }
        return [];
      } catch (err) {
        console.error("Fetch Declaration Error:", err);
        return [];
      } finally {
        if (isMountedRef.current) {
          setIsFetchingDeclaration(false);
        }
      }
    },
    [formData.certificateType, formData.typeOfCertificate],
  );

  const getAPIDeclarationType = () => {
    const { typeOfCertificate, certificateType } = formData;
    if (certificateType === "Visa") {
      return "Visa";
    }

    if (typeOfCertificate === "Residential Certificate") {
      return "Residential Certificate";
    }
    if (
      typeOfCertificate === "No Objection / Identity Certificate" &&
      certificateType === "Passport"
    ) {
      return "Passport";
    }
    if (typeOfCertificate === "Forwarding of Application") {
      return "Forwarding of Application";
    }
    if (typeOfCertificate === "Service Certificate") {
      return "Service Certificate";
    }

    return "";
  };

  useEffect(() => {
    const apiType = getAPIDeclarationType();
    if (apiType && apiType !== prevCertificateTypeRef.current) {
      prevCertificateTypeRef.current = apiType;
      fetchDeclarationContent(apiType);
    }
  }, [formData.typeOfCertificate, formData.certificateType]);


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
        "01_name": dependent.name || dependent.dependentName || "",
        "02_relation": dependent.relation || dependent.relationship || "",
      };
    });

    return {
      dependents: formattedDependents,
    };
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
    const validationErrors = {};
    const missingFields = [];

    const addError = (fieldName, label, value) => {
      if (
        !value ||
        (Array.isArray(value) && value.length === 0) ||
        (typeof value === "string" && !value.trim())
      ) {
        validationErrors[fieldName] = `${label} is required.`;
        missingFields.push(label);
      }
    };
    if (isDraft) {
      if (!formData.certificateType) {
        validationErrors.certificateType =
          "Certificate Type is required for draft.";
        missingFields.push("Certificate Type");
      }
      if (validationErrors.referenceNo || validationErrors.certificateType) {
        setFieldErrors(validationErrors);
        Swal.fire({
          title: "Required for Draft",
          text: validationErrors.referenceNo
            ? "Reference Number is mandatory for Forwarding of Application. Ensure intimation is completed."
            : "Certificate Type is required.",
          icon: "warning",
        });
        return false;
      }

      setFieldErrors({});
      setError("");
      return true;
    }
    const declarationKey = getDeclarationKey();
    const declarations = declarationContent[declarationKey] || [];
    if (declarations.length > 0) {
      const checkedDeclarations = Array.isArray(formData.nocDeclaration)
        ? formData.nocDeclaration
        : [];

      if (checkedDeclarations.length < declarations.length) {
        validationErrors.nocDeclaration = "Please accept all declaration points";
        missingFields.push("Declaration");
      }
    } else if (formData.typeOfCertificate === "Residential Certificate") {
      validationErrors.is_declaration =
        "Declaration data is missing or not loaded.";
      missingFields.push("Declaration");
    }

    addError(
      "typeOfCertificate",
      "Type of Certificate",
      formData.typeOfCertificate,
    );
    addError("certificateType", "Certificate Type", formData.certificateType);
    addError("remarks", "Remarks", formData.remarks);
    addError("priority", "Priority", formData.priority);
    if (formData.certificateType === "Passport") {
      addError("passportType", "NOC Passport for", formData.passportType);
      if (
        ["Renewal", "Additional Booklet", "Others"].includes(
          formData.passportType,
        )
      ) {
        addError("passportNumber", "Passport Number", formData.passportNumber);
        addError(
          "passportIssueDate",
          "Date of Issue",
          formData.passportIssueDate,
        );
        addError("passportTillDate", "Till Date", formData.passportTillDate);
      }
    }

    if (formData.certificateType === "Visa") {
      addError("passport_number", "Passport Number", formData.passport_number);
      addError("issued_date", "Date of Issue", formData.issued_date);
      addError("valid_till", "Till Date", formData.valid_till);
      addError("visit_from_date", "From Date", formData.visit_from_date);
      addError("visit_to_date", "To Date", formData.visit_to_date);
      addError("country", "Country", formData.country);
      addError("state", "State", formData.state);
      addError("city", "City", formData.city);
      addError(
        "purpose_of_visit",
        "Purpose of Visit",
        formData.purpose_of_visit,
      );
    }
    if (formData.certificateType === "Outside Assignment") {
      addError(
        "institution_name",
        "Institution/Organization Name",
        formData.institution_name,
      );
      addError(
        "institution_address",
        "Institution/Organization Address",
        formData.institution_address,
      );
      addError("post_name", "Post Name", formData.post_name);
      addError("duration", "Duration", formData.duration);
      addError("from_date", "From Date", formData.from_date);
      addError("to_date", "To Date", formData.to_date);

      if (
        formData.is_honorarium === true ||
        String(formData.is_honorarium) === "1" ||
        String(formData.is_honorarium) === "true"
      ) {
        addError(
          "honorariumDetails",
          "Honorarium/Monetary benefit details",
          formData.honorariumDetails,
        );
      }
    }
    if (formData.certificateType === "Higher Studies") {
      addError(
        "higher_studies_type",
        "Type of Study",
        formData.higher_studies_type,
      );
      if (formData.higher_studies_type === "Programme") {
        addError(
          "name_programme",
          "Name of the Programme",
          formData.name_programme,
        );
        addError("mode_of_study", "Type of Programme", formData.mode_of_study);
        addError(
          "program_delivery_mode",
          "Mode of Study",
          formData.program_delivery_mode,
        );
        addError("duration", "Duration", formData.duration);
        addError(
          "university_name",
          "University Name",
          formData.university_name,
        );
        addError("academic_year", "Academic Year", formData.academic_year);
        addError(
          "start_of_program",
          "Start of the Programme",
          formData.start_of_program,
        );
      } else if (formData.higher_studies_type === "Course") {
        addError(
          "course_name",
          "Name of the Course",
          formData.name_programme,
        );
        addError(
          "university_name",
          "University Name",
          formData.university_name,
        );
        addError(
          "course_delivery_mode",
          "Mode of Study",
          formData.course_delivery_mode,
        );
        addError("duration_hours", "Duration (Hours)", formData.duration_hours);
      }
    }
    if (formData.typeOfCertificate === "Residential Certificate") {
      addError(
        "residential_address",
        "Residential Address",
        formData.residential_address,
      );
    }
    if (
      formData.typeOfCertificate === "Service Certificate" &&
      formData.certificateType === "School Admission"
    ) {
      addError("dependent_name", "Dependent Name", formData.dependent_name);
      addError("school_name", "School Name", formData.school_name);
      addError("school_address", "School Address", formData.school_address);
      addError("academic_year", "Academic Year", formData.academic_year);
    }
    if (
      formData.certificateType === "Others" ||
      formData.typeOfCertificate === "Others"
    ) {
      addError("others", "Other Details", formData.others);
    }
    if (formData.typeOfCertificate === "Forwarding of Application") {
      if (formData.certificateType !== "Intimation") {
        const referenceValue = formData.referenceNo || formData.reference_no;

        if (!referenceValue || (typeof referenceValue === "string" && !referenceValue.trim())) {
          validationErrors.referenceNo = "Reference Number is required for Forwarding.";
          if (!missingFields.includes("Reference Number")) {
            missingFields.push("Reference Number");
          }
        }
      }
    }

    setFieldErrors(validationErrors);

    if (missingFields.length > 0) {
      const uniqueFields = [...new Set(missingFields)];
      Swal.fire({
        title: "Required Fields Missing",
        html: `<div style="text-align: left; max-height: 300px; overflow-y: auto;">
        <ul style="margin-left: 20px;">
          ${uniqueFields.map((field) => `<li>${field}</li>`).join("")}
        </ul>
      </div>`,
        icon: "warning",
      });
      return false;
    }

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
        P_id: pId,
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
        Processid: data.ProcessId || data.Processid,
        order_type: data.order_type || data.ProcessKeyword,
        original_order_no: data.original_order_no || data.OriginalOrderNo,
        ProcessKeyword: data.order_type || data.ProcessKeyword,
        OriginalOrderNo: data.original_order_no || data.OriginalOrderNo,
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
    if (
      formData.certificateType === "Higher Studies" &&
      formData.higher_studies_type === "Course"
    ) {
      return "Higher Studies_Course";
    }

    return formData.certificateType || "";
  };




  const formatDesignationDataForApi = (records) => {
    if (!records || !Array.isArray(records) || records.length === 0) {
      return null;
    }

    return records.map((record) => {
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

    if (!validateForm(true)) return;
    if (!certificateIds.purpose_id && formData.certificateType) {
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
          return date.toISOString().split("T")[0];
        } catch {
          return null;
        }
      };

      const formattedDesignationHistory = formatDesignationDataForApi(
        formData.prev_desig || originalDesignationHistory,
      );
      const pChoiceValue = getConditionChoice();
      const declarationIds = Array.isArray(formData.nocDeclaration)
        ? formData.nocDeclaration.map((id) => parseInt(id, 10))
        : [];

      const isDeclarationPayload = {
        declaration_id: declarationIds,
      };

      const requestpayload = {
        token: "HRFGVJISOVp1fncC",
        P_id: sessionId,
        typeofsubmit: "draft",
        p_process_id: 3,
        p_employee_id: formData.employeeid,
        p_employee_name: formData.facultyname,
        p_certificate_type: certificateId ? parseInt(certificateId, 10) : null,
        p_purpose: purposeId ? parseInt(purposeId, 10) : null,
        p_service_at_iitm: formData.serviceAtIITM || "",
        p_task_status_id: 22, // Draft status
        p_activity_seq_no: 1,
        p_current_activity_seq_no: 1,
        p_is_task_approved: 1,
        p_is_task_return: 0,
        p_initiated_by: userId,
        p_current_user: userId,
        p_status: 1,
        p_badge: 17,
        p_priority: Number(formData.priority || 17),
        p_comment: formData.remarks || "",
        p_comment_user: userId,
        p_user_id: userId,
        p_user_role: userRole,
        p_conditions: pConditions,
        p_choice: pChoiceValue,
        p_task_id: isEditMode && originalTaskId ? originalTaskId : null,
        p_pass_noc_for: formData.passportType || "",
        p_pass_no: formData.passportNumber || "",
        p_pass_issue: formatDateForApi(formData.passportIssueDate),
        p_pass_valid: formatDateForApi(formData.passportTillDate),
        isdeclaration: isDeclarationPayload,
        p_pass_decl:
          formData.nocDeclaration && formData.nocDeclaration.length > 0 ? 1 : 0,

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
        p_visa_other: formData.financialDetailsremarks,
        p_assign_to: userId,

        p_hs_type_of_study: formData.higher_studies_type || "", // 1. Type of Study
        p_hs_programme_or_course_name:
          formData.higher_studies_type === "Programme"
            ? formData.name_programme
            : formData.course_name, // 2. Name of Prog/Course
        p_hs_type_of_programme:
          formData.higher_studies_type === "Programme"
            ? formData.mode_of_study || ""
            : "", // 3. Type of Programme (Prog Only)
        p_hs_mode_of_study:
          formData.higher_studies_type === "Programme"
            ? formData.program_delivery_mode
            : formData.course_delivery_mode, // 4. Mode of Study
        p_hs_duration:
          formData.higher_studies_type === "Programme"
            ? formData.duration
            : formData.duration_hours, // 5. Duration
        p_hs_univ: formData.university_name || "", // 6. Name of university
        p_hs_academic_year:
          formData.higher_studies_type === "Programme"
            ? formData.academic_year || ""
            : "", // 7. Academic Year (Prog Only)
        p_hs_start_of_program:
          formData.higher_studies_type === "Programme"
            ? formatMonthYear(String(formData.start_of_program))
            : "", // 8. Start of Program (Prog Only)

        p_employee_group: formData.employeegroup,
        p_oa_inst_name: formData.institution_name || "",
        p_oa_inst_addr: formData.institution_address || "",
        p_oa_post_name: formData.post_name || "",
        p_oa_is_hon: (formData.is_honorarium === "Yes" || formData.is_honorarium === true || formData.is_honorarium === 1 || formData.is_honorarium === "1") ? 1 : 0,
        p_oa_hon_details: formData.honorariumDetails || "",
        p_oa_duration: formData.duration ? parseInt(formData.duration) || 0 : 0,
        p_oa_from: formatDateForApi(formData.from_date),
        p_oa_to: formatDateForApi(formData.to_date),
        p_res_addr: formData.residential_address || "",
        p_res_purpose: formData.certificateType || "",
        p_res_other:
          formData.typeOfCertificate === "Residential Certificate" &&
            formData.certificateType === "Others"
            ? formData.others || null
            : null,
        p_res_dep_info: pResDepInfo,
        p_res_decl: formData.is_declaration ? 1 : 0,
        p_serv_dep_name: formData.dependent_name || "",
        p_serv_school_name: formData.school_name || "",
        p_serv_school_addr: formData.school_address || "",
        p_serv_acad_year: formData.academic_year || "",
        p_fa_data: {
          reference_no: formData.referenceNo || "",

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

      const encryptedPayload = await encryptPayloadForGo(requestpayload);
      const multipartData = new FormData();
      multipartData.append("Data", encryptedPayload);

      if (documentsGridRef.current?.getFiles) {
        const allFiles = documentsGridRef.current.getFiles();
        allFiles.forEach((doc) => {
          if (doc.file) {
            multipartData.append("file", doc.file, doc.file.name);
          }
        });
      }

      const response = await fetch(`${HostName}/nocsubmit`, {
        method: "POST",
        headers: { Authorization: `Bearer ${jwtToken}` },
        body: multipartData,
      });

      if (!response.ok)
        throw new Error(`Failed to submit NOC (${response.status})`);

      setIsSavedSuccessfully(true);
      await Swal.fire({
        title: "Saved As Draft",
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
        text: err.message || "Failed to submit",
        icon: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const determineMode = () => {
      const isNocInboxPath = location.pathname.includes("/HR-NOC-009");
      setIsNocInboxPath(isNocInboxPath);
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
    const formatDateForInput = (dateStr) => {
      if (!dateStr) return "";
      if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
        return dateStr;
      }
      try {
        const date = new Date(dateStr);
        if (isNaN(date.getTime())) {
          if (typeof dateStr === "string" && dateStr.includes("-")) {
            const parts = dateStr.split("-");
            if (
              parts.length === 3 &&
              parts[0].length === 2 &&
              parts[2].length === 4
            ) {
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
    const declarationDetails = draftData.declaration_details || [];
    const declarationIds = Array.isArray(declarationDetails)
      ? declarationDetails.map((d) => d.declaration_id?.toString())
      : [];

    const mappedData = {
      employeeid: draftData.EmployeeId || draftData.employee_id || "",
      facultyname: draftData["Employee Name"] || draftData.employee_name || "",
      fathername: draftData["Father's Name"] || "",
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
        draftData["Date of Appointment in Present Post"],
      ),
      poshTrainingCompletedOn: formatDateForInput(
        draftData["Posh Training Completed On"],
      ),
      iprCompletedOn: formatDateForInput(draftData["IPR Completed On"]),
      serviceAtIITM:
        draftData["Service at IITM"] || draftData.service_at_iitm || "",
      spouse: draftData["Spouse"] || draftData.spouse || "",
      typeOfCertificate: draftData.certificate_type_name
        ? draftData.certificate_type_name.trim()
        : "",
      certificateType: draftData.purpose_name || "",
      purposeId: certDetails.purpose?.toString() || "",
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
      nocDeclaration: declarationIds,
      referenceNo: draftData.reference_no || "",

      is_declaration:
        certDetails.is_declaration === 1 ||
          certDetails.is_declaration === "1" ||
          certDetails.is_declaration === true
          ? true
          : false,
      res_decl:
        draftData.is_declaration === 1 ||
          draftData.is_declaration === "1" ||
          draftData.is_declaration === true
          ? "Yes"
          : "No",
      priority: certDetails.priority?.toString() || "17",
      remarks: draftData.comment || "",
      others:
        draftData.pass_other ||
        draftData.res_other ||
        draftData.serv_other ||
        "",

      higher_studies_type: certDetails.type_of_study || "",
      university_name: certDetails.university_name || "",
      academic_year: certDetails.academic_year || "",
      start_of_program: formatDateForInput(certDetails.start_of_the_program),

      name_programme:
        certDetails.type_of_study === "Programme"
          ? certDetails.programme_or_course
          : "",
      course_name:
        certDetails.type_of_study === "Course"
          ? certDetails.programme_or_course
          : "",

      mode_of_study:
        certDetails.type_of_study === "Programme"
          ? certDetails.type_of_programme
          : "",

      program_delivery_mode:
        certDetails.type_of_study === "Programme"
          ? certDetails.mode_of_study
          : "",
      course_delivery_mode:
        certDetails.type_of_study === "Course" ? certDetails.mode_of_study : "",

      duration:
        certDetails.type_of_study === "Programme" ? certDetails.duration : "",
      duration_hours:
        certDetails.type_of_study === "Course" ? certDetails.duration : "",
    };
    setFormData((prev) => ({
      ...prev,
      ...mappedData,
    }));

    setCertificateIds((prev) => ({
      ...prev,
      certificate_id: certDetails.certificate_type?.toString() || "",
      purpose_id: certDetails.purpose?.toString() || "",
    }));
    if (certDetails.task_id) {
      setTaskId(certDetails.task_id);
    }
  }, []);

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

  const formatMonthYear = (value) => {
    if (!value) return "";
    const [year, month] = value.split("-");
    const date = new Date(year, month - 1);

    return date.toLocaleString("en-US", {
      month: "long",
      year: "numeric",
    });
  };
  const handleSubmit = async (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }

    // 1. Ensure purpose_id is set if certificateType exists
    if (!certificateIds.purpose_id && formData.certificateType) {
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

    // 2. Validate Form Fields
    if (!validateForm(false)) return;

    // 3. Validate Mandatory Documents in Grid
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

      const certificateId = formData.certificateId || certificateIds.certificate_id || "";
      const purposeId = formData.purposeId || certificateIds.purpose_id || "";

      // Helper for dates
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
      const pResDepInfo = formData.typeOfCertificate === "Residential Certificate"
        ? formatDependentData(formData.dependants)
        : null;

      const declarationIds = Array.isArray(formData.nocDeclaration)
        ? formData.nocDeclaration.map((id) => parseInt(id, 10))
        : [];

      // 4. Construct Request Payload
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
        p_activity_seq_no: 1,
        p_current_activity_seq_no: 1,
        p_is_task_approved: 1,
        p_is_task_return: 0,
        p_initiated_by: userId,
        p_current_user: userId,
        p_status: 1,
        p_badge: 17,
        p_priority: Number(formData.priority || 17),
        p_comment: formData.remarks || "",
        p_comment_user: userId,
        p_user_id: userId,
        p_user_role: userRole,
        p_conditions: {
          EmployeeGroup: formData.employeegroup || "",
          purpose: formData.certificateType || "",
          certificate_type: formData.typeOfCertificate || "",
        },
        p_choice: pChoiceValue,
        p_task_id: isEditMode && originalTaskId ? originalTaskId : null,
        p_pass_noc_for: formData.passportType || "",
        p_pass_no: formData.passportNumber || "",
        p_pass_issue: formatDateForApi(formData.passportIssueDate),
        p_pass_valid: formatDateForApi(formData.passportTillDate),
        isdeclaration: { declaration_id: declarationIds },
        p_pass_decl: formData.nocDeclaration?.length > 0 ? 1 : 0,
        p_pass_other: (formData.typeOfCertificate === "No Objection / Identity Certificate" && formData.certificateType === "Others") ? formData.others : null,
        p_serv_other: (formData.typeOfCertificate === "Service Certificate" && formData.certificateType === "Others") ? formData.others : null,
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
        p_visa_other: formData.financialDetailsremarks,
        p_hs_type_of_study: formData.higher_studies_type || "",
        p_hs_programme_or_course_name: formData.higher_studies_type === "Programme" ? formData.name_programme : formData.course_name,
        p_hs_type_of_programme: formData.higher_studies_type === "Programme" ? formData.mode_of_study || "" : "",
        p_hs_mode_of_study: formData.higher_studies_type === "Programme" ? formData.program_delivery_mode : formData.course_delivery_mode,
        p_hs_duration: formData.higher_studies_type === "Programme" ? formData.duration : formData.duration_hours,
        p_hs_univ: formData.university_name || "",
        p_hs_academic_year: formData.higher_studies_type === "Programme" ? formData.academic_year || "" : "",
        p_hs_start_of_program: formData.higher_studies_type === "Programme" ? formatMonthYear(String(formData.start_of_program)) : "",
        p_oa_inst_name: formData.institution_name || "",
        p_oa_inst_addr: formData.institution_address || "",
        p_oa_post_name: formData.post_name || "",
        p_oa_is_hon: (formData.is_honorarium === "Yes" || formData.is_honorarium === true || formData.is_honorarium === 1) ? 1 : 0,
        p_oa_hon_details: formData.honorariumDetails || "",
        p_oa_duration: formData.duration ? parseInt(formData.duration) || 0 : 0,
        p_oa_from: formatDateForApi(formData.from_date),
        p_oa_to: formatDateForApi(formData.to_date),
        p_res_addr: formData.residential_address || "",
        p_res_purpose: formData.certificateType || "",
        p_res_other: (formData.typeOfCertificate === "Residential Certificate" && formData.certificateType === "Others") ? formData.others : null,
        p_res_dep_info: pResDepInfo,
        p_res_decl: formData.is_declaration ? 1 : 0,
        p_serv_dep_name: formData.dependent_name || "",
        p_employee_group: formData.employeegroup,
        p_serv_school_name: formData.school_name || "",
        p_serv_school_addr: formData.school_address || "",
        p_serv_acad_year: formData.academic_year || "",
        p_fa_data: {
          reference_no: formData.referenceNo || "",
          adv_no: formData.advertisement_no,
          adv_date: formatDateForApi(formData.advertisement_date),
          post_name: formData.post_name,
          inst_name: formData.institution_name,
          prev_desig: formattedDesignationHistory || [],
          last_date: formatDateForApi(formData.last_date_for_application),
          nature_post: formData.nature_of_post_applied,
          post_under: formData.post_applied_under,
          position_details: formData.position_details,
          entry_service_date: formatDateForApi(normalizeApiDate(formData.DateofJoining)),
          apps_yearly: formData.applicationsForwardedYearly,
          training_2yrs: formData.trainingProgramsLastTwoYears,
          posh_training: formatDateForApi(normalizeApiDate(formData.poshTrainingCompletedOn)),
          previous_ipr: formatDateForApi(normalizeApiDate(formData.iprCompletedOn)),
          need_cert: formData.is_service_certificate_needed ? 1 : 0,
          need_vigilance: formData.is_vigilance_certificate_needed ? 1 : 0,
          need_noc: formData.is_noc_needed ? 1 : 0,
          forward_by_post: formData.is_forward_by_email ? 1 : 0,
        },
      };

      // 5. Encrypt and Build FormData
      const encryptedPayload = await encryptPayloadForGo(requestpayload);
      const multipartData = new FormData();
      multipartData.append("Data", encryptedPayload);

      if (documentsGridRef.current?.getFiles) {
        const allFiles = documentsGridRef.current.getFiles();
        allFiles.forEach((doc) => {
          if (doc.file) {
            multipartData.append("file", doc.file, doc.file.name);
          }
        });
      }

      // 6. API Call
      const response = await fetch(`${HostName}/nocsubmit`, {
        method: "POST",
        headers: { Authorization: `Bearer ${jwtToken}` },
        body: multipartData,
      });

      const responseText = await response.text();
      let finalResponse;

      try {
        const parsedResponse = JSON.parse(responseText);
        if (parsedResponse?.Data) {
          const decryptedData = await decryptData(parsedResponse.Data);
          finalResponse = typeof decryptedData === "string" ? JSON.parse(decryptedData) : decryptedData;
        } else {
          finalResponse = parsedResponse;
        }
      } catch (e) {
        throw new Error("Failed to parse server response");
      }

      // 7. FIX: Logic to check if API actually succeeded
      const apiStatusCode = finalResponse?.Status || finalResponse?.Data?.status_code || finalResponse?.status_code;
      const responseMessage = finalResponse?.Message || finalResponse?.Data?.status_message || finalResponse?.message || "Task submitted successfully";

      const isSuccess = apiStatusCode === 200 || apiStatusCode === 201;
      const isDuplicateTask = apiStatusCode === 409 || (responseMessage && responseMessage.includes("already exists"));

      if (!isSuccess) {
        // Handle Error returned by the database/API even if network was OK
        await Swal.fire({
          title: isDuplicateTask ? "Duplicate Request" : "Submission Failed",
          text: responseMessage,
          icon: "error",
          confirmButtonText: "OK",
        });
        return; // Exit function, do not show success message
      }

      // 8. Handle Actual Success
      await Swal.fire({
        title: "Submitted!",
        text: responseMessage,
        icon: "success",
        timer: 3000,
        showConfirmButton: false,
      });

      setIsSavedSuccessfully(true);
      if (onSuccess) {
        onSuccess();
      } else {
        navigate("/HR-INB-001");
      }

    } catch (err) {
      console.error("Submit Error:", err);
      setError(err.message || "Failed to submit NOC");
      Swal.fire({
        title: "Error",
        text: err.message.includes("pq:")
          ? "Database error: Invalid data format. Please check all fields for special characters or invalid dates."
          : err.message || "Failed to submit",
        icon: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployeeDetails();
  }, [fetchEmployeeDetails]);
  useEffect(() => {
    const initializeData = async () => {
      if (isInitialLoad && record?.coverpageno && record?.employeeid) {
        setLoading(true);
        await fetchActivityResources();

        setIsInitialLoad(false);
        setLoading(false);
      }
    };
    initializeData();
  }, [record, sessionId, isInitialLoad, fetchActivityResources]);

  const getDeclarationKey = () => {
    const typeBasedCertificates = [
      "Residential Certificate",
      "Service Certificate",
      "Forwarding of Application",
    ];

    const sourceValue = typeBasedCertificates.includes(
      formData.typeOfCertificate,
    )
      ? formData.typeOfCertificate
      : formData.certificateType;

    return sourceValue ? sourceValue.toLowerCase().replace(/\s+/g, "_") : "";
  };
  useEffect(() => {
    const key = getDeclarationKey();
    if (key && key !== lastFetchedCertTypeRef.current) {
      lastFetchedCertTypeRef.current = key;
      fetchDeclarationContent(key.replace(/_/g, " "));
    }
  }, [formData.certificateType, formData.typeOfCertificate]);

  const renderDeclarationSection = () => {
    const declarationKey = getDeclarationKey();
    const declarations = declarationContent[declarationKey] || [];

    if (!declarations.length) return null;
    const allChecked =
      declarations.length > 0 &&
      declarations.every((dec) =>
        formData.nocDeclaration?.includes(dec.id?.toString()),
      );

    return (
      <FormSection sx={{ marginBottom: "20px" }}>
        <h3 style={sectionHeadingStyle}>Declaration</h3>

        <div
          style={{
            marginTop: "20px",
            padding: "24px",
            border: "1px solid #E0E0E0",
            borderRadius: "8px",
            backgroundColor: "#FAFAFA",
          }}
        >
          {declarations.map((dec, index) => {
            const hasHeader =
              index === 0 &&
              dec.content.includes("<strong>I certify that:</strong>");
            const isChecked = formData.nocDeclaration?.includes(
              dec.id?.toString(),
            );
            let displayContent = dec.content;
            if (hasHeader) {
              displayContent = dec.content
                .replace(/<p><strong>I certify that:<\/strong><\/p>/g, "")
                .trim();
            }

            return (
              <div key={dec.id || index}>
                {/* Render header separately only once for the first item */}
                {index === 0 && hasHeader && (
                  <div
                    style={{
                      marginBottom: "10px",
                      paddingBottom: "7px",
                      borderBottom: "2px solid #E5E7EB",
                      fontSize: "15px",
                      fontWeight: "600",
                      color: "#1F2937",
                    }}
                  >
                    I certify that:
                  </div>
                )}

                {/* Render the actual declaration content */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "9px",
                    marginBottom:
                      index < declarations.length - 1 ? "20px" : "0",
                  }}
                >
                  <div
                    style={{
                      flexShrink: 0,
                      display: "flex",
                      alignItems: "center",
                    }}
                  >
                    <Checkbox
                      checked={isChecked}
                      onChange={(e) => {
                        const id = dec.id.toString();
                        const updated = e.target.checked
                          ? [...(formData.nocDeclaration || []), id]
                          : (formData.nocDeclaration || []).filter(
                            (x) => x !== id,
                          );

                        const allPointsAccepted =
                          updated.length === declarations.length;

                        setFormData((prev) => ({
                          ...prev,
                          nocDeclaration: updated,
                          is_declaration: allPointsAccepted,
                        }));
                        if (updated.length === declarations.length) {
                          setFieldErrors((prev) => ({
                            ...prev,
                            nocDeclaration: "",
                          }));
                        }
                      }}
                      sx={{
                        padding: 0,
                        color: isChecked ? "#10B981" : "#9CA3AF",
                        "&.Mui-checked": {
                          color: "#10B981",
                        },
                        "& .MuiSvgIcon-root": {
                          fontSize: "20px",
                        },
                      }}
                    />
                  </div>

                  <div
                    style={{
                      flex: 1,
                      fontSize: "14px",
                      lineHeight: "1.5",
                      color: "#374151",
                      paddingTop: "2px",
                    }}
                    dangerouslySetInnerHTML={{
                      __html: displayContent,
                    }}
                  />
                </div>
              </div>
            );
          })}

          {/* Error Message - Only show when validation fails */}
          {fieldErrors.nocDeclaration && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
                padding: "12px 16px",
                marginTop: "16px",
                backgroundColor: "#FEF2F2",
                borderRadius: "6px",
                border: "2px solid #EF4444",
              }}
            >
              <div
                style={{
                  width: "20px",
                  height: "20px",
                  borderRadius: "50%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: "#EF4444",
                  color: "#FFFFFF",
                  fontWeight: "bold",
                  fontSize: "12px",
                  flexShrink: 0,
                }}
              >
                ✗
              </div>
              <Typography
                sx={{
                  fontWeight: 500,
                  fontSize: "14px",
                  color: "#991B1B",
                }}
              >
                {fieldErrors.nocDeclaration}
              </Typography>
            </div>
          )}
        </div>
      </FormSection>
    );
  };
  const handleCloseFileViewer = useCallback(() => {
    if (fileViewerData?.url) {
      window.URL.revokeObjectURL(fileViewerData.url); // Revoke the created URL
    }
    setFileViewerData(null);
  }, [fileViewerData]);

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

  return (
    <div style={cardStyle}>
      {/* 🔹 Header Wrapper (BackButton slightly raised) */}
      <div style={{ position: "relative", marginBottom: "16px" }}>
        <HeaderSection
          processId="3"
          iconConfig={headerIconConfig}
          showEfileButton
        />
      </div>

      {error && <Alerts type="error" variant="outlined" message={error} />}

      <form
        onSubmit={(e) => {
          e.preventDefault();
        }}
      >
        <FormSection>
          <h3 style={sectionHeadingStyle}>Employee Information</h3>

          <div style={gridRowStyle}>
            <TextField
              label="Employee ID"
              name="employeeid"
              value={formData.employeeid || ""}
              InputProps={{ readOnly: true }}
              fullWidth
            />

            <TextField
              label="Employee Name"
              name="facultyname"
              value={formData.facultyname || ""}
              InputProps={{ readOnly: true }}
              fullWidth
            />

            <TextField
              label="Father's Name"
              name="fathername"
              value={formData.fathername || ""}
              InputProps={{ readOnly: true }}
              InputLabelProps={{ shrink: true }}
              fullWidth
            />
            <TextField
              label="Spouse Name"
              name="spouse"
              value={formData.spouse || ""}
              InputProps={{ readOnly: true }}
              fullWidth
            />
          </div>

          <div style={gridRowStyle}>
            <TextField
              label="Department"
              name="department"
              value={formData.department || ""}
              InputProps={{ readOnly: true }}
              fullWidth
            />
            <TextField
              label="Designation"
              name="designation"
              value={formData.designation || ""}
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
              <CertificateDetails
                formData={formData}
                onFormChange={handleChange}
                fieldErrors={fieldErrors}
                triggerDocumentMove={triggerDocumentMove}
                initialData={fetchedDraftData}
              />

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
            width: "100%",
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

        <FormSection>
          <h3 style={sectionHeadingStyle}>Remarks and Actions</h3>

          <RemarksSectionNoPreview
            remarks={formData.remarks}
            onRemarksChange={(value) => {
              setFormData((prev) => ({ ...prev, remarks: value }));
              if (!isInitialLoad) {
                setIsSavedSuccessfully(false);
              }
              if (!value || value.trim() === "") {
                setFieldErrors((prev) => ({
                  ...prev,
                  remarks: "Remarks are required for submission",
                }));
              } else {
                if (fieldErrors.remarks) {
                  setFieldErrors((prev) => ({ ...prev, remarks: "" }));
                }
              }
            }}
            isDraftMode={false}
            onSaveDraft={() => {
              if (fieldErrors.remarks) {
                setFieldErrors((prev) => ({ ...prev, remarks: "" }));
              }
              handleSave();
            }}
            priority={formData.priority}
            onPriorityChange={(value) => {
              setFormData((prev) => ({ ...prev, priority: value }));
              if (!isInitialLoad) setIsSavedSuccessfully(false);
              setFieldErrors((prev) => ({ ...prev, priority: "" }));
            }}
            onSave={handleSave}
            onSubmit={handleSubmit}
            isSavedSuccessfully={isSavedSuccessfully}
            draft={true}
            loading={loading}
            initiator={true}
            remarksError={fieldErrors.remarks}
            taskId={taskId || originalTaskId}
            processId={3}
            onDeleteSuccess={() => navigate("/HR-INB-001")}
            deleteLabel="Delete Request"
            showHandle={true}
            onCancel={() => navigate("/HR-INB-001")}
            required={true}
          />
        </FormSection>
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

export default EmployeeVisitForm;