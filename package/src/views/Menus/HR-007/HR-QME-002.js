/**
 * @file QmsMasterApproval.js
 * @author Susmitha V
 * @date 13-01-2026
 * @version 1.0
 * @description Quarters Master Management Component for handling quarter master records
 * in approval workflows. This component provides functionality to view, edit, and
 * approve quarter master data submissions with support for draft loading,
 * validation, and integration with approval systems.
 *
 * @overview
 * This component serves as the main interface for managing quarter master records
 * in the QMS (Quarters Management System) approval process. It handles:
 * - Loading and displaying draft quarter data from inbox
 * - Quarter record CRUD operations in table format
 * - Integration with approval workflow (approve/reject/return)
 * - Comments and history tracking
 * - Employee e-file access
 * - Different behaviors for "New" vs "Existing" quarter types
 *
 * @dependencies
 * React, React Router, Material-UI, SweetAlert2, Custom UI Components
 *
 * @usage
 * <QmsMaster record={processRecord} taskId={taskIdentifier} />
 *
 * @props
 * @param {Object} record - Process record object containing task and process details
 * @param {string} taskId - Unique identifier for the current task
 */

import React, { useEffect, useState, useMemo, useCallback } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Container, IconButton, Collapse } from "@mui/material";
import { gradientFlow } from "src/components/ui/InfoCards";
import DependentSectionCard from "../../../components/ui/TopColorCard";
import HeaderSection from "../../../components/Process/HeaderSection";

import { HostName, HostName2, Host } from "src/assets/host/Host";
import CommonDataTable from "../../../components/ui/Exceltable";

import {
  decryptData,
  encryptPayloadForGo,
} from "src/components/Encryption/EncryptionKey";
import Cookies from "js-cookie";
import Swal from "sweetalert2";

import Roadmap from "src/components/Process/RoadMap";
import ApproverSection from "src/components/Process/ApproverSectionNoPreview";
import CommentsHistory from "src/components/Process/CommentsSection";
import EmployeeEfilePopup from "src/views/Menus/HR-010/HR-EFL-003";

/**
 * QmsMaster Component - Main component for quarters master data management in approval workflow
 * @component
 * @param {Object} props - Component props
 * @param {Object} props.record - Process record containing task details
 * @param {string} props.taskId - Task identifier for loading draft data
 * @returns {JSX.Element} Rendered QmsMaster component
 */
