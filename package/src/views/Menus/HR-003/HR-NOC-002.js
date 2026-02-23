

/**
 * @fileoverview NOC component for handling NOC - No Objection Certificate requests.
 * Manages form data, validation, API interactions for approving the task, submitting,
 * for NOC related to employee.
 * @module NOC
 * @author Rovita
 * @date 06/12/2025
 * @since 1.0.0
 * @version 1.0.1
 * @lastmodifiedby Rakshana
 * @modifieddate 14/02/2026
 */

import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from "react";
import { useNavigate, useLocation } from "react-router-dom";
import Cookies from "js-cookie";
import { FormLabel } from "@mui/material";

import TextField from "@mui/material/TextField";
import OfficeOrderPreview from "src/components/Process/PdfPreview.js";
import Swal from "sweetalert2";
import FormSection from "src/components/ui/TopColorCard.js";
import HeaderSection from "src/components/Process/HeaderSection";
import Roadmap from "src/components/Process/RoadMap";
import CommentsHistory from "src/components/Process/CommentsSection";
import ApproverSection from "src/components/Process/ApproverSection";
import DocumentsGrid from "src/components/Process/DocumentsGrid_2.js";
import { HostName, HostName2 } from "src/assets/host/Host";
import TemplateAccordion from "src/views/Menus/HR-003/HR-NOC-005.js";
import {
  decryptData,
  encryptPayloadForGo,
} from "src/components/Encryption/EncryptionKey";
import {
  Typography,
  Box,
  Radio,
  RadioGroup,
  FormControlLabel,
  FormControl,
  Checkbox,
} from "@mui/material";
import EmployeeEfilePopup from "src/views/Menus/HR-010/HR-EFL-003.js";
import { styled } from "@mui/system";

const ACTIVITY_RESOURCES_HOST = HostName2;
const ACTIVITY_RESOURCES_ENDPOINT = "/ActivityResources";
const DYNAMIC_TEMPLATE_API = `${HostName2}/DynamicTemplate`;

const sectionBoxStyle = {
  gridColumn: "1 / -1",
  border: "1px solid #e0e0e0",
  padding: "20px",
  borderRadius: "8px",
  marginTop: "16px",
  marginBottom: "16px",
};

const subHeadingStyle = {
  marginBottom: "15px",
  marginTop: "0px",
  fontSize: "16px",
  fontWeight: "600",
  color: "#374151",
};

const tableHeaderStyle = {
  textAlign: "left",
  padding: "10px",
  borderBottom: "2px solid #ddd",
  backgroundColor: "#f3f4f6",
  fontSize: "13px",
  fontWeight: "600",
};

const tableCellStyle = {
  padding: "10px",
  borderBottom: "1px solid #eee",
  fontSize: "14px",
};

const sectionHeadingStyle = {
  margin: 0,
  fontSize: "16px",
  fontWeight: "600",
  letterSpacing: "0.3px",
};

const formatDisplayDate = (dateStr) => {
  if (
    !dateStr ||
    dateStr === "null" ||
    dateStr === "undefined" ||
    dateStr === "NULL"
  )
    return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return dateStr;
  }
  if (dateStr.includes("-")) {
    const parts = dateStr.split("-");
    if (parts.length === 3) {
      if (
        parts[0].length === 2 &&
        parts[1].length === 2 &&
        parts[2].length === 4
      ) {
        return `${parts[2]}-${parts[1]}-${parts[0]}`;
      }
    }
  }
  if (dateStr.includes("T")) {
    return dateStr.split("T")[0];
  }
  return dateStr;
};