const QmsMasterApproval = ({ record = {}, taskData }) => {
  const navigate = useNavigate();
  const location = useLocation();

  // State for UI controls
  const [openQd, setOpenQd] = useState(true); // Controls collapse state of quarter details section

  // State for approval workflow
  const [remarks, setRemarks] = useState(""); // Remarks for approval actions
  const [priority, setPriority] = useState(""); // Default priority level
  const [quartersType, setQuartersType] = useState(""); // Type of quarters: "New" or "Existing"
  const [qautersTypeSearch, setQautersTypeSearch] = useState(""); // Search term for quarters type
  const [approvalAction, setApprovalAction] = useState(""); // Current approval action (approve/reject/return)

  // State for dropdown data loading
  const [loadingBuildings, setLoadingBuildings] = useState(false); // Loading state for building data
  const [quatersTypeList, setQuatersTypeList] = useState([]); // List of quarter types
  const [quarterCategoryList, setQuarterCategoryList] = useState([]); // List of quarter categories
  const [selectedQuarterCategory, setSelectedQuarterCategory] = useState(null); // Currently selected category

  // State for building and quarters selection
  const [buildingNumbers, setBuildingNumbers] = useState([]); // List of building numbers
  const [selectedBuildingNumbers, setSelectedBuildingNumbers] = useState([]); // Selected building(s)
  const [isBuildingEnabled, setIsBuildingEnabled] = useState(false); // Building selection enabled state

  // State for quarters number selection
  const [quartersNumber, setQuartersNumber] = useState([]); // List of quarter numbers
  const [selectedQuartersNumber, setSelectedQuartersNumber] = useState([]); // Selected quarter(s)
  const [isQuartersEnabled, setIsQuartersEnabled] = useState(false); // Quarters selection enabled state
  const [returnUserOptions, setReturnUserOptions] = useState([]);
  const [approverRemarks, setApproverRemarks] = useState("");
  // Configuration for header section icons
  const headerIconConfig = useMemo(
    () => ({
      guidelines: true, // Show guidelines icon
      video: true, // Show video tutorial icon
      heldoc: true, // Show help documentation icon
      flowchart: true, // Show process flowchart icon
    }),
    [],
  );

  // Form state management
  const [isFormOpen, setIsFormOpen] = useState(false); // Form modal open state
  const [isEditing, setIsEditing] = useState(false); // Form in edit mode
  const [editingIndex, setEditingIndex] = useState(null); // Index of row being edited
  const [form, setForm] = useState({
    // Form field values
    quarters_category: "",
    building_number: "",
    quarters_number: "",
    display_name: "",
    street: "",
    floor: "",
    plinth_area: "",
    license_fees: "",
    service_charge: "",
    caution_deposit: "",
    swd_charge: "",
    quarters_status: "",
    isServantQuarters: "",
    servantQuartersNo: "",
    address: "",
    effectiveFrom: "",
    garageCharges: "",
    campus: "",
  });
  const [campusOptions, setCampusOptions] = useState([]);
  // State for validation and data loading

  // Table data state
  const [tableRows, setTableRows] = useState([]); // Rows displayed in data table

  // Draft data state
  const [draftData, setDraftData] = useState(null); // Draft data loaded from backend
  const [isDraftLoading, setIsDraftLoading] = useState(false); // Loading state for draft data
  const [draftSaved, setDraftSaved] = useState(null); // Draft save status

  // E-file popup state
  const [isEfilePopupOpen, setIsEfilePopupOpen] = useState(false); // E-file popup visibility
  const [selectedEmployeeId, setSelectedEmployeeId] = useState(null); // Selected employee ID for e-file

  // Approval workflow state
  const [returnToUser, setReturnToUser] = useState(""); // User to return task to
  const [sendBackToMe, setSendBackToMe] = useState(false); // Flag to send task back to current user

  // Field validation errors
  const [fieldErrors, setFieldErrors] = useState({}); // Object storing field validation errors
  /** @type {[boolean, Function]} Loading state for data fetching */
  const [loading, setLoading] = useState(true);

  /** @type {[string, Function]} Error message state */
  const [error, setError] = useState(null);
  const [loadingReturnUsers, setLoadingReturnUsers] = useState(false);
  const [isSigningAuthorityEnabled, setIsSigningAuthorityEnabled] =
    useState(true);

  // Constants from cookies and location
  const path = location.pathname; // Current route path
  const color = "#ed6c02"; // Primary color theme (orange)
  const userRole = Cookies.get("selectedRole"); // Current user role from cookies
  const sessionId = Cookies.get("session_id"); // Session ID from cookies
  const commentsHeaderColor = "#3F51B5"; // Color for comments section header
  const GET_ROLE_API = `${HostName2}/GetReturnRole`;
  const SENDBACK_ENDPOINT = `${HostName2}/GetSendBackToMe`;
  const { taskId: initialTaskId } = location.state || {};
  const jwtToken = Cookies.get("HRToken");

  // const normalizedRecord = useMemo(() => {
  //   const source = record || draftData?.[0];

  //   if (!source) return null;

  //   return {
  //     taskId: source.taskid ?? initialTaskId ?? "",
  //     processId: source.processid ?? "",
  //     activitySeqNo: source.activityseqno ?? "",
  //   };
  // }, [record, draftData, initialTaskId]);

  // const taskId = normalizedRecord?.taskId ?? "";
  // const processId = normalizedRecord?.processId ?? "";
  // const activitySeqNo = normalizedRecord?.activitySeqNo ?? "";

  const actualTaskData = useMemo(() => {
    const data = taskData || location.state?.taskData || {};

    if (data.TaskId || data.taskid) {
      return {
        ...data,
        taskId: data.TaskId || data.taskid,
        processId: data.ProcessId || data.Processid || "3",
        activitySeqNo: data.ActivitySeqNo || data.activityseqno,
      };
    }

    if (data.Data?.Records?.length > 0) {
      const extractedRecord = data.Data.Records[0];
      return {
        ...extractedRecord,
        taskId: extractedRecord.taskid || extractedRecord.TaskId,
        processId:
          extractedRecord.processid || extractedRecord.ProcessId || "3",
        activitySeqNo:
          extractedRecord.activityseqno || extractedRecord.ActivitySeqNo,
      };
    }

    return null;
  }, [taskData, location.state]);

  const taskId = actualTaskData?.taskId ?? "";
  const processId = actualTaskData?.processId ?? "";
  const activitySeqNo = actualTaskData?.activitySeqNo ?? "";

  console.log("activity no:", activitySeqNo); // 2
  console.log("processId:", processId); // 7
  console.log("taskId:", taskId); // uuid

  /**
   * Fetches the list of users available for return operations
   *
   * @async
   * @returns {Promise<void>}
   */
  /**
   * Fetches the list of users available for return operations
   *
   * @async
   * @returns {Promise<void>}
   */
  const fetchReturnUsers = useCallback(async () => {
    if (!taskId || !processId || !activitySeqNo || !sessionId) return;

    try {
      setLoadingReturnUsers(true);

      const rawPayload = {
        token: "HRFGVJISOVp1fncC",
        P_id: sessionId,
        ProcessId: Number(processId),
        Current_Activity: Number(activitySeqNo),
        TaskId: taskId,
      };

      const encryptedPayload = await encryptPayloadForGo(rawPayload);

      const response = await fetch(GET_ROLE_API, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ Data: encryptedPayload }),
      });

      if (!response.ok) throw new Error(`API error: ${response.status}`);

      const encryptedResponse = await response.json();
      const decryptedData = await decryptData(encryptedResponse.Data);

      const parsedData =
        typeof decryptedData === "string"
          ? JSON.parse(decryptedData)
          : decryptedData;

      console.log("Return Users API Response:", parsedData); // Debug log

      const records =
        parsedData?.Data?.Records || // First check Data.Records
        parsedData?.data?.records || // Then check data.records
        parsedData?.records || // Then check records
        []; // Default empty array

      console.log("Extracted Records:", records); // Debug log

      // Map the records correctly - the API returns user_id and role_name
      const mappedOptions = records.map((r) => {
        // The API response shows: user_id and role_name
        const userId = r.user_id || r.User_Id || "";
        const roleName = r.role_name || r.Role_Name || "Unknown Role";

        // If you need the user name, you might need to fetch it separately
        // or modify the API to include it. For now, use role_name as label.
        return {
          value: String(userId),
          label: `${roleName}`, // Using role_name since user_name is not available
        };
      });

      console.log("Mapped Options:", mappedOptions); // Debug log
      setReturnUserOptions(mappedOptions);
    } catch (e) {
      console.error("Error fetching return users:", e);
      setReturnUserOptions([]);
      // Optionally show an error to the user
      Swal.fire({
        icon: "error",
        title: "Failed to load return users",
        text: "Please try again or contact support",
        timer: 3000,
        showConfirmButton: false,
      });
    } finally {
      setLoadingReturnUsers(false);
    }
  }, [taskId, processId, activitySeqNo, sessionId, jwtToken]);

  /**
   * Checks if the send-back-to-me feature is enabled for the current task
   *
   * @async
   * @returns {Promise<void>}
   */
  const fetchSendBackToMeStatus = useCallback(async () => {
    if (!taskId || !processId || !activitySeqNo || !sessionId) {
      setIsSigningAuthorityEnabled(true);
      return;
    }

    console.log("🔥 fetchSendBackToMeStatus API CALLED");

    try {
      const rawPayload = {
        token: "HRFGVJISOVp1fncC",
        session_id: sessionId,
        P_id: taskId,
        ProcessId: processId,
        ReturnToActivityId: activitySeqNo,
        TaskId: taskId,
      };

      const encryptedPayload = await encryptPayloadForGo(rawPayload);

      const response = await fetch(SENDBACK_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ Data: encryptedPayload }),
      });

      if (!response.ok) throw new Error("API failed");

      const jsonResponse = await response.json();
      const decryptedResult = await decryptData(jsonResponse.Data);

      const parsedData =
        typeof decryptedResult === "string"
          ? JSON.parse(decryptedResult)
          : decryptedResult;

      const sendBackToMeValue =
        parsedData?.Data?.Records?.sendbacktome ??
        parsedData?.Records?.sendbacktome ??
        parsedData?.sendbacktome ??
        false;

      const shouldDisable =
        sendBackToMeValue === true ||
        sendBackToMeValue === "true" ||
        sendBackToMeValue === 1 ||
        sendBackToMeValue === "1";

      setIsSigningAuthorityEnabled(!shouldDisable);
    } catch (e) {
      console.error(e);
      setIsSigningAuthorityEnabled(true);
    }
  }, [taskId, processId, activitySeqNo, sessionId, jwtToken]);

  useEffect(() => {
    if (!taskId || !processId || !activitySeqNo) return;

    const loadAll = async () => {
      setLoading(true);
      try {
        await Promise.all([fetchReturnUsers(), fetchSendBackToMeStatus()]);
      } catch (e) {
        setError(e.message || "Initial load failed");
      } finally {
        setLoading(false);
      }
    };

    loadAll();
  }, [
    taskId,
    processId,
    activitySeqNo,
    fetchReturnUsers,
    fetchSendBackToMeStatus,
  ]);

  /**
   * Fetches draft data from backend when component loads or taskId changes
   * @async
   * @function fetchData
   * @returns {Promise<void>}
   * @description Loads draft quarter data from API, processes it, and populates form states
   */

  const formatDate = (dateString) => {
    if (!dateString) return "";

    const date = new Date(dateString);

    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();

    return `${day}-${month}-${year}`;
  };

  const fetchData = async () => {
    try {
      setIsDraftLoading(true);

      // Get authentication tokens
      const jwtToken = Cookies.get("HRToken");
      const session_id = Cookies.get("session_id");

      // Validate authentication
      if (!jwtToken || !session_id) {
        throw new Error("Authentication required");
      }

      // Construct payload with task ID
      const payloadToEncrypt = {
        token: "HRFGVJISOVp1fncC",
        P_id: session_id,
        task_id: initialTaskId,
      };

      // Encrypt payload
      const encryptedPayload = await encryptPayloadForGo(payloadToEncrypt);
      const requestBody = { Data: encryptedPayload };

      // Make API request
      const response = await fetch(
        `${Host}/quartersmaster_data_fetch_for_approval`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${jwtToken}`,
          },
          body: JSON.stringify(requestBody),
        },
      );

      // Check response status
      if (!response.ok) {
        throw new Error(`HTTP Error: ${response.status}`);
      }

      // Parse response
      const responseData = await response.json();
      const encryptedData = responseData.Data;

      // Decrypt response
      const decryptedData = await decryptData(encryptedData);

      // Process successful response
      if (decryptedData?.status === 200 && decryptedData?.data?.records) {
        const records = decryptedData.data.records;

        if (records.length > 0) {
          const firstRecord = records[0];

          // Populate form fields from draft data

          // 1. Set quarter type (use value from API or default)
          // The API response shows "quarters_type": "Existing"
          setQuartersType(firstRecord.quarters_type || "");

          // 2. Set priority
          setPriority(firstRecord.priority || "");

          // 3. Set remarks if available
          // The API response doesn't have 'comments' field, you might need to adjust this
          if (firstRecord.process_message) {
            setRemarks(firstRecord.process_message);
          }

          // 4. Set quarter category
          // The API response has "category_name": "A"
          setSelectedQuarterCategory(firstRecord.category_name || "");

          // 5. Set building name
          // The API response has "building_name": "00"
          if (firstRecord.building_name) {
            const buildingObj = {
              building_id: firstRecord.building_name, // Using building_name since building_id not in response
              building_number: firstRecord.building_name,
              label: firstRecord.building_name,
              value: firstRecord.building_name,
            };
            setSelectedBuildingNumbers([buildingObj]);
          }

          // 6. Set quarter number
          // The API response has "quarters_number": "00"
          if (firstRecord.quarters_number) {
            const quarterObj = {
              quarters_id: firstRecord.quarters_number, // Using quarters_number as ID
              quarter_number: firstRecord.quarters_number,
              label: firstRecord.quarters_number,
              value: firstRecord.quarters_number,
            };
            setSelectedQuartersNumber([quarterObj]);
          }

          // 7. Load table rows directly from draft data
          const tableRowsData = records.map((record) => ({
            id: record.task_id || `draft_${Date.now()}_${Math.random()}`,
            display_name: record.display_name || "",
            street: record.street || "",
            floor: record.floor_name || "",
            plinth_area: record.plinth_area?.toString() || "",
            license_fees: record.licence_fee?.toString() || "",
            service_charge: record.service_charge?.toString() || "",
            caution_deposit: record.caution_deposit?.toString() || "",
            swd_charge: record.swd_charge?.toString() || "",
            quarters_status: record.quarters_status || "",
            quarters_category: record.category_name || "",
            building_number: record.building_name || "",
            quarters_number: record.quarters_number || "",
            isServantQuarters: record.is_servant_quarters === 1 ? "Yes" : "No",
            servantQuartersNo: record.servant_quarters_no || "",
            address: record.address || "",
            effectiveFrom: formatDate(record.effective_from) || "",
            garageCharges: record.garage_charges || "",
            campus: record.campus_code || "",
            task_id: record.task_id,
            reference_no: record.reference_no,
            priority: record.priority || "",
            quarters_type: record.quarters_type || "",

            _isDraft: true,
            _source: "draft",
          }));

          setTableRows(tableRowsData);
          setDraftData(records);

          // Show success message
        }
      } else {
        // No draft data found
        Swal.fire({
          icon: "info",
          title: "No Draft Found",
          text: decryptedData?.message || "No draft data available",
          timer: 1500,
          showConfirmButton: false,
        });
      }
    } catch (error) {
      console.error("Error loading draft data:", error);
      Swal.fire({
        icon: "error",
        title: "Load Failed",
        text: error.message || "Failed to load draft data",
        timer: 1500,
        showConfirmButton: false,
      });
    } finally {
      setIsDraftLoading(false);
    }
  };
  /**
   * Effect hook for initial data loading
   * @effect
   * @description Fetches all initial data when component mounts, including draft data if coming from inbox
   */
  useEffect(() => {
    const fetchInitialData = async () => {
      fetchData();
    };

    fetchInitialData();
  }, []); // Empty dependency array ensures this runs only on mount

  /**
   * @function handleSave
   * @async
   * @description Saves current data as a draft to the server
   *
   * @algorithm
   * 1. Get user information from cookies
   * 2. Convert priority to number
   * 3. Prepare grid data from table rows
   * 4. Construct and encrypt draft payload
   * 5. Make API call to save draft
   * 6. Handle response and show appropriate notifications
   * 7. Store draft information locally for recovery
   *
   * @api-endpoint POST /Quarters_master_submit
   * @api-params {Object} payload
   * - typeofsubmit: "draft" (indicates draft save)
   * - process_id: 7 (quarters master process)
   * - grid_data: Array of quarter data objects
   * - comments: User remarks
   * - Various workflow and user metadata
   */
  const role = Cookies.get("selectedRole");

  // 🏫 Extract CampusCode from role
  let userCampusCode = "";
  if (role) {
    // Splitting by space, underscore or hyphen to get the first part (e.g., "IITM" from "IITM_ADMIN")
    userCampusCode = role.split(/[\s_-]/)[0].trim();
  }
  const fetchCampus = async () => {
    try {
      setLoading(true);

      // 🔐 Tokens
      const jwtToken = Cookies.get("HRToken");
      const session_id = Cookies.get("session_id");

      if (!jwtToken || !session_id) {
        throw new Error("Authentication required");
      }

      // 🔐 Payload
      const payloadToEncrypt = {
        token: "HRFGVJISOVp1fncC",
        P_id: session_id,
      };

      const encryptedPayload = await encryptPayloadForGo(payloadToEncrypt);

      // 🌐 API call
      const response = await fetch(`${HostName}/Campus_master`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ Data: encryptedPayload }),
      });

      if (!response.ok) {
        throw new Error(`HTTP Error: ${response.status}`);
      }

      // 🔓 Decrypt response
      const responseData = await response.json();
      const decryptedData = await decryptData(responseData.Data);

      let campusOptions = [];

      if (
        decryptedData?.Data?.Records &&
        Array.isArray(decryptedData.Data.Records)
      ) {
        campusOptions = decryptedData.Data.Records.map((item) => ({
          value: item.ID, // Dropdown value
          label: item.CampusCode, // Dropdown label
          campusId: item.ID, // 🔥 DB insertion
          campusCode: item.CampusCode,
          campusName: item.CampusName,
        }));

        // 🎯 Auto-select campus based on role
        if (userCampusCode) {
          const matchedCampus = campusOptions.find(
            (campus) => campus.campusCode === userCampusCode,
          );

          if (matchedCampus) {
            // Auto-populate campus in form
            setForm((prev) => ({
              ...prev,
              campus: matchedCampus.value,
              campusCode: matchedCampus.campusCode,
              campusName: matchedCampus.campusName,
            }));

            console.log(
              `Auto-selected campus: ${matchedCampus.campusCode} (${matchedCampus.campusName})`,
            );
          } else {
            console.warn(
              `Campus code "${userCampusCode}" not found in campus master`,
            );
          }
        }
      }

      setCampusOptions(campusOptions);
    } catch (err) {
      console.error("Campus fetch error:", err);
      setCampusOptions([]);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    fetchCampus();
  }, []);

  let campusID = null;

  if (form.campus) {
    // Find campus object in campusOptions
    const campusObj = campusOptions.find(
      (item) =>
        item.campusCode === form.campus ||
        item.value === form.campus ||
        item.label === form.campus,
    );

    if (campusObj) {
      campusID = campusObj.value; // ✅ This is the ID (e.g., "1")
    } else {
      // If not found, try to get from userCampusCode
      const userCampusObj = campusOptions.find(
        (item) => item.campusCode === userCampusCode,
      );
      campusID = userCampusObj?.value || null;
    }
  } else if (userCampusCode) {
    // Auto-fill with user's campus ID
    const userCampusObj = campusOptions.find(
      (item) => item.campusCode === userCampusCode,
    );
    campusID = userCampusObj?.value || null;
  }

  const handleSave = async () => {
    // Get user information from cookies
    const employeeId = Cookies.get("EmpId");

    const sessionId = Cookies.get("session_id");
    const jwtToken = Cookies.get("HRToken");

    try {
      // Convert priority to number
      const numericPriority = parseInt(priority);

      // Prepare grid data from table rows
      const gridData = tableRows.map((row, index) => {
        const buildingName = row.building_number || row.building_name || "";

        const categoryName = row.quarters_category;
        const buildingId = row.building_id ? parseInt(row.building_id) : "";
        const floorName = row.floor;

        return {
          category_name: categoryName,
          building_id: buildingId, // Numeric building ID
          building_name: buildingName, // String building name
          quarters_type: row.quarters_type || quartersType || "",
          quarters_number: row.quarters_number || "",
          quarters_status: row.quarters_status || "",
          street: row.street || "",
          floor_name: floorName, // Use floor_id from row if available
          plinth_area: row.plinth_area ? parseFloat(row.plinth_area) : null,
          licence_fee: row.license_fees ? parseFloat(row.license_fees) : null,
          service_charge: row.service_charge
            ? parseFloat(row.service_charge)
            : null,
          caution_deposit: row.caution_deposit
            ? parseFloat(row.caution_deposit)
            : null,
          swd_charge: row.swd_charge ? parseFloat(row.swd_charge) : null,
          display_name: row.display_name || row.quarters_number || "",
          is_servant_quarters: row.isServantQuarters || "",
          servant_quartersno: row.servantQuartersNo || "",
          address: row.address || "",
          effectiveFrom: row.effectiveFrom || "",
          garageCharges: row.garageCharges
            ? parseFloat(row.garageCharges)
            : null,
          campus_id: parseInt(campusID),
        };
      });

      // Construct draft payload
      const payloadToEncrypt = {
        token: "HRFGVJISOVp1fncC",
        P_id: sessionId,
        typeofsubmit: "draft", // Indicates draft save
        process_id: 7, // Quarters master process
        priority: numericPriority,
        assign_to: employeeId,
        assigned_role: "",
        task_status_id: 22, // Draft status ID
        activity_seq_no: activitySeqNo,
        user_id: employeeId || "",
        task_id: taskId, // Existing task ID if any
        reference_no: null,
        grid_data: gridData, // Quarter data
        comments: remarks || "",
        p_current_activity_seq_no: activitySeqNo,
        p_is_task_return: false ? 1 : 0,
        p_is_task_approved: false ? 1 : 0,
        p_role: role,
        p_requested_user: null,
        p_return_to_role: null,
        p_return_to_user: null,
        p_send_back_to_me: null,
        p_send_back_to_user: null,
        p_conditions: null,
        email_flag: 0,
        template_id: null,
        reject_flag: 0,
        reject_role: null,
        status: 1,
        badge: 1,
        starred: 0,
        user_role: role,
        remarks: approverRemarks || "",
        updated_by: employeeId,
        updated_on: new Date().toISOString(),
        initiated_by: employeeId,
        initiated_on: new Date().toISOString(),
      };

      // Encrypt payload
      const encryptedPayload = await encryptPayloadForGo(payloadToEncrypt);
      const requestBody = { Data: encryptedPayload };

      // Show loading indicator
      Swal.fire({
        title: "Saving Draft...",
        text: "Please wait while saving your data",
        allowOutsideClick: false,
        didOpen: () => {
          Swal.showLoading();
        },
      });

      // Make API request
      const response = await fetch(`${HostName}/Quarters_master_submit`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify(requestBody),
      });

      // Check response status
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(
          `HTTP Error: ${response.status} - ${response.statusText}`,
        );
      }

      // Parse response
      const responseData = await response.json();

      // Validate response
      if (!responseData.Data) {
        throw new Error("No data returned from server");
      }

      const encryptedData = responseData.Data;
      const decryptedData = await decryptData(encryptedData);

      // Handle response based on structure
      if (decryptedData) {
        // Check for success indicators
        const isSuccess =
          decryptedData.status === 200 ||
          decryptedData.Status === 200 ||
          decryptedData.success === true ||
          decryptedData.Success === true ||
          decryptedData.message?.toLowerCase().includes("success") ||
          decryptedData.Message?.toLowerCase().includes("success");

        if (isSuccess) {
          setDraftSaved(true);

          // Show success notification
          Swal.fire({
            icon: "success",
            title: "Draft Saved Successfully",
            timer: 3000,
            showConfirmButton: true,
            confirmButtonColor: color,
          });
        } else if (decryptedData.message || decryptedData.Message) {
          // API returned with note/warning
          Swal.fire({
            icon: "warning",
            title: "Save Completed with Note",
            text: decryptedData.message || decryptedData.Message,
            timer: 3000,
            showConfirmButton: true,
            confirmButtonColor: color,
          });
        } else {
          // Unknown success structure
          Swal.fire({
            icon: "info",
            title: "Save Completed",
            text: "Data has been processed by the server",
            timer: 2000,
            showConfirmButton: false,
          });
        }
      } else {
        throw new Error("Invalid response from server");
      }
    } catch (error) {
      console.log("error: ", error);
      // Handle errors
      let errorMessage =
        error.message || "Failed to save draft. Please try again.";

      // Try to extract more detailed error message
      if (error.response) {
        try {
          const errorData = await error.response.json();
          if (errorData.Data) {
            const decryptedError = await decryptData(errorData.Data);
            errorMessage =
              decryptedError.message || decryptedError.Message || errorMessage;
          }
        } catch (e) {
          // Ignore extraction errors
        }
      }

      // Show error notification with helpful information
      Swal.fire({
        icon: "error",
        title: "Save Failed",

        timer: 5000,
        showConfirmButton: true,
        confirmButtonColor: color,
      });
    }
  };

  /**
   * Opens employee e-file popup
   * @function handleEFile
   * @description Retrieves current employee ID and opens e-file popup
   */
  const handleEFile = () => {
    // TODO: Implement employee ID retrieval logic
    const currentEmployeeId = /* getEmployeeIdFromContext() */ "";
    setSelectedEmployeeId(currentEmployeeId);
    setIsEfilePopupOpen(true);
  };

  /**
   * Closes employee e-file popup
   * @function handleCloseEfilePopup
   */
  const handleCloseEfilePopup = () => {
    setIsEfilePopupOpen(false);
    setSelectedEmployeeId("");
  };

  /**
   * Handles approval action selection
   * @function handleApprovalActionChange
   * @param {string} action - Approval action: "approve", "reject", or "return"
   */
  const handleApprovalActionChange = (action) => {
    // Toggle action selection
    setApprovalAction(approvalAction === action ? "" : action);

    // Clear return user if action is not reject
    if (action !== "reject") {
      setReturnToUser("");
    }
  };

  /**
   * Handles edit button click on table row
   * @function handleEditClick
   * @param {number} index - Index of the row to edit
   */
  const handleEditClick = (index) => {
    const rowToEdit = tableRows[index];

    // Populate form with row data
    setForm({
      quarters_category: rowToEdit.quarters_category || "",
      building_number: rowToEdit.building_number || "",
      quarters_number: rowToEdit.quarters_number || "",
      display_name: rowToEdit.display_name || "",
      street: rowToEdit.street || "",
      floor: rowToEdit.floor || "",
      plinth_area: rowToEdit.plinth_area || "",
      license_fees: rowToEdit.license_fees || "",
      service_charge: rowToEdit.service_charge || "",
      caution_deposit: rowToEdit.caution_deposit || "",
      swd_charge: rowToEdit.swd_charge || "",
      quarters_status: rowToEdit.quarters_status || "",
    });

    // Set editing state
    setIsEditing(true);
    setEditingIndex(index);
    setIsFormOpen(true);
  };

  /**
   * Handles deletion of table row
   * @function handleDeleteRow
   * @param {number} index - Index of the row to delete
   */
  const handleDeleteRow = (index) => {
    // Confirmation dialog before deletion
    Swal.fire({
      title: "Are you sure?",
      text: "You won't be able to revert this!",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: color,
      cancelButtonColor: "#d33",
      confirmButtonText: "Yes, delete it!",
    }).then((result) => {
      if (result.isConfirmed) {
        // Remove row from table
        setTableRows((prev) => prev.filter((_, i) => i !== index));

        // Success notification
        Swal.fire({
          icon: "success",
          title: "Deleted!",
          text: "Quarter has been deleted.",
          timer: 1500,
          showConfirmButton: false,
        });
      }
    });
  };

  /**
   * Defines table columns configuration based on quarter type
   * @type {Array}
   * @description Column configuration for data table, varies between "New" and "Existing" quarter types
   */
  const tableColumns = useMemo(() => {
    if (quartersType === "New") {
      // For New quarters type: All columns are editable
      return [
        {
          id: "campus",
          label: "Campus",
          type: "dropdown",
          dropdownSource: "campus",
          validation: { required: false },
          readOnly: false,
          // Add default value for new rows
          defaultValue: userCampusCode || "",
          width: 120,
        },
        {
          id: "quarters_category",
          label: "Quarters Category",
          type: "text",
          required: true,
          readOnly: false, // Editable for New quarters
          allowAlphaNumeric: true,
          width: 120,
        },

        {
          id: "building_number",
          label: "Building Name",
          type: "text",
          required: true,
          readOnly: false, // Editable for New quarters
          allowAlphaNumeric: true,
          width: 120,
        },
        {
          id: "quarters_number",
          label: "Quarters Number",
          type: "text",
          required: true,
          readOnly: false, // Editable for New quarters
          allowAlphaNumeric: true,
          width: 120,
        },
        {
          id: "isServantQuarters",
          label: "Is Servant Quarters",
          type: "dropdown",
          dropdownSource: "isServantQuarters",
          readOnly: false, // Read-only for Existing
          required: false,
          width: 120,
        },
        {
          id: "servantQuartersNo",
          label: "Servant Quarters No",
          type: "text",
          readOnly: false, // Read-only for Existing
          required: false,
          width: 120,
        },
        {
          id: "effectiveFrom",
          label: "Effective From",
          type: "date",
          readOnly: false,
          required: false,
          format: "DD-MM-YYYY",
          width: 120,
        },

        {
          id: "display_name",
          label: "Display Name",
          type: "text",
          required: false,
          readOnly: false, // Editable for New quarters
          width: 120,
        },

        {
          id: "floor",
          label: "Floor",
          type: "text",
          dropdownSource: "floor", // Get values from floor API
          readOnly: false, // Editable
          width: 120,
        },
        {
          id: "address",
          label: "Address",
          type: "text",
          readOnly: false, // Read-only for Existing
          required: false,
          width: 120,
        },
        {
          id: "street",
          label: "Street",
          type: "text",
          readOnly: false, // Editable
          required: false,
          width: 120,
        },
        {
          id: "plinth_area",
          label: "Plinth Area (sqft)",
          type: "number",
          validation: { required: false },
          readOnly: false, // Editable
          width: 120,
        },
        {
          id: "license_fees",
          label: "License Fees (₹)",
          type: "number",
          validation: { required: false },
          readOnly: false, // Editable
          width: 120,
        },
        {
          id: "service_charge",
          label: "Service Charge (₹)",
          type: "number",
          validation: { required: false },
          readOnly: false, // Editable
          width: 120,
        },
        {
          id: "caution_deposit",
          label: "Caution Deposit (₹)",
          type: "number",
          validation: { required: false },
          readOnly: false, // Editable
          width: 120,
        },
        {
          id: "swd_charge",
          label: "SWD Charge (₹)",
          type: "number",
          validation: { required: false },
          readOnly: false, // Editable
          width: 120,
        },
        {
          id: "garageCharges",
          label: "Garage Charges (₹)",
          type: "number",

          readOnly: false, // Read-only for Existing
          required: false,
          width: 120,
        },
        {
          id: "quarters_status",
          label: "Quarters Status",
          type: "text",
          dropdownSource: "quarters_status", // Get values from status API
          readOnly: false, // Editable
          width: 120,
        },
      ];
    } else {
      // For Existing quarters type: Key fields are read-only
      return [
        {
          id: "campus",
          label: "Campus",
          type: "dropdown",
          dropdownSource: "campus",
          validation: { required: false },
          readOnly: false,
          // Add default value for new rows
          defaultValue: userCampusCode || "",
          width: 120,
        },
        {
          id: "quarters_category",
          label: "Quarters Category",
          type: "text",
          readOnly: true, // Read-only for Existing
          required: false,
          width: 120,
        },

        {
          id: "building_number",
          label: "Building Name",
          type: "text",
          readOnly: true, // Read-only for Existing
          required: false,
          width: 120,
        },
        {
          id: "quarters_number",
          label: "Quarters Number",
          type: "text",
          readOnly: true, // Read-only for Existing
          required: false,
          width: 120,
        },

        {
          id: "display_name",
          label: "Display Name",
          type: "text",
          readOnly: true, // Read-only for Existing
          width: 120,
        },
        {
          id: "isServantQuarters",
          label: "Is Servant Quarters",
          type: "dropdown",
          dropdownSource: "isServantQuarters",
          readOnly: false, // Read-only for Existing
          required: false,
          width: 120,
        },
        {
          id: "servantQuartersNo",
          label: "Servant Quarters No",
          type: "text",
          readOnly: false, // Read-only for Existing
          required: false,
          width: 120,
        },

        {
          id: "effectiveFrom",
          label: "Effective From",
          type: "date",
          readOnly: false, // Read-only for Existing
          required: false,
          format: "DD-MM-YYYY",
          width: 120,
        },

        {
          id: "floor",
          label: "Floor",
          type: "text",
          dropdownSource: "floor",
          readOnly: false, // Editable for modifications
          width: 120,
        },
        {
          id: "address",
          label: "Address",
          type: "text",
          readOnly: false, // Read-only for Existing
          required: false,
          width: 120,
        },
        {
          id: "street",
          label: "Street",
          type: "text",
          readOnly: false, // Editable for modifications
          width: 120,
        },
        {
          id: "plinth_area",
          label: "Plinth Area (sqft)",
          type: "number",
          validation: { required: false },
          readOnly: false, // Editable for modifications
          width: 120,
        },
        {
          id: "license_fees",
          label: "License Fees (₹)",
          type: "number",
          validation: { required: false },
          readOnly: false, // Editable for modifications
          width: 120,
        },
        {
          id: "service_charge",
          label: "Service Charge (₹)",
          type: "number",
          validation: { required: false },
          readOnly: false, // Editable for modifications
          width: 120,
        },
        {
          id: "caution_deposit",
          label: "Caution Deposit (₹)",
          type: "number",
          validation: { required: false },
          readOnly: false, // Editable for modifications
          width: 120,
        },
        {
          id: "swd_charge",
          label: "SWD Charge (₹)",
          type: "number",
          validation: { required: false },
          readOnly: false, // Editable for modifications
          width: 120,
        },
        {
          id: "garageCharges",
          label: "Garage Charges (₹)",
          type: "number",

          readOnly: false, // Read-only for Existing
          required: false,
          width: 120,
        },
        {
          id: "quarters_status",
          label: "Quarters Status",
          type: "text",
          dropdownSource: "quarters_status",
          readOnly: false, // Editable for modifications
          width: 120,
        },
      ];
    }
  }, [quartersType]);
  /**
   * @function handleSubmitData
   * @async
   * @description Submits final data to the server for processing
   *
   * @algorithm
   * 1. Get user information from cookies
   * 2. Convert priority to number
   * 3. Prepare grid data from table rows
   * 4. Construct and encrypt submission payload
   * 5. Make API call to submit data
   * 6. Handle response and redirect on success
   * 7. Show appropriate notifications
   *
   * @api-endpoint POST /Quarters_master_submit
   * @api-params {Object} payload
   * - typeofsubmit: "submit" (indicates final submission)
   * - process_id: 7 (quarters master process)
   * - task_status_id: 4 (submitted status)
   * - grid_data: Array of quarter data objects
   * - Various workflow and user metadata
   */
  const handleSubmitData = async () => {
    const employeeId = Cookies.get("EmpId");
    const role = Cookies.get("selectedRole");
    const sessionId = Cookies.get("session_id");
    const jwtToken = Cookies.get("HRToken");

    try {
      // Validation for approval action
      if (!approvalAction) {
        Swal.fire(
          "Select Action",
          "Please choose Approve or Reject.",
          "warning",
        );
        return;
      }

      // Validation for approver remarks
      if (!approverRemarks.trim()) {
        Swal.fire(
          "Remarks Required",
          "Please fill in Official Remarks.",
          "warning",
        );
        return;
      }

      const isApprove = approvalAction === "approve";
      const isReject = approvalAction === "reject";

      setLoading(true);

      // Convert priority to number
      const numericPriority = parseInt(priority);

      // Prepare grid data from table rows
      const gridData = tableRows.map((row, index) => {
        const buildingName = row.building_number || row.building_name || "";
        const categoryName = row.quarters_category;

        const floorName = row.floor;

        return {
          category_name: categoryName,
          building_name: buildingName, // Must be INT for API
          quarters_type: row.quarters_type || quartersType || "",
          quarters_number: row.quarters_number || "",
          quarters_status: row.quarters_status || "",
          street: row.street || "",
          floor_name: floorName, // Default floor ID
          plinth_area: row.plinth_area ? parseFloat(row.plinth_area) : null,
          licence_fee: row.license_fees ? parseFloat(row.license_fees) : null,
          service_charge: row.service_charge
            ? parseFloat(row.service_charge)
            : null,
          caution_deposit: row.caution_deposit
            ? parseFloat(row.caution_deposit)
            : null,
          swd_charge: row.swd_charge ? parseFloat(row.swd_charge) : null,
          display_name: row.display_name || row.quarters_number || "",
          is_servant_quarters: row.isServantQuarters || "",
          servant_quartersno: row.servantQuartersNo || "",
          address: row.address || "",
          effectiveFrom: row.effectiveFrom || "",
          garageCharges: row.garageCharges
            ? parseFloat(row.garageCharges)
            : null,
          campus_id: parseInt(campusID),
        };
      });

      // Construct submission payload
      const payloadToEncrypt = {
        token: "HRFGVJISOVp1fncC",
        P_id: sessionId,
        typeofsubmit: "submit", // Indicates final submission
        process_id: 7, // Quarters master process
        priority: numericPriority,
        assign_to: employeeId,
        assigned_role: "",
        task_status_id: isApprove ? 4 : 10, // Submitted status ID
        activity_seq_no: activitySeqNo,
        user_id: employeeId || "",
        task_id: taskId, // Existing task ID if any
        reference_no: null,
        grid_data: gridData, // Quarter data
        comments: approverRemarks || "",
        current_activity_seq_no: activitySeqNo,
        p_is_task_return: isReject ? 1 : 0,
        p_is_task_approved: isApprove ? 1 : 0,
        p_role: role,
        p_requested_user: isReject ? employeeId : "",
        p_return_to_role: isReject
          ? returnUserOptions.find((opt) => opt.value === returnToUser)
              ?.label || ""
          : "",
        p_return_to_user: isReject ? returnToUser : "",
        p_send_back_to_me: sendBackToMe,
        p_send_back_to_user: sendBackToMe ? employeeId : "",
        p_conditions: null,
        email_flag: 0,
        template_id: null,
        reject_flag: 0,
        reject_role: null,
        status: 1,
        badge: 1,
        starred: 0,
        user_role: role,
        remarks: approverRemarks || "",
        updated_by: employeeId,
        updated_on: new Date().toISOString(),
        initiated_by: employeeId,
        initiated_on: new Date().toISOString(),
      };

      // Encrypt payload
      const encryptedPayload = await encryptPayloadForGo(payloadToEncrypt);
      const requestBody = { Data: encryptedPayload };

      // Show loading indicator
      Swal.fire({
        title: "Submitting Data...",
        text: "Please wait while submitting your data",
        allowOutsideClick: false,
        didOpen: () => {
          Swal.showLoading();
        },
      });

      // Make API request
      const response = await fetch(`${HostName}/Quarters_master_submit`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify(requestBody),
      });

      // Check response status
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(
          `HTTP Error: ${response.status} - ${response.statusText}`,
        );
      }

      // Parse response
      const responseData = await response.json();

      // Validate response
      if (!responseData.Data) {
        throw new Error("No data returned from server");
      }

      const encryptedData = responseData.Data;
      const decryptedData = await decryptData(encryptedData);

      // Close loading modal
      Swal.close();

      // Check for success indicators
      const isSuccess =
        decryptedData.status === 200 ||
        decryptedData.Status === 200 ||
        decryptedData.success === true ||
        decryptedData.Success === true ||
        decryptedData.message?.toLowerCase().includes("success") ||
        decryptedData.Message?.toLowerCase().includes("success");

      if (isSuccess) {
        // Show success notification and redirect
        const result = await Swal.fire({
          icon: "success",
          title: "Submitted Successfully!",
          timer: 2000,
          showConfirmButton: true,
          confirmButtonColor: color,
          allowOutsideClick: false,
        });

        navigate("/HR-INB-001", { replace: true });
      } else if (decryptedData.message || decryptedData.Message) {
        // API returned with note/warning
        Swal.fire({
          icon: "warning",
          title: "Submission Completed with Note",
          text: decryptedData.message || decryptedData.Message,
          timer: 3000,
          showConfirmButton: true,
          confirmButtonColor: color,
        });
      } else {
        // Unknown success structure
        Swal.fire({
          icon: "info",
          title: "Submission Completed",
          timer: 2000,
          showConfirmButton: false,
        });
      }
    } catch (error) {
      // Handle errors
      let errorMessage = error.message || "Failed to Submit. Please try again.";

      // Try to extract more detailed error message
      if (error.response) {
        try {
          const errorData = await error.response.json();
          if (errorData.Data) {
            const decryptedError = await decryptData(errorData.Data);
            errorMessage =
              decryptedError.message || decryptedError.Message || errorMessage;
          }
        } catch (e) {
          // Ignore extraction errors
        }
      }

      // Show error notification
      Swal.fire({
        icon: "error",
        title: "Submission Failed",
        text: errorMessage,
        timer: 5000,
        showConfirmButton: true,
        confirmButtonColor: color,
      });
    }
  };
  /**
   * Handles form submission for table data
   * @function handleSubmit
   * @param {Object} values - Form field values
   * @param {number|null} editIndex - Index of row being edited, null for new rows
   */
  const handleSubmit = (values, editIndex) => {
    if (quartersType === "New") {
      if (editIndex !== null) {
        // Update existing row
        const updated = [...tableRows];
        updated[editIndex] = values;
        setTableRows(updated);
      } else {
        // Add new row
        setTableRows([...tableRows, values]);
      }
    } else {
      // Handle existing quarter modifications (TODO: Implement)
    }
  };

  /**
   * Main render function
   * @returns {JSX.Element} Complete component UI
   */
  return (
    <>
      <Container
        maxWidth="xl"
        sx={{
          animation: `${gradientFlow} 15s ease infinite`, // Animated gradient background
          py: 4, // Padding on Y-axis
        }}
      >
        {/* Header Section with process information */}
        <HeaderSection
          processId="7" // Process identifier
          iconConfig={headerIconConfig} // Icon configuration
          showEfileButton={false} // Hide e-file button in header
        />

        {/* Employee E-File Popup Modal */}
        <EmployeeEfilePopup
          type="efile" // Popup type
          open={isEfilePopupOpen} // Popup visibility
          onClose={handleCloseEfilePopup} // Close handler
          employeeId={selectedEmployeeId} // Selected employee ID
          userRole={userRole} // Current user role
          sessionId={sessionId} // Session ID
        />

        {/* Process Roadmap Component */}
        <Roadmap
          payload={{
            token: "HRFGVJISOVp1fncC",

            ProcessId: processId,
            Current_Activity: activitySeqNo,

            signingAuthority: role,
            Conditions: null,
          }}
        />

        {/* Main Content Section */}
        <div
          style={{
            maxHeight: "100%",
            overflowY: "auto",
            border: "1px solid #E5E7EB",
            borderRadius: "12px",
            backgroundColor: "#FFFFFF",
            boxShadow: "0 2px 8px rgba(0, 0, 0, 0.08)",
            marginBottom: "20px", // Bottom margin for spacing
          }}
        >
          <form
            onSubmit={(e) => e.preventDefault()} // Prevent default form submission
            style={{ padding: "15px" }}
          >
            {/* Sticky Approver Section */}
            <div
              style={{
                position: "sticky",
                top: 0,
                zIndex: 10,
                backgroundColor: "#FFFFFF",
                borderRadius: "8px",
                padding: "5px",
                marginBottom: "5px",
              }}
            >
              <ApproverSection
                approvalAction={approvalAction}
                handleApprovalActionChange={handleApprovalActionChange}
                returnToUser={returnToUser}
                setReturnToUser={setReturnToUser}
                returnUserOptions={returnUserOptions} // TODO: Implement return user options
                approverRemarks={approverRemarks} // TODO: Implement approver remarks state
                setApproverRemarks={(value) => {
                  setApproverRemarks(value);
                  if (!value || value.trim() === "") {
                    setFieldErrors((prev) => ({
                      ...prev,
                      remarks: "Official Remarks are required",
                    }));
                  } else {
                    if (fieldErrors.remarks) {
                      setFieldErrors((prev) => ({ ...prev, remarks: "" }));
                    }
                  }
                }}
                handleSave={handleSave} // TODO: Implement save handler
                handleSubmit={handleSubmitData} // TODO: Implement submit handler
                handlePreview={"handlePreview"} // TODO: Implement preview handler
                sendBackToMe={sendBackToMe}
                setSendBackToMe={setSendBackToMe}
                priority={priority}
                setPriority={setPriority}
                onCancel={"handleCancel"} // TODO: Implement cancel handler
                remarksError={fieldErrors.remarks} // Validation error for remarks
              />
            </div>

            {/* Comments and History Section */}
            <CommentsHistory
              taskId={record?.task_id || initialTaskId} //
              processId={record?.process_id || "7"}
              sessionId={sessionId}
              headerColor={commentsHeaderColor}
            />

            {/* Quarter Details Table Section */}
            <DependentSectionCard
              color={color} // Theme color
              sx={{
                "&:hover": {
                  transform: "translateY(0px)", // Disable hover effect
                },
              }}
            >
              <Collapse in={openQd}>
                {" "}
                {/* Collapsible section */}
                <CommonDataTable
                  columns={tableColumns} // Column configuration
                  data={tableRows} // Table data
                  formFields={[]} // Empty form fields (using inline editing)
                  onAddClick={() => setIsFormOpen(true)} // Add new row handler
                  onSubmit={handleSubmit} // Form submission handler
                  onDelete={handleDeleteRow} // Delete row handler
                  color={color} // Theme color
                  onEditClick={handleEditClick} // Edit row handler
                  enableActions={false} // Enable action buttons
                  searchable // Enable table search
                  showAddButton={false} // Show add button only for new quarters
                  showExportButton={false} // Hide export button
                  showUploadButton={false} // Hide upload button
                  onUpload={"handleExcelUpload"} // TODO: Implement Excel upload
                  uploadButtonLabel="Upload Excel Template"
                  exportButtonLabel="Download Excel Template"
                  excelFileName="QMS_Estate_Master"
                  fetchDropdownValues={"fetchAllDropdownValues"} // TODO: Implement dropdown value fetcher
                />
              </Collapse>
            </DependentSectionCard>
          </form>
        </div>
      </Container>
    </>
  );
};

export default QmsMasterApproval;