const ApprovalForm = ({ taskData, onClose, color, ref }) => {
  const navigate = useNavigate();
  const location = useLocation();

  const actualTaskData = useMemo(() => {
    const data = taskData || location.state?.taskData || {};
    if (data.TaskId || data.taskid) {
      return {
        ...data,
        TaskId: data.TaskId || data.taskid,
        Processid: data.ProcessId || data.Processid || "3",
        ActivitySeqNo: data.ActivitySeqNo || data.activityseqno,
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
        Processid: extractedRecord.processid || extractedRecord.ProcessId,
      };
    }
    return null;
  }, [taskData, location.state]);

  const [formData, setFormData] = useState({
    employeeid: "",
    facultyname: "",
    fathername: "",
    spousename: "",
    department: "",
    designation: "",
    employeegroup: "",
    EmployeeType: "",
    Category: "",
    GradePayPayInfo: "",
    DateofBirth: "",
    DateofAppointment: "",
    DateofJoining: "",
    DateofRetirement: "",
    DateofConfirmation: "",
    DateofProbation: "",
    DateofAppointmentinPresentPost: "",
    serviceAtIITM: "",
    visitfrom: "",
    visitto: "",
    natureofparticipation_value: "",
    country: "",
    city: "",
    claimtype: "",
    remarks: "",
    priority: "",
    typeOfCertificate: "",
    certificateType: "",
    passportType: "",
    passportNumber: "",
    passportIssueDate: "",
    passportTillDate: "",
    reasonForVisit: "",
    nocForDependant: false,
    nocDeclaration: "",
    dependants: [],
  });

  const [templateList, setTemplateList] = useState([]);
  const [dynamicApiData, setDynamicApiData] = useState(null);
  const [priority, setPriority] = useState("17");
  const [showPreview, setShowPreview] = useState(false);
  const [loading, setLoading] = useState(false);
  const [previewData, setPreviewData] = useState(null);
  const [activityResources, setActivityResources] = useState([]);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [taskId, setTaskId] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [isEfilePopupOpen, setIsEfilePopupOpen] = useState(false);
  const [isSavedSuccessfully, setIsSavedSuccessfully] = useState(false);
  const [approvalAction, setApprovalAction] = useState("");
  const [returnToUser, setReturnToUser] = useState("");
  const [sendBackToMe, setSendBackToMe] = useState(false);
  const [apiReturnUserOptions, setApiReturnUserOptions] = useState([]);
  const [approverRemarks, setApproverRemarks] = useState("");
  const [checklistData, setChecklistData] = useState([]);
  const [checklistAnswers, setChecklistAnswers] = useState({});
  const [declarationRecords, setDeclarationRecords] = useState([]);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState(null);
  const [editingTemplateIndex, setEditingTemplateIndex] = useState(null);

  const [certificateIds, setCertificateIds] = useState({
    certificate_id: "",
    purpose_id: "",
  });
  const [
    initialSavedQuestionnaireAnswers,
    setInitialSavedQuestionnaireAnswers,
  ] = useState({});
  const [previousDesignationHistory, setPreviousDesignationHistory] = useState(
    [],
  );
  const userRole = Cookies.get("selectedRole");
  const sessionId = Cookies.get("session_id");
  const jwtToken = Cookies.get("HRToken");
  const documentsGridRef = useRef(null);

  const headerIconConfig = useMemo(
    () => ({
      guidelines: true,
      video: true,
      heldoc: true,
      flowchart: true,
    }),
    [],
  );

  const handleEFile = () => {
    const currentEmployeeId = formData.employeeid;
    setSelectedEmployeeId(currentEmployeeId);
    setIsEfilePopupOpen(true);
  };
  const handleCloseEfilePopup = () => {
    setIsEfilePopupOpen(false);
    setSelectedEmployeeId("");
  };

  const checkboxStates = useMemo(() => {
    const choiceString = dynamicApiData?.choice || "";
    if (!choiceString)
      return {
        is_service_certificate_needed: false,
        is_vigilance_certificate_needed: false,
        is_noc_needed: false,
        is_forward_by_email: false,
      };

    const choices = choiceString.split(",").map((c) => c.trim());
    return {
      is_service_certificate_needed: choices.includes("Service Certificate"),
      is_vigilance_certificate_needed: choices.includes(
        "Vigilance Certificate",
      ),
      is_noc_needed: choices.includes("No Objection Certificate"),
      is_forward_by_email: choices.includes(
        "Application Forwarding (By Post/ Email)",
      ),
    };
  }, [dynamicApiData?.choice]);

  const fetchQuestionnaire = useCallback(async () => {
    if (!formData.passportType) {
      setChecklistData([]);
      return;
    }
    try {
      const payload = {
        token: "HRFGVJISOVp1fncC",
        P_id: sessionId,
        QuestionType: formData.passportType,
      };
      const encryptedPayload = await encryptPayloadForGo(payload);

      const response = await fetch(`${HostName}/noc_questionnaire`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ Data: encryptedPayload }),
      });
      if (!response.ok) {
        setChecklistData([]);
        return;
      }
      const jsonResponse = await response.json();
      const decryptedData = await decryptData(jsonResponse.Data);

      const parsedData =
        typeof decryptedData === "string"
          ? JSON.parse(decryptedData)
          : decryptedData;
      const records = parsedData?.Data?.Records || [];
      setChecklistData(records);
    } catch (err) {
      console.error("Error fetching questionnaire:", err);
      setChecklistData([]);
    }
  }, [formData.passportType, sessionId, jwtToken]);

  useEffect(() => {
    fetchQuestionnaire();
  }, [fetchQuestionnaire]);

  useEffect(() => {
    if (
      checklistData.length > 0 &&
      initialSavedQuestionnaireAnswers &&
      Object.keys(initialSavedQuestionnaireAnswers).length > 0
    ) {
      const populatedAnswers = {};
      checklistData.forEach((q) => {
        const key = q.keyvalue;
        const savedValue = initialSavedQuestionnaireAnswers[key];

        if (savedValue !== undefined && savedValue !== null) {
          if (q.type === "radio") {
            if (savedValue === "Yes" || savedValue == 2) {
              populatedAnswers[q.id] = "Yes";
            } else if (savedValue === "No" || savedValue == 1) {
              populatedAnswers[q.id] = "No";
            } else {
              populatedAnswers[q.id] = ""; 
            }
          } else if (q.type === "text") {
            populatedAnswers[q.id] = String(
              savedValue === "null" ? "" : savedValue,
            );
          }
        }
      });
      setChecklistAnswers(populatedAnswers);
    }
  }, [checklistData, initialSavedQuestionnaireAnswers]);

  const handleChecklistRadioChange = (questionId, value) => {
    setChecklistAnswers((prev) => ({ ...prev, [questionId]: value }));
  };
  const handleChecklistTextChange = (questionId, value) => {
    setChecklistAnswers((prev) => ({ ...prev, [questionId]: value }));
  };

  const fetchActivityResources = useCallback(async () => {
    const processId = actualTaskData?.Processid || 3;
    const activityId = actualTaskData?.ActivitySeqNo;
    try {
      if (!jwtToken || !sessionId) return;
      const rawPayload = {
        token: "HRFGVJISOVp1fncC",
        P_id: sessionId,
        ProcessId: Number(processId),
        ActivityId: Number(activityId),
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
      const encryptedResponse = await response.json();
      const decryptedObj = await decryptData(encryptedResponse?.Data);
      const parsed =
        typeof decryptedObj === "string"
          ? JSON.parse(decryptedObj)
          : decryptedObj;
      setActivityResources(parsed?.Data?.Records ?? []);
    } catch (err) {
      console.error("Fetch Activity Resources Error:", err);
    }
  }, [actualTaskData, sessionId, jwtToken]);

  const fetchCertificateTemplate = useCallback(
    async (record, overrideTaskId = null) => {
      try {
        const employeeGroup =
          record.employee_group || record.employeeGroup || "";
        const purposeNameRaw = record.choice || record.purpose_name || "";
        const certificateTypeName =
          record.certificate_type_name || record.certificate_type || "";
        const currentTaskId =
          overrideTaskId || taskId || actualTaskData?.TaskId || null;

        const payload = {
          token: "HRFGVJISOVp1fncC",
          P_id: sessionId,
          Mode: "render",
          ProcessId: 3,
          Conditions: {
            EmployeeGroup: employeeGroup,
            purpose: purposeNameRaw,
            certificate_type: certificateTypeName,
          },
          TaskId: currentTaskId,
        };

        const encryptedPayload = await encryptPayloadForGo(payload);
        const response = await fetch(DYNAMIC_TEMPLATE_API, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${jwtToken}`,
          },
          body: JSON.stringify({ Data: encryptedPayload }),
        });

        const json = await response.json();
        const decrypted = await decryptData(json.Data);
        const parsed =
          typeof decrypted === "string" ? JSON.parse(decrypted) : decrypted;
        const records = parsed?.Data?.Records || [];

        const templates = records.map((template) => ({
          id: template.res_id || template.id || null,
          title: template.res_template_type || purposeNameRaw,
          referenceNo: template.res_reference || "",
          to_column: template.res_to_column || "",
          referenceDate: formatDisplayDate(template.res_order_date),
          subject: template.res_subject || "",
          refsubject: template.res_reference || "",
          body: template.res_body_html || "",
          header: template.res_header_html || "",
          footer: template.res_signature_html || "",
        }));

        setTemplateList(templates);
      } catch (err) {
        console.error("Template Fetch Error:", err);
        setTemplateList([]);
      }
    },
    [sessionId, jwtToken, taskId, actualTaskData?.TaskId],
  );

  const fetchNocData = useCallback(
    async (taskIdToFetch) => {
      if (!taskIdToFetch) return;
      setLoading(true);
      setIsInitialLoad(true);
      try {
        const payload = {
          P_id: sessionId,
          task_id: taskIdToFetch,
          token: "HRFGVJISOVp1fncC",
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
        const encryptedResponse = await response.json();
        const decrypted = await decryptData(encryptedResponse.Data);
        let parsed =
          typeof decrypted === "string" ? JSON.parse(decrypted) : decrypted;

        const rootRecord = parsed?.Data?.Records?.[0];
        if (!rootRecord) return;

        const questionInfo = rootRecord.question_info || {}; 
        setInitialSavedQuestionnaireAnswers(questionInfo);

        const apiDeclarations = rootRecord.declaration_details || [];
        setDeclarationRecords(
          apiDeclarations.map((item) => ({
            id: item.declaration_id,
            content: item.declaration_content,
          })),
        );

        const certDetails = rootRecord.certificate_details || {};
        const empInfo = rootRecord.employee_info || {};

        let previousDesignations = [];
        const rawHist = certDetails.previous_designation_history;

        if (Array.isArray(rawHist)) {
          previousDesignations = rawHist;
        } else if (typeof rawHist === "string") {
          try {
            const parsed = JSON.parse(rawHist);
            if (Array.isArray(parsed)) previousDesignations = parsed;
          } catch (e) {
            console.error("Parse error for designation history", e);
          }
        }

        const formattedDesignations = previousDesignations.map(
          (item, index) => ({
            id: index + 1,
            postName: item["01_post"] || item.post || "-",
            fromDate: item["02_from"] || item.from || "-",
            toDate: item["03_to"] || item.to || "-",
          }),
        );
        setPreviousDesignationHistory(formattedDesignations);

        let parsedDependants = [];
        try {
          const rawDep = certDetails.dependent_info;
          const depObj =
            typeof rawDep === "string" ? JSON.parse(rawDep) : rawDep;
          const rawArray =
            depObj?.dependents || (Array.isArray(depObj) ? depObj : []);

          parsedDependants = rawArray.map((item) => ({
            name: item["01_name"] || "-",
            relationship: item["02_relation"] || "-", 
            age: item["03_age"] || "-",
          }));
        } catch (e) {
          console.error("Error parsing dependent info:", e);
        }
        const combinedRecord = {
          ...certDetails,
          employee_group: empInfo["Employee Group"]?.trim() || "",
          prospectus_enclosed: certDetails.hs_prospectus == 1,
          duties_affected: certDetails.hs_duty_affect == 1,
          hod_recommendation: certDetails.hs_hod_rec == 1,
        };
        fetchCertificateTemplate(combinedRecord, taskIdToFetch);
        setPriority(certDetails.priority ? String(certDetails.priority) : "17");
        setDynamicApiData(combinedRecord);
        setInitialSavedQuestionnaireAnswers(questionInfo || {});
        setCertificateIds({
          certificate_id: certDetails.certificate_type || "",
          purpose_id: certDetails.purpose || "",
        });

        setFormData((prev) => ({
          ...prev,
          employeeid: empInfo.EmployeeId || certDetails.initiated_by || "",
          facultyname:
            empInfo["Employee Name"] || certDetails.employee_name || "",
          fathername: empInfo["Father's Name"] || "",
          spousename: empInfo["spousename"],
          department: empInfo.Department || "",
          designation: empInfo.Designation || "",
          employeegroup: empInfo["Employee Group"]?.trim() || "",
          EmployeeType: empInfo["Employee Type"] || "",
          Category: empInfo.Category?.trim() || "",
          GradePayPayInfo: empInfo["Grade Pay & Pay Info"] || "",
          serviceAtIITM:
            empInfo["Service at IITM"] || certDetails.service_at_iitm || "",
          DateofBirth: formatDisplayDate(empInfo["Date of Birth"]),
          DateofJoining: formatDisplayDate(empInfo["Date of Joining"]),
          typeOfCertificate: certDetails.certificate_type_name || "",
          certificateType: certDetails.purpose_name || "",
          passportType: certDetails.choice || "",
          noc_for: certDetails.noc_for,
          passportNumber: certDetails.passport_number || "",
          passportIssueDate: formatDisplayDate(certDetails.issued_date),
          passportTillDate: formatDisplayDate(certDetails.valid_till),
          country: certDetails.country || "",
          reasonForVisit: certDetails.purpose_of_visit || "",
          nocDeclaration: apiDeclarations.length > 0 ? "Yes" : "No",
          dependants: parsedDependants,
          ipr_completed_on: empInfo["IPR Completed On"],
          posh_training_completed_on: empInfo["Posh Training Completed On"],
          reference_no: certDetails.reference_no || "",
        }));
      } catch (err) {
        console.error("Fetch Noc Data Error:", err);
        Swal.fire("Error", "Failed to load application data", "error");
      } finally {
        setLoading(false);
        setIsInitialLoad(false);
      }
    },
    [sessionId, jwtToken, fetchCertificateTemplate],
  );

  const fetchSendBackToMeStatus = useCallback(async () => {
    const taskId = actualTaskData?.TaskId;
    const processId = actualTaskData?.Processid;
    const activityId = actualTaskData?.ActivitySeqNo;
    const sessionId = Cookies.get("session_id");
    const SENDBACK_ENDPOINT = `${HostName2}/GetSendBackToMe`;
    try {
      const jwtToken = Cookies.get("HRToken");
      const body = {
        token: "HRFGVJISOVp1fncC",
        session_id: sessionId,
        P_id: sessionId,
        ProcessId: processId,
        ReturnToActivityId: activityId,
        TaskId: taskId,
      };
      const encryptedPayload = await encryptPayloadForGo(body);
      const response = await fetch(SENDBACK_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ Data: encryptedPayload }),
      });
      const responseText = await response.text();
      let encryptedResponse = JSON.parse(responseText);
      let decryptedString = await decryptData(encryptedResponse?.Data);
      let parsedData =
        decryptedString.startsWith("{") || decryptedString.startsWith("[")
          ? JSON.parse(decryptedString)
          : decryptedString;
      const sendBackToMeValue = parsedData?.Data?.Records?.sendbacktome;
      if (sendBackToMeValue) setSendBackToMe(true);
    } catch (err) {}
  }, [
    actualTaskData?.TaskId,
    actualTaskData?.Processid,
    actualTaskData?.ActivitySeqNo,
    sessionId,
  ]);

  const fetchApiReturnUsers = useCallback(async () => {
    const taskId = actualTaskData?.TaskId;
    const sessionId = Cookies.get("session_id");
    if (!taskId || !sessionId) return;
    try {
      const jwtToken = Cookies.get("HRToken");
      const body = {
        token: "HRFGVJISOVp1fncC",
        P_id: sessionId,
        ProcessId: actualTaskData?.Processid,
        Current_Activity: actualTaskData?.ActivitySeqNo,
        TaskId: taskId,
      };
      const encryptedPayload = await encryptPayloadForGo(body);
      const response = await fetch(`${HostName2}/GetReturnRole`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ Data: encryptedPayload }),
      });
      const responseText = await response.text();
      let jsonResponse = JSON.parse(responseText);
      let decryptedData = await decryptData(jsonResponse?.Data);
      let parsedDecrypted =
        typeof decryptedData === "string"
          ? JSON.parse(decryptedData)
          : decryptedData;
      const records = parsedDecrypted?.Data?.Records || [];
      const options = records.map((record) => ({
        value: String(record.user_id || record.UserId),
        label: `${record.role_name || record.RoleName}`,
      }));
      setApiReturnUserOptions(options);
    } catch (err) {
      console.error("Error in fetchApiReturnUsers:", err);
    }
  }, [
    actualTaskData?.TaskId,
    actualTaskData?.Processid,
    actualTaskData?.ActivitySeqNo,
  ]);

  const hasInitiallyFetchedRef = useRef(false);
  useEffect(() => {
    const loadAllData = async () => {
      const inboxId = actualTaskData?.TaskId;
      if (!inboxId || hasInitiallyFetchedRef.current) return;
      hasInitiallyFetchedRef.current = true;
      setLoading(true);
      try {
        await Promise.all([
          fetchApiReturnUsers(),
          fetchNocData(inboxId),
          fetchActivityResources(),
        ]);
        setTimeout(() => fetchSendBackToMeStatus(), 1000);
      } catch (error) {
      } finally {
        setLoading(false);
      }
    };
    loadAllData();
  }, [actualTaskData?.TaskId]);

  const handleSave = async (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    try {
      setLoading(true);
      const jwtToken = Cookies.get("HRToken");
      const sessionId = Cookies.get("session_id");
      const userId = Cookies.get("EmpId");
      const userRole = Cookies.get("selectedRole");
      const currentTaskId = taskId || actualTaskData?.TaskId;

      const certTypeId = certificateIds?.certificate_id
        ? String(certificateIds.certificate_id)
        : "";
      const templatesJsonPayload = templateList.map((t) => ({
        id: t.id ? parseInt(t.id, 10) : null,
        certificate_type: certTypeId,
        purpose: String(certificateIds?.purpose_id || ""),
        order_no: t.referenceNo || "",
        order_date: t.referenceDate || "",
        header_html: t.header || "",
        to_column: t.to_column || "",
        subject: t.subject || "",
        reference: t.referenceNo || "",
        body_html: t.body || "",
        signature_html: t.footer || "",
        cc_to: t.cc_to || "",
        footer_html: t.footer_html || "",
      }));

      const questionnairePayload = formatChecklistAnswersForApi();
      const requestpayload = {
        token: "HRFGVJISOVp1fncC",
        P_id: sessionId,
        typeofsubmit: "draft",
        p_task_id: currentTaskId,
        p_process_id: 3,
        p_employee_id: formData.employeeid,
        p_employee_name: formData.facultyname,
        p_certificate_type: certificateIds?.certificate_id
          ? parseInt(certificateIds.certificate_id, 10)
          : null,
        p_purpose: certificateIds?.purpose_id
          ? parseInt(certificateIds.purpose_id, 10)
          : null,
        p_user_id: userId,
        p_task_status_id: 22,
        p_is_task_approved: 1,
        p_current_activity_seq_no: actualTaskData?.ActivitySeqNo,
        p_priority: Number(priority),
        p_initiated_by: userId,
        p_current_user: userId,
        p_comment_user: userId,
        p_user_role: userRole,
        p_choice: dynamicApiData?.choice || formData.certificateType || "",
        p_pass_decl: formData.nocDeclaration === "Yes" ? 1 : 0,
        p_comment: approverRemarks || formData.remarks || "",
        p_templates_json: templatesJsonPayload,
        p_conditions: {
          EmployeeGroup: formData.employeegroup,
          certificate_type: formData.typeOfCertificate || "",
          purpose: formData.certificateType || "",
        },
        p_fa_data: questionnairePayload,
      };

      const encryptedPayload = await encryptPayloadForGo(requestpayload);
      const multipartData = new FormData();
      multipartData.append("Data", encryptedPayload);
      if (documentsGridRef.current?.getFiles) {
        documentsGridRef.current.getFiles().forEach((doc) => {
          if (doc.file) multipartData.append("file", doc.file, doc.file.name);
        });
      }
      const response = await fetch(`${HostName}/nocsubmit`, {
        method: "POST",
        headers: { Authorization: `Bearer ${jwtToken}` },
        body: multipartData,
      });
      const json = await response.json();
      if (response.ok) {
        const decrypted = await decryptData(json.Data);
        const parsed =
          typeof decrypted === "string" ? JSON.parse(decrypted) : decrypted;
        const newTaskId =
          parsed?.Data?.Records?.[0]?.p_task_id ||
          parsed?.TaskId ||
          parsed?.p_task_id;
        if (newTaskId) setTaskId(newTaskId);
        setIsSavedSuccessfully(true);
        Swal.fire({
          title: "Saved!",
          text: "Draft updated successfully.",
          icon: "success",
          timer: 1500,
        });
        return true;
      }
    } catch (err) {
      console.error("Save error:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (!approvalAction) {
      Swal.fire("Select Action", "Please choose Approve or Reject.", "warning");
      return;
    }
    if (
      approvalAction === "reject" &&
      (!returnToUser || !approverRemarks.trim())
    ) {
      Swal.fire(
        "Incomplete Rejection",
        "User and Remarks are required for rejection.",
        "warning",
      );
      return;
    }
    const isApprove = approvalAction === "approve";
    const isReject = approvalAction === "reject";
    try {
      setLoading(true);
      const jwtToken = Cookies.get("HRToken");
      const sessionId = Cookies.get("session_id");
      const userId = Cookies.get("EmpId");
      const currentTaskId = taskId || actualTaskData?.TaskId;
      let returnRoleLabel = "";
      if (isReject && returnToUser) {
        const selectedOption = apiReturnUserOptions.find(
          (opt) => String(opt.value) === String(returnToUser),
        );
        returnRoleLabel = selectedOption ? selectedOption.label : "";
      }
      const certTypeId = certificateIds?.certificate_id
        ? String(certificateIds.certificate_id)
        : "";
      const templatesJsonPayload = templateList.map((t) => ({
        id: t.id ? parseInt(t.id, 10) : null,
        certificate_type: certTypeId,
        purpose: String(certificateIds?.purpose_id || ""),
        order_no: t.referenceNo || "",
        order_date: t.referenceDate || "",
        header_html: t.header || "",
        to_column: t.to_column || "",
        subject: t.subject || "",
        reference: t.referenceNo || "",
        body_html: t.body || "",
        signature_html: t.footer || "",
        cc_to: t.cc_to || "",
        footer_html: t.footer_html || "",
      }));

      const questionnairePayload = formatChecklistAnswersForApi();
      const requestpayload = {
        token: "HRFGVJISOVp1fncC",
        P_id: sessionId,
        typeofsubmit: "submit",
        p_task_id: currentTaskId,
        p_process_id: 3,
        p_employee_id: formData.employeeid,
        p_employee_name: formData.facultyname,
        p_current_user: userId,
        p_comment_user: userId,
        p_certificate_type: parseInt(certTypeId, 10),
        p_purpose: parseInt(certificateIds?.purpose_id, 10),
        p_task_status_id: isApprove ? 4 : 10,
        p_is_task_approved: isApprove ? 1 : 0,
        p_is_task_rejected: isReject ? 1 : 0,
        p_is_task_return: isReject ? 1 : 0,
        p_pass_decl: formData.nocDeclaration === "Yes" ? 1 : 0,
        p_current_activity_seq_no: actualTaskData?.ActivitySeqNo,
        p_priority: Number(priority),
        p_return_to_user: isReject ? returnToUser : "",
        p_return_to_role: isReject ? returnRoleLabel : "",
        p_send_back_to_me: sendBackToMe,
        p_send_back_to_user: sendBackToMe ? userId : "",
        p_initiated_by: userId,
        p_choice: dynamicApiData?.choice || formData.certificateType || "",
        p_comment: approverRemarks || formData.remarks || "",
        p_templates_json: templatesJsonPayload,
        p_conditions: {
          EmployeeGroup: formData.employeegroup,
          certificate_type: formData.typeOfCertificate || "",
          purpose: formData.certificateType || "",
        },
        p_user_id: userId,
        p_user_role: Cookies.get("selectedRole"),
        p_fa_data: questionnairePayload,
      };

      const encryptedPayload = await encryptPayloadForGo(requestpayload);
      const multipartData = new FormData();
      multipartData.append("Data", encryptedPayload);
      if (documentsGridRef.current?.getFiles) {
        documentsGridRef.current.getFiles().forEach((doc) => {
          if (doc.file) multipartData.append("file", doc.file, doc.file.name);
        });
      }
      const response = await fetch(`${HostName}/nocsubmit`, {
        method: "POST",
        headers: { Authorization: `Bearer ${jwtToken}` },
        body: multipartData,
      });
      if (response.ok) {
        Swal.fire({
          title: isApprove ? "Approved!" : "Returned!",
          icon: "success",
          timer: 3000,
        });
        navigate("/HR-INB-001");
      }
    } catch (err) {
      console.error("Submit error:", err);
    } finally {
      setLoading(false);
    }
  };

  const renderCertificateDetailsContent = () => {
    if (!dynamicApiData) return null;
    const certType = formData.typeOfCertificate;
    const purpose = formData.certificateType;

    return (
      <>
        <div style={gridRowStyle}>
          <TextField
            label="Type of Certificate"
            value={certType || ""}
            fullWidth
            InputProps={{ readOnly: true }}
          />
          <TextField
            label="Purpose"
            value={purpose || ""}
            fullWidth
            InputProps={{ readOnly: true }}
          />

          {certType === "Forwarding of Application" && purpose !== "Intimation" && (
            <TextField
              label="Reference Number"
              value={formData.reference_no || ""}
              fullWidth
              InputProps={{ readOnly: true }}
            />
          )}

          {purpose === "Others" && (
            <TextField
              label="Others"
              value={dynamicApiData.other_purpose_details || ""}
              fullWidth
              InputProps={{ readOnly: true }}
            />
          )}

          {formData.typeOfCertificate === "No Objection / Identity Certificate" &&
            formData.certificateType === "Passport" && (
              <>
                <TextField
                  label="NOC Passport for"
                  value={formData.noc_for || ""}
                  fullWidth
                  InputProps={{ readOnly: true }}
                />

                {["Additional Booklet", "Renewal", "Others"].includes(
                  formData.noc_for,
                ) && (
                  <>
                    <TextField
                      label="Passport Number"
                      value={formData.passportNumber || ""}
                      fullWidth
                      InputProps={{ readOnly: true }}
                    />
                    <TextField
                      label="Issued Date"
                      value={formData.passportIssueDate || ""}
                      fullWidth
                      InputProps={{ readOnly: true }}
                    />
                    <TextField
                      label="Valid Till"
                      value={formData.passportTillDate || ""}
                      fullWidth
                      InputProps={{ readOnly: true }}
                    />
                  </>
                )}
              </>
            )}
        </div>

        {purpose === "Higher Studies" && (
          <div style={sectionBoxStyle}>
            <h4 style={subHeadingStyle}>Higher Studies Details</h4>
            <div style={gridRowStyle}>
              <TextField
                label="Type of Study"
                value={dynamicApiData.type_of_study || ""}
                fullWidth
                InputProps={{ readOnly: true }}
              />
            </div>
            <div style={gridRowStyle}>
              <TextField
                label="Name of the Programme"
                value={dynamicApiData.programme_or_course || ""}
                fullWidth
                InputProps={{ readOnly: true }}
              />
              <TextField
                label="Type of Programme"
                value={dynamicApiData.type_of_programme || ""}
                fullWidth
                InputProps={{ readOnly: true }}
              />
              <TextField
                label="Mode of Study"
                value={dynamicApiData.mode_of_study || ""}
                fullWidth
                InputProps={{ readOnly: true }}
              />
              <TextField
                label="Duration in Years"
                value={dynamicApiData.duration || ""}
                fullWidth
                InputProps={{ readOnly: true }}
              />
              <TextField
                label="Name of University / Institute"
                value={dynamicApiData.university_name || ""}
                fullWidth
                InputProps={{ readOnly: true }}
              />
              <TextField
                label="Academic Year"
                value={dynamicApiData.academic_year || ""}
                fullWidth
                InputProps={{ readOnly: true }}
              />
              <TextField
                label="Start of the Program"
                value={dynamicApiData.start_of_the_program || ""}
                fullWidth
                InputProps={{ readOnly: true }}
              />
            </div>
          </div>
        )}

        {purpose === "Outside Assignment" && (
          <div style={sectionBoxStyle}>
            <h4 style={subHeadingStyle}>Outside Assignment Details</h4>
            <div style={gridRowStyle}>
              <TextField
                label="Name of the Institution / Organisation"
                value={dynamicApiData.institution_name || ""}
                fullWidth
                InputProps={{ readOnly: true }}
              />
              <TextField
                label="Address of Institution / Organisation"
                value={dynamicApiData.institution_address || ""}
                fullWidth
                InputProps={{ readOnly: true }}
              />
              <TextField
                label="Post Name"
                value={dynamicApiData.post_name || ""}
                fullWidth
                InputProps={{ readOnly: true }}
              />
              <TextField
                label="Duration"
                value={dynamicApiData.duration || ""}
                fullWidth
                InputProps={{ readOnly: true }}
              />
              <TextField
                label="From Date"
                value={formatDisplayDate(dynamicApiData.from_date)}
                fullWidth
                InputProps={{ readOnly: true }}
              />
              <TextField
                label="To Date"
                value={formatDisplayDate(dynamicApiData.to_date)}
                fullWidth
                InputProps={{ readOnly: true }}
              />
              <FormControl component="fieldset" fullWidth>
                <FormLabel component="legend">
                  Is Honorarium / Monetary benefit *
                </FormLabel>
                <RadioGroup
                  row
                  value={dynamicApiData.is_honorarium === 1 ? "yes" : "no"}
                >
                  <FormControlLabel
                    value="yes"
                    control={<Radio />}
                    label="Yes"
                    disabled
                  />
                  <FormControlLabel
                    value="no"
                    control={<Radio />}
                    label="No"
                    disabled
                  />
                </RadioGroup>
              </FormControl>
            </div>
            {dynamicApiData.is_honorarium === 1 && (
              <TextField
                label="Please Specify the Details of Honorarium / Monetary benefit"
                value={dynamicApiData.honorarium_details}
                fullWidth
                multiline
                rows={2}
                InputProps={{ readOnly: true }}
              />
            )}
          </div>
        )}

        {certType === "Service Certificate" &&
          formData.certificateType === "School Admission" && (
            <div style={sectionBoxStyle}>
              <h4 style={subHeadingStyle}>School Admission Details</h4>
              <div style={gridRowStyle}>
                <TextField
                  label="Dependent Name"
                  value={dynamicApiData.dependent_name || ""}
                  fullWidth
                  InputProps={{ readOnly: true }}
                />
                <TextField
                  label="School Name"
                  value={dynamicApiData.school_name || ""}
                  fullWidth
                  InputProps={{ readOnly: true }}
                />
                <TextField
                  label="School Address"
                  value={dynamicApiData.school_address || ""}
                  fullWidth
                  InputProps={{ readOnly: true }}
                />
                <TextField
                  label="Academic Year"
                  value={dynamicApiData.academic_year || ""}
                  fullWidth
                  InputProps={{ readOnly: true }}
                />
              </div>
            </div>
          )}

        {purpose === "Visa" && (
          <div style={sectionBoxStyle}>
            <h4 style={subHeadingStyle}>Passport/Visa Details</h4>
            <div style={gridRowStyle}>
              <TextField
                label="Passport Number"
                value={dynamicApiData.passport_number || ""}
                fullWidth
                InputProps={{ readOnly: true }}
              />
              <TextField
                label="Issued Date"
                value={dynamicApiData.issued_date || ""}
                fullWidth
                InputProps={{ readOnly: true }}
              />
              <TextField
                label="Valid Till"
                value={dynamicApiData.valid_till || ""}
                fullWidth
                InputProps={{ readOnly: true }}
              />
              <TextField
                label="From Date"
                value={dynamicApiData.visit_from_date || ""}
                fullWidth
                InputProps={{ readOnly: true }}
              />
              <TextField
                label="To Date"
                value={dynamicApiData.visit_to_date || ""}
                fullWidth
                InputProps={{ readOnly: true }}
              />
              <TextField
                label="Country"
                value={dynamicApiData.country || ""}
                fullWidth
                InputProps={{ readOnly: true }}
              />
              <TextField
                label="State"
                value={dynamicApiData.state || ""}
                fullWidth
                InputProps={{ readOnly: true }}
              />
              <TextField
                label="City"
                value={dynamicApiData.city || ""}
                fullWidth
                InputProps={{ readOnly: true }}
              />
              <TextField
                label="Purpose of Visit"
                value={dynamicApiData.purpose_of_visit || ""}
                fullWidth
                InputProps={{ readOnly: true }}
              />
              <TextField
                label="Financial Assistance"
                value={dynamicApiData.financial_assistance || ""}
                fullWidth
                InputProps={{ readOnly: true }}
              />
              {dynamicApiData.financial_assistance === "With Financial Assistance" && (
                <TextField
                  label="Financial Assistance Details"
                  value={dynamicApiData.project_type || ""}
                  fullWidth
                  InputProps={{ readOnly: true }}
                />
              )}
            </div>
          </div>
        )}

        {certType === "Residential Certificate" && (
          <div style={sectionBoxStyle}>
            <h4 style={subHeadingStyle}>Residential Address</h4>
            <TextField
              label="Address"
              value={dynamicApiData.residential_address || ""}
              fullWidth
              InputProps={{ readOnly: true }}
              sx={{ mb: 3 }}
            />
            {formData.dependants?.length > 0 && (
              <>
                <h4 style={subHeadingStyle}>Dependant Information</h4>
                <Box
                  sx={{
                    border: "1px solid #E0E0E0",
                    borderRadius: "8px",
                    overflow: "hidden",
                    backgroundColor: "#fff",
                    mt: 1,
                  }}
                >
                  <table
                    style={{
                      width: "100%",
                      borderCollapse: "collapse",
                      fontSize: "14px",
                    }}
                  >
                    <thead>
                      <tr style={{ backgroundColor: "#F3F4F6" }}>
                        <th style={tableHeaderStyle}>Name</th>
                        <th style={tableHeaderStyle}>Relationship</th>
                      </tr>
                    </thead>
                    <tbody>
                      {formData.dependants.map((dep, index) => (
                        <tr
                          key={index}
                          style={{
                            backgroundColor:
                              index % 2 === 0 ? "#FFFFFF" : "#F9FAFB",
                            borderBottom:
                              index < formData.dependants.length - 1
                                ? "1px solid #F3F4F6"
                                : "none",
                          }}
                        >
                          <td style={tableCellStyle}>{dep.name || "-"}</td>
                          <td style={tableCellStyle}>
                            {dep.relationship || dep.relation || "-"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </Box>
              </>
            )}
          </div>
        )}

        {certType === "Forwarding of Application" && (
          <>
            {/* Box 1: Additional Documents (Only for Intimation) */}
            {purpose === "Intimation" && (
              <div style={sectionBoxStyle}>
                <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                  Additional Documents Required
                </Typography>
                <Box sx={{ display: "flex", gap: 4, mb: 3, flexWrap: "wrap" }}>
                  <FormControlLabel
                    control={<Checkbox checked={checkboxStates.is_service_certificate_needed} readOnly />}
                    label="Service Certificate"
                  />
                  <FormControlLabel
                    control={<Checkbox checked={checkboxStates.is_vigilance_certificate_needed} readOnly />}
                    label="Vigilance Certificate"
                  />
                  <FormControlLabel
                    control={<Checkbox checked={checkboxStates.is_noc_needed} readOnly />}
                    label="No Objection Certificate"
                  />
                  <FormControlLabel
                    control={<Checkbox checked={checkboxStates.is_forward_by_email} readOnly />}
                    label="Forward by Email"
                  />
                </Box>

                {checkboxStates.is_vigilance_certificate_needed && (
                  <Box sx={{ mb: 3, p: 2, border: "1px solid #eee", borderRadius: "8px", backgroundColor: "#fff" }}>
                    <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 1.5 }}>
                      Vigilance Certificate Information
                    </Typography>
                    <div style={gridRowStyle}>
                      <TextField label="Apps Forwarded (Yearly)" value={dynamicApiData.applications_forwarded_yearly || ""} fullWidth InputProps={{ readOnly: true }} />
                      <TextField label="Training (Last 2 yrs)" value={dynamicApiData.training_programs_last_2yrs || ""} fullWidth InputProps={{ readOnly: true }} />
                      <TextField label="Posh Training Date" value={formatDisplayDate(formData.posh_training_completed_on)} fullWidth InputProps={{ readOnly: true }} />
                      <TextField label="Previous IPR Date" value={formatDisplayDate(formData.ipr_completed_on)} fullWidth InputProps={{ readOnly: true }} />
                    </div>
                  </Box>
                )}
              </div>
            )}

            {/* Box 2: Forwarding / Intimation Details */}
            <div style={sectionBoxStyle}>
              <Typography variant="h6" sx={{ fontWeight: 600, mb: 2, fontSize: "16px", color: "#333" }}>
                Forwarding / Intimation Details
              </Typography>
              <div style={gridRowStyle}>
                <TextField label="Advertisement No" value={dynamicApiData.advertisement_no || ""} fullWidth InputProps={{ readOnly: true }} />
                <TextField label="Advertisement Date" value={formatDisplayDate(dynamicApiData.advertisement_date)} fullWidth InputProps={{ readOnly: true }} />
                <TextField label="Name of the Post" value={dynamicApiData.post_name || ""} fullWidth InputProps={{ readOnly: true }} />
                <TextField label="Name of the Institution / Organisation" value={dynamicApiData.institution_name || ""} fullWidth InputProps={{ readOnly: true }} />
              </div>
              <div style={gridRowStyle}>
                <TextField label="Last Date for Receipt of Application" value={formatDisplayDate(dynamicApiData.last_date_for_application)} fullWidth InputProps={{ readOnly: true }} />
                <TextField label="Details of Position Applied For" value={dynamicApiData.position_details || ""} fullWidth InputProps={{ readOnly: true }} />
                <TextField label="Nature of Post Applied *" value={dynamicApiData.nature_of_post_applied || ""} fullWidth InputProps={{ readOnly: true }} />
                <TextField label="Post Applied Under *" value={dynamicApiData.post_applied_under || ""} fullWidth InputProps={{ readOnly: true }} />
              </div>
            </div>

            {/* Box 3: Previous Designation History */}
            {previousDesignationHistory?.length > 0 && (
              <div style={sectionBoxStyle}>
                <Typography variant="h6" sx={{ fontWeight: 600, mb: 2, fontSize: "16px", color: "#333" }}>
                  Previous Designation History
                </Typography>
                <Box
                  sx={{
                    border: "1px solid #E0E0E0",
                    borderRadius: "8px",
                    overflow: "hidden",
                    backgroundColor: "#fff",
                  }}
                >
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "14px" }}>
                    <thead>
                      <tr style={{ backgroundColor: "#F3F4F6" }}>
                        <th style={{ ...tableHeaderStyle, width: "50%" }}>POST NAME</th>
                        <th style={tableHeaderStyle}>FROM DATE</th>
                        <th style={tableHeaderStyle}>TO DATE</th>
                      </tr>
                    </thead>
                    <tbody>
                      {previousDesignationHistory.map((item, index) => (
                        <tr key={item.id} style={{ backgroundColor: index % 2 === 0 ? "#FFFFFF" : "#F9FAFB" }}>
                          <td style={tableCellStyle}>{item.postName}</td>
                          <td style={tableCellStyle}>{item.fromDate}</td>
                          <td style={tableCellStyle}>{item.toDate}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </Box>
              </div>
            )}
          </>
        )}
      </>
    );
  };

  const getCertificateTypeForDocuments = useMemo(() => {
    if (
      formData.typeOfCertificate === "Residential Certificate" ||
      formData.typeOfCertificate === "Forwarding of Application"
    ) {
      return formData.typeOfCertificate;
    }
    return formData.certificateType || "";
  }, [formData.certificateType, formData.typeOfCertificate]);

  useEffect(() => {
    if (getCertificateTypeForDocuments) {
      setInternalApiPayload((prev) => ({
        ...prev,
        CurrentActivity: actualTaskData?.ActivitySeqNo || 1,
        Context: {
          ...prev.Context,
          EmployeeGroup: formData.employeegroup,
        },
      }));
    }
  }, [
    getCertificateTypeForDocuments,
    formData.employeegroup,
    actualTaskData?.ActivitySeqNo,
  ]);

  const formatChecklistAnswersForApi = () => {
    const formattedAnswers = {};
    checklistData.forEach((item) => {
      const answer = checklistAnswers[item.id];
      if (answer !== undefined && answer !== null && answer !== "") {
        formattedAnswers[item.keyvalue] = answer;
      } else if (item.type === "radio") {
        formattedAnswers[item.keyvalue] = "";
      }
    });
    return formattedAnswers;
  };

  const handlePreview = async () => {
    if (!isSavedSuccessfully) {
      Swal.fire("Save Required", "Please save as draft first", "warning");
      return;
    }
    setLoading(true);
    try {
      const currentTaskId = taskId || actualTaskData?.TaskId;
      const payload = {
        token: "HRFGVJISOVp1fncC",
        task_id: String(currentTaskId),
        process_id: 3,
        status: "draft",
        P_id: sessionId,
      };
      const encrypted = await encryptPayloadForGo(payload);
      setPreviewData({ requestBody: { Data: encrypted } });
      setShowPreview(true);
    } catch (err) {
    } finally {
      setLoading(false);
    }
  };

  const returnUserOptions = useMemo(() => {
    const options = [{ value: "", label: "Select Next/Return User" }];
    if (apiReturnUserOptions.length > 0) options.push(...apiReturnUserOptions);
    else if (actualTaskData?.InitiatedBy)
      options.push({
        value: String(actualTaskData.InitiatedBy),
        label: String(actualTaskData.InitiatedBy),
      });
    return options;
  }, [apiReturnUserOptions, actualTaskData?.InitiatedBy]);

  const [internalApiPayload, setInternalApiPayload] = useState({
    token: "HRFGVJISOVp1fncC",
    P_id: sessionId,
    ProcessId: 3,
    Current_Activity: actualTaskData?.ActivitySeqNo,
    TaskId: actualTaskData?.TaskId,
    Context: {
      EmployeeGroup: formData.employeegroup,
      purpose: formData.certificateType,
      certificate_type: formData.typeOfCertificate,
    },
  });

  useEffect(() => {
    setInternalApiPayload((prev) => ({
      ...prev,
      TaskId: actualTaskData?.TaskId,
      Context: {
        ...prev.Context,
        EmployeeGroup: formData.employeegroup,
        purpose: formData.certificateType,
        certificate_type: formData.typeOfCertificate,
      },
    }));
  }, [
    actualTaskData?.TaskId,
    formData.employeegroup,
    formData.certificateType,
    formData.typeOfCertificate,
  ]);

  const handleApprovalActionChange = (action) => {
    setApprovalAction(approvalAction === action ? "" : action);
    if (action !== "reject") {
      setReturnToUser("");
    }
  };

  const handleTemplateUpdate = useCallback((index, updatedTemplateData) => {
    setTemplateList((prevList) => {
      const newList = [...prevList];
      let processedBody = updatedTemplateData.body || "";
      processedBody = processedBody.replace(/<ul>([\s\S]*?)<\/ul>/g, (match, innerContent) => {
        if (innerContent.includes('data-list="ordered"')) {
          const cleanedContent = innerContent.replace(/\s*data-list="ordered"/g, '').replace(/\s*data-list="bullet"/g, '').replace(/<span class="ql-ui" contenteditable="false"><\/span>/g, '');
          return `<ol>${cleanedContent}</ol>`;
        }
        const cleanedBullet = innerContent.replace(/\s*data-list="bullet"/g, '').replace(/\s*data-list="ordered"/g, '').replace(/<span class="ql-ui" contenteditable="false"><\/span>/g, '');
        return `<ul>${cleanedBullet}</ul>`;
      });
      processedBody = processedBody.replace(/<ol>([\s\S]*?)<\/ol>/g, (match, innerContent) => {
        const cleanedContent = innerContent.replace(/\s*data-list="ordered"/g, '').replace(/\s*data-list="bullet"/g, '').replace(/<span class="ql-ui" contenteditable="false"><\/span>/g, '');
        return `<ol>${cleanedContent}</ol>`;
      });
      processedBody = processedBody.replace(/\s*data-list="ordered"/g, '');
      processedBody = processedBody.replace(/\s*data-list="bullet"/g, '');
      processedBody = processedBody.replace(/<span class="ql-ui" contenteditable="false"><\/span>/g, '');
      processedBody = processedBody.replace(/<p class="ql-align-center"([^>]*)>/g, (match, rest) => rest.includes('style=') ? match.replace(/style="([^"]*)"/, 'style="text-align: center; $1"').replace(/ class="ql-align-center"/g, '') : `<p style="text-align: center;"${rest}>`.replace(/ class="ql-align-center"/g, ''));
      processedBody = processedBody.replace(/<p class="ql-align-right"([^>]*)>/g, (match, rest) => rest.includes('style=') ? match.replace(/style="([^"]*)"/, 'style="text-align: right; $1"').replace(/ class="ql-align-right"/g, '') : `<p style="text-align: right;"${rest}>`.replace(/ class="ql-align-right"/g, ''));
      processedBody = processedBody.replace(/<p class="ql-align-justify"([^>]*)>/g, (match, rest) => rest.includes('style=') ? match.replace(/style="([^"]*)"/, 'style="text-align: justify; $1"').replace(/ class="ql-align-justify"/g, '') : `<p style="text-align: justify;"${rest}>`.replace(/ class="ql-align-justify"/g, ''));
      processedBody = processedBody.replace(/ class="ql-align-center"/g, '').replace(/ class="ql-align-right"/g, '').replace(/ class="ql-align-justify"/g, '');
      
      newList[index] = { ...updatedTemplateData, body: processedBody };
      return newList;
    });
  }, []);

  const handleCancel = () => (onClose ? onClose() : navigate(-1));

  if (loading && isInitialLoad)
    return <div style={loadingStyle}>Loading NOC data...</div>;

  return (
    <div style={containerStyle}>
      <div style={cardStyle}>
        <HeaderSection
          processId={actualTaskData?.Processid}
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
        <Roadmap
          payload={{
            token: "HRFGVJISOVp1fncC",
            P_id: sessionId,
            ProcessId: actualTaskData?.Processid,
            Current_Activity: actualTaskData?.ActivitySeqNo,
            Conditions: {
              EmployeeGroup: formData.employeegroup,
              purpose: formData.certificateType,
              certificate_type: formData.typeOfCertificate,
            },
          }}
        />
        <div
          style={{
            maxHeight: "100%",
            overflowY: "auto",
            border: "1px solid #E5E7EB",
            borderRadius: "12px",
            backgroundColor: "#FFFFFF",
            boxShadow: "0 2px 8px rgba(0, 0, 0, 0.08)",
          }}
        >
          <div style={{ padding: "20px" }}>
            <div
              style={{
                position: "sticky",
                top: 0,
                zIndex: 10,
                backgroundColor: "#FFFFFF",
                borderRadius: "8px",
                padding: "5px",
                marginBottom: "20px",
              }}
            >
              <ApproverSection
                approvalAction={approvalAction}
                handleApprovalActionChange={handleApprovalActionChange}
                returnToUser={returnToUser}
                setReturnToUser={setReturnToUser}
                returnUserOptions={returnUserOptions}
                approverRemarks={approverRemarks}
                setApproverRemarks={setApproverRemarks}
                handleSave={handleSave}
                handleSubmit={handleSubmit}
                handlePreview={handlePreview}
                sendBackToMe={sendBackToMe}
                setSendBackToMe={setSendBackToMe}
                priority={priority}
                setPriority={setPriority}
                onCancel={handleCancel}
              />
            </div>

            <CardContainer>
              <Box sx={{ display: "flex", gap: 2, marginBottom: "20px", flexDirection: { xs: "column", md: "row" } }}>
                <Box sx={{ flex: "0 0 55%", minHeight: "300px" }}>
                  <CommentsHistory taskId={actualTaskData?.TaskId} processId={3} sessionId={sessionId} headerColor="#3F51B5" />
                </Box>
                <Box sx={{ flex: "0 0 44%" }}>
                  <DocumentsGrid
                    taskId={actualTaskData?.TaskId}
                    ref={documentsGridRef}
                    EmployeeID={formData.employeeid || actualTaskData?.InitiatedBy}
                    color={color}
                    apiPayload={internalApiPayload}
                    certificateType={getCertificateTypeForDocuments}
                    employeeGroup={formData.employeegroup}
                    mode="approver"
                  />
                </Box>
              </Box>
            </CardContainer>

            <FormSection sx={{ marginBottom: "20px" }}>
              <h3 style={sectionHeadingStyle}>Employee Information</h3>
              <br />
              <div style={gridRowStyle}>
                <TextField label="Employee ID" value={formData.employeeid} InputProps={{ readOnly: true }} />
                <TextField label="Employee Name" value={formData.facultyname} InputProps={{ readOnly: true }} />
                <TextField label="Father's Name" value={formData.fathername} InputProps={{ readOnly: true }} />
                <TextField label="Spouse Name" value={formData.spousename} InputProps={{ readOnly: true }} />
                <TextField label="Department" value={formData.department} InputProps={{ readOnly: true }} />
                <TextField label="Designation" value={formData.designation} InputProps={{ readOnly: true }} />
                <TextField label="Employee Type" value={formData.EmployeeType} InputProps={{ readOnly: true }} />
                <TextField label="Category" value={formData.Category} InputProps={{ readOnly: true }} />
                <TextField label="Grade Pay" value={formData.GradePayPayInfo} InputProps={{ readOnly: true }} />
                <TextField label="Date of Birth" value={formData.DateofBirth} InputProps={{ readOnly: true }} />
                <TextField label="Joining Date" value={formData.DateofJoining} InputProps={{ readOnly: true }} />
                <TextField label="Service at IITM" value={formData.serviceAtIITM} InputProps={{ readOnly: true }} />
              </div>
            </FormSection>

            <FormSection sx={{ marginBottom: "20px" }}>
              <h3 style={sectionHeadingStyle}>Certificate Details</h3>
              <br />
              {renderCertificateDetailsContent()}
              <div style={{ marginTop: "20px" }}>
                {templateList.map((item, index) => (
                  <TemplateAccordion
                    key={index}
                    index={index}
                    templateData={item}
                    isEditing={editingTemplateIndex === index}
                    onEditRequest={(idx) => setEditingTemplateIndex(idx)}
                    onUpdate={handleTemplateUpdate}
                    onCancel={() => setEditingTemplateIndex(null)}
                  />
                ))}
              </div>
            </FormSection>

            {checklistData && checklistData.length > 0 && (
              <FormSection sx={{ marginBottom: "20px" }}>
                <h3 style={sectionHeadingStyle}>Checklist Questionnaire</h3>
                <Box sx={{ mt: 3, p: 1 }}>
                  <Box sx={{ display: "grid", gridTemplateColumns: "3fr 1fr", pb: 1, mb: 2, borderBottom: "2px solid #e0e0e0" }}>
                    <Typography sx={{ fontWeight: "bold", fontSize: "13px", color: "#616161", textTransform: "uppercase" }}>Question / Description</Typography>
                    <Typography sx={{ fontWeight: "bold", fontSize: "13px", color: "#616161", textTransform: "uppercase" }}>Response</Typography>
                  </Box>
                  {checklistData.map((item, index) => (
                    <Box key={item.id || index} sx={{ display: "grid", gridTemplateColumns: "3fr 1fr", gap: 3, alignItems: "center", mb: 2, pb: 2, borderBottom: index !== checklistData.length - 1 ? "1px solid #f0f0f0" : "none" }}>
                      <Typography variant="subtitle1" sx={{ fontWeight: 500, color: "#374151", fontSize: "14px", lineHeight: 1.5 }}>{index + 1}. {item.question}</Typography>
                      <Box>
                        {item.type === "radio" ? (
                          <FormControl component="fieldset" error={!!fieldErrors[`checklist_${item.id}`]}>
                            <RadioGroup row name={`question-${item.id}`} value={checklistAnswers[item.id] || ""} onChange={(e) => handleChecklistRadioChange(item.id, e.target.value)}>
                              <FormControlLabel value="Yes" control={<Radio size="small" />} label="Yes" />
                              <FormControlLabel value="No" control={<Radio size="small" />} label="No" />
                            </RadioGroup>
                          </FormControl>
                        ) : item.type === "text" ? (
                          <TextField fullWidth multiline minRows={2} maxRows={4} variant="outlined" size="small" value={checklistAnswers[item.id] || ""} onChange={(e) => handleChecklistTextChange(item.id, e.target.value)} sx={{ mt: 1 }} />
                        ) : null}
                      </Box>
                    </Box>
                  ))}
                </Box>
              </FormSection>
            )}

            {declarationRecords && declarationRecords.length > 0 && (
              <FormSection sx={{ marginBottom: "20px" }}>
                <h3 style={sectionHeadingStyle}>Declaration</h3>
                <Box sx={{ mt: 2.5, p: 3, border: "1px solid #E0E0E0", borderRadius: "8px", backgroundColor: "#FAFAFA" }}>
                  <Box sx={{ p: 2.5, backgroundColor: "#FFFFFF", borderRadius: "6px", border: "1px solid #E5E7EB" }}>
                    {declarationRecords.map((record, index) => {
                      const hasHeader = record.content?.includes("<strong>I certify that:</strong>");
                      return (
                        <Box key={record.id || index}>
                          {index === 0 && hasHeader && (
                            <Box sx={{ mb: 2.5, pb: 1.5, borderBottom: "2px solid #E5E7EB" }} dangerouslySetInnerHTML={{ __html: record.content.split("</strong></p>")[0] + "</strong></p>" }} />
                          )}
                          <Box sx={{ display: "flex", alignItems: "flex-start", mb: index < declarationRecords.length - 1 ? 2.5 : 0, pb: index < declarationRecords.length - 1 ? 2.5 : 0, borderBottom: index < declarationRecords.length - 1 ? "1px solid #F3F4F6" : "none" }}>
                            <Box sx={{ mt: 0.5, mr: 1.5, flexShrink: 0 }}><Checkbox checked={true} readOnly sx={{ padding: 0, color: "#10B981", "&.Mui-checked": { color: "#10B981" } }} /></Box>
                            <Box sx={{ flex: 1, fontSize: "14px", lineHeight: 1.7, color: "#374151", pt: 0.5, "& p": { margin: 0, padding: 0 } }} dangerouslySetInnerHTML={{ __html: hasHeader && index === 0 ? record.content.split("</strong></p>")[1] || record.content : record.content }} />
                          </Box>
                        </Box>
                      );
                    })}
                  </Box>
                  <Box sx={{ display: "flex", alignItems: "center", justifyContents: "space-between", p: 2, mt: 2.5, backgroundColor: "#ECFDF5", borderRadius: "6px", border: "2px solid #10B981" }}>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                      <Box sx={{ width: "24px", height: "24px", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", backgroundColor: "#10B981", color: "#FFFFFF", fontWeight: "bold", fontSize: "14px" }}>✓</Box>
                      <Typography sx={{ fontWeight: 600, fontSize: "14px", color: "#065F46" }}>The employee has accepted all the declaration points above during submission.</Typography>
                    </Box>
                  </Box>
                </Box>
              </FormSection>
            )}
          </div>
        </div>
      </div>
      {showPreview && previewData && (
        <OfficeOrderPreview requestBody={previewData.requestBody} onBack={() => setShowPreview(false)} />
      )}
    </div>
  );
};

const containerStyle = { width: "100%", minHeight: "100vh", display: "flex", justifyContent: "center", alignItems: "flex-start", padding: "10px" };
const cardStyle = { width: "100%", maxWidth: "1800px", padding: "24px", borderRadius: "16px", boxShadow: "0 10px 25px rgba(0,0,0,0.1)", backgroundColor: "#fff" };
const gridRowStyle = { display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "12px", marginBottom: "12px" };
const loadingStyle = { display: "flex", justifyContent: "center", alignItems: "center", height: "100vh", fontSize: "18px", color: "#6B7280" };
const CardContainer = styled(Box)(({ theme }) => ({ width: "100%" }));

export default ApprovalForm;