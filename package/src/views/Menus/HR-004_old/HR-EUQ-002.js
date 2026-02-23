/**
 * @fileoverview Quarters Master Approval Interface
 * @module QmsMasterApproval
 * 
 * @description
 * This component provides an approval interface for Quarters Master tasks within the workflow system.
 * It allows approvers to review quarters details, property information, employee data, fees, and status,
 * then take appropriate approval actions (approve/reject) with official remarks.
 * 
 * Key Features:
 * - Displays comprehensive quarters details in readonly format
 * - Provides approval workflow with approve/reject actions
 * - Shows process roadmap for current task stage
 * - Includes send-back-to-me functionality
 * - Handles return user selection for rejection scenarios
 * - Integrates comments and approval history
 * - Supports draft saving and final submission
 * 
 * Component Flow:
 * 1. Initializes with task ID from location state
 * 2. Fetches quarters master data and task information
 * 3. Checks send-back-to-me status for workflow permissions
 * 4. Fetches return users for rejection workflow
 * 5. Renders approval interface with roadmap and action buttons
 * 6. Displays quarters details in collapsible sections
 * 7. Provides approval actions with remarks
 * 8. Shows comment and approval history
 * 
 * Security:
 * - Uses JWT token and session ID from browser cookies
 * - All API payloads are encrypted/decrypted before transmission
 * - Role-based access control for approval actions
 * - Session validation for task access
 * 
 * @author
 * Dinesh Ram G
 * 
 * @version 1.0.0
 * @since 20/12/2025
 */

import React, { useEffect, useState, useCallback, useMemo } from "react";
import { useLocation } from "react-router-dom";
import {
  Box,
  Typography,
  Container,
  Divider,
  TextField,
  IconButton,
  Collapse,
} from "@mui/material";
import { ExpandMore as ExpandMoreIcon } from "@mui/icons-material";
import { gradientFlow } from "src/components/ui/InfoCards";
import DependentSectionCard from "../../../components/ui/TopColorCard";
import HeaderSection from "../../../components/Process/HeaderSection";
import ApproverSection from "../../../components/Process/ApproverSectionNoPreview";
import Roadmap from "../../../components/Process/RoadMap";
import CommentsHistory from "../../../components/Process/CommentsSection";
import {
  decryptData,
  encryptPayloadForGo,
} from "src/components/Encryption/EncryptionKey";
import Cookies from "js-cookie";
import Swal from "sweetalert2";
import { useNavigate } from "react-router-dom";
import {
  QUARTERS_MASTER_EU_SUBMIT_API,
  QUARTERS_MASTER_EU_DATA_FETCH_API,
  GET_ROLE_API,
  SENDBACK_ENDPOINT
} from "./HR-EUQ-003"

/**
 * QmsMasterApproval Component
 * 
 * @returns {JSX.Element} Quarters Master approval interface
 */
const QmsMasterApproval = () => {
  /* ------------------------------------------------------------------
   * Authentication & Session Constants
   * ------------------------------------------------------------------ */

  /** @type {Function} Navigation function from react-router-dom */
  const navigate = useNavigate();

  /** @type {string} Session ID retrieved from browser cookies */
  const sessionId = Cookies.get("session_id");

  /** @type {string} JWT authentication token for API requests */
  const jwtToken = Cookies.get("HRToken");

  /** @type {string} Current employee ID from cookies */
  const employeeId = Cookies.get("EmpId");

  /** @type {string} Selected user role from cookies */
  const role = Cookies.get("selectedRole");

  /** @type {[boolean, Function]} Collapse state for Quarters Details section */
  const [openQd, setOpenQd] = useState(true);

  /** @type {Object} Location object containing current route information */
  const location = useLocation();

  /** @type {Object} State passed from previous navigation */
  const { taskId: initialTaskId } = location.state || {};

  /* ------------------------------------------------------------------
   * Component State Management
   * ------------------------------------------------------------------ */

  /** @type {[boolean, Function]} Flag indicating if signing authority is enabled */
  const [isSigningAuthorityEnabled, setIsSigningAuthorityEnabled] = useState(true);

  /** @type {[Object, Function]} Raw API response data */
  const [apiData, setApiData] = useState(null);

  /** @type {[boolean, Function]} Loading state for data fetching */
  const [loading, setLoading] = useState(true);

  /** @type {[string, Function]} Error message state */
  const [error, setError] = useState(null);

  /** @type {[Array<Object>, Function]} List of users available for return operations */
  const [returnUserOptions, setReturnUserOptions] = useState([]);

  /** @type {[boolean, Function]} Loading state for return users fetch */
  const [loadingReturnUsers, setLoadingReturnUsers] = useState(false);

  /** @type {[string, Function]} Name of the current process */
  const [processName, setProcessName] = useState("");

  /** @type {Object} Configuration for header section icons */
  const headerIconConfig = useMemo(() => ({
    guidelines: true,    // Show guidelines icon
    video: true,         // Show video icon
    heldoc: true,        // Show heldoc icon
    flowchart: true,     // Show flowchart icon
  }), []);

  /* ------------------------------------------------------------------
   * Task Information State
   * ------------------------------------------------------------------ */

  /** @type {[Object, Function]} Task information object */
  const [taskInfo, setTaskInfo] = useState({
    taskId: initialTaskId || "",
    processId: "",
    taskStatusId: null,
    priority: "17",
    activitySeqNo: 0,
  });

  /* ------------------------------------------------------------------
   * Data State Management
   * ------------------------------------------------------------------ */

  /** @type {[Object, Function]} Current residing employee information */
  const [currentResidingEmployee, setCurrentResidingEmployee] = useState({
    employee_id: "",
    employee_name: "",
    employee_department: "",
    employee_designation: "",
    contact_no: "",
    occupied_date: "",
    alloted_date: "",
    valid_till_date: "",
  });

  /** @type {[Object, Function]} Property information data */
  const [propertyInfo, setPropertyInfo] = useState({
    quarters_no: "",
    address: "",
    street: "",
    floor: "",
    quarters_category: "",
    building_type: "",
    plinth_area: "",
    quarters_status: "",
  });

  /** @type {[Object, Function]} Fees and charges information */
  const [feesInfo, setFeesInfo] = useState({
    licence_fee: "",
    caution_deposit: "",
    swd_charges: "",
    service_charges: "",
    garageFee: "",
  });

  /** @type {[Object, Function]} Status information for form submission */
  const [statusInfo, setStatusInfo] = useState({
    status: "",
    effective_date: "",
  });

  /** @type {[Object, Function]} Validation errors for form fields */
  const [fieldErrors, setFieldErrors] = useState({});

  /* ------------------------------------------------------------------
   * Field Configuration Arrays
   * ------------------------------------------------------------------ */

  /** @type {Array<Object>} Configuration for current residing employee fields */
  const currentResidingEmployeeConfig = [
    { key: "employee_id", label: "Employee ID", type: "text", disabled: true },
    { key: "employee_name", label: "Name", type: "text", disabled: true },
    {
      key: "employee_department",
      label: "Department",
      type: "text",
      disabled: true,
    },
    {
      key: "employee_designation",
      label: "Designation",
      type: "text",
      disabled: true,
    },
    { key: "contact_no", label: "Contact No", type: "text", disabled: true },
    {
      key: "occupied_date",
      label: "Occupied Date",
      type: "text",
      disabled: true,
    },
    {
      key: "alloted_date",
      label: "Alloted Date",
      type: "text",
      disabled: true,
    },
    {
      key: "valid_till_date",
      label: "Valid Till Date",
      type: "text",
      disabled: true,
    },
  ];

  /** @type {Array<Object>} Configuration for property information fields */
  const propertyInfoConfig = [
    { key: "quarters_no", label: "Quarters No", type: "text", disabled: true },
    { key: "address", label: "Address", type: "text", disabled: true },
    { key: "street", label: "Street", type: "text", disabled: true },
    { key: "floor", label: "Floor", type: "text", disabled: true },
    {
      key: "quarters_category",
      label: "Quarters Category",
      type: "text",
      disabled: true,
    },
    {
      key: "building_type",
      label: "Building Type",
      type: "text",
      disabled: true,
    },
    { key: "plinth_area", label: "Plinth Area", type: "text", disabled: true },
    {
      key: "quarters_status",
      label: "Quarters Status",
      type: "text",
      disabled: true,
    },
  ];

  /** @type {Array<Object>} Configuration for charges and fees fields */
  const chargesFeesConfig = [
    { key: "licence_fee", label: "Licence Fee", type: "text", disabled: true },
    {
      key: "caution_deposit",
      label: "Caution Deposit",
      type: "text",
      disabled: true,
    },
    { key: "swd_charges", label: "SWD Charges", type: "text", disabled: true },
    {
      key: "service_charges",
      label: "Service Charges",
      type: "text",
      disabled: true,
    },
    { key: "garageFee", label: "Garage Fee", type: "text", disabled: true },
  ];

  /** @type {Array<Object>} Configuration for status fields */
  const statusConfig = [
    { key: "status", label: "Status", type: "text", disabled: true },
    {
      key: "effective_date",
      label: "Effective Date",
      type: "text",
      disabled: true,
    },
  ];

  /* ------------------------------------------------------------------
   * UI Styling Constants
   * ------------------------------------------------------------------ */

  /** @type {Object} Outer background container style */
  const outerBackground = {
    background: " rgba(253, 255, 255, 1)",
    minHeight: "100vh",
    padding: "10px",
    borderRadius: "9px",
  };

  /** @type {Object} Inner background container style */
  const innerBackground = {
    background: "rgba(255, 255, 255, 1)",
    borderRadius: "5px",
    boxShadow: "0 8px 32px rgba(0, 0, 0, 0.1)",
    minHeight: "auto",
    overflow: "hidden",
    border: "1px solid rgba(255, 255, 255, 0.2)",
    backdropFilter: "blur(10px)",
  };

  /** @type {string} Primary color for UI theming */
  const color = "#4caf50";

  /** @type {Object} Style object for disabled text fields */
  const disabledTextFieldSx = {
    flex: "0 0 calc(25% - 16px)",
    "& .MuiInputBase-input.Mui-disabled": {
      WebkitTextFillColor: "rgb(42, 53, 71)",
      color: "#000000",
      opacity: 1,
    },
    "& .MuiInputLabel-root.Mui-disabled": {
      color: "#5A6A85",
      opacity: 1,
    },
    "& .MuiOutlinedInput-root.Mui-disabled .MuiOutlinedInput-notchedOutline": {
      borderColor: "rgba(0,0,0,0.23)",
    },
  };

  /* ------------------------------------------------------------------
   * API Functions
   * ------------------------------------------------------------------ */

  /**
   * Fetches quarters master data for the current task
   * 
   * @async
   * @returns {Promise<void>}
   */
  const fetchQuarterMasterData = async () => {
    const taskIdToUse = taskInfo.taskId || initialTaskId;

    if (!taskIdToUse) {
      setError("Task ID is required");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const rawPayload = {
        token: "HRFGVJISOVp1fncC",
        P_id: sessionId,
        task_id: taskIdToUse,
      };

      const encryptedPayload = await encryptPayloadForGo(rawPayload);

      const response = await fetch(QUARTERS_MASTER_EU_DATA_FETCH_API, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ Data: encryptedPayload }),
      });

      const encryptedResponse = await response.json();
      const decryptedObj = await decryptData(encryptedResponse.Data);

      // Validate API response
      if (
        !decryptedObj.data ||
        !decryptedObj.data.records ||
        decryptedObj.data.records.length === 0
      ) {
        throw new Error("No data found for the given task ID");
      }

      const record = decryptedObj.data.records[0];
      setApiData(record);

      // Extract task information from API response
      const apiTaskInfo = record.task_info || {};
      const activitySeqNo = parseInt(apiTaskInfo.activity_seq_no) || 0;
      const currentActivity = activitySeqNo;

      setTaskInfo((prev) => ({
        ...prev,
        taskId: apiTaskInfo.task_id || taskIdToUse,
        processId: apiTaskInfo.process_id || "",
        taskStatusId: apiTaskInfo.task_status_id || null,
        priority: apiTaskInfo.priority?.toString() || "17",
        activitySeqNo: activitySeqNo,
        currentActivity: currentActivity,
      }));

      // Populate current residing employee data
      const currentEmployeeData = record.current_residing_employee || {};
      setCurrentResidingEmployee({
        employee_id: currentEmployeeData.resident_id || "",
        employee_name: currentEmployeeData.resident_name || "",
        employee_department: currentEmployeeData.departmentname || "",
        employee_designation: currentEmployeeData.designationname || "",
        contact_no: currentEmployeeData.mobilenumber || "",
        occupied_date: currentEmployeeData.dateofoccupied || "",
        alloted_date: currentEmployeeData.dateofalloted || "",
        valid_till_date: currentEmployeeData.validtill || "",
      });

      // Populate property information
      const propertyData = record.property_info || {};
      setPropertyInfo({
        quarters_no: propertyData.quartersnumber || "",
        address: propertyData.address || "",
        street: propertyData.street || "",
        floor: propertyData.floor_name || "",
        quarters_category: propertyData.quarters_category_name || "",
        building_type: propertyData.building_name || "",
        plinth_area: propertyData.plintharea || "",
        quarters_status: propertyData.quartersstatus || "",
      });

      // Populate charges and fees
      const feesData = record.charges_and_fees || {};
      setFeesInfo({
        licence_fee: feesData.licencefee || "",
        caution_deposit: feesData.cautiondeposit || "",
        swd_charges: feesData.swdcharges || "",
        service_charges: feesData.servicecharges || "",
        garageFee: feesData.garagecharges || "",
      });

      // Populate status information
      const statusData = record.status || {};
      setStatusInfo({
        status: statusData.Client_quarters_status || "",
        effective_date: statusData.effectivefrom || "",
      });

      setLoading(false);
    } catch (error) {
      setError(error.message || "Failed to fetch data");
      setLoading(false);
    }
  };

  /**
   * Fetches the list of users available for return operations
   * 
   * @async
   * @returns {Promise<void>}
   */
  const fetchReturnUsers = async () => {
    if (!taskInfo.taskId || !taskInfo.processId || !taskInfo.currentActivity) {
      return;
    }

    try {
      setLoadingReturnUsers(true);

      const rawPayload = {
        token: "HRFGVJISOVp1fncC",
        P_id: sessionId,
        ProcessId: Number(taskInfo.processId),
        Current_Activity: Number(taskInfo.currentActivity),
        TaskId: taskInfo.taskId,
      };


      const encryptedPayload = await encryptPayloadForGo(rawPayload);

      const response = await fetch(GET_ROLE_API, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({
          Data: encryptedPayload,
        }),
      });

      if (!response.ok) {
        throw new Error(`API error: ${response.status}`);
      }

      const encryptedResponse = await response.json();
      const decryptedData = await decryptData(encryptedResponse.Data);

      const parsedData =
        typeof decryptedData === "string"
          ? JSON.parse(decryptedData)
          : decryptedData;

      const records =
        parsedData?.data?.records || parsedData?.Data?.Records || [];

      const options = [];
      const uniqueUsers = new Set();

      records.forEach((record) => {
        const userId =
          record.user_id || record.UserId || record.userId || record.id;
        const userName =
          record.user_name || record.UserName || record.userName || record.name;
        const roleName =
          record.role_name || record.RoleName || record.roleName || record.role;

        if (userId) {
          const key = `${userId}-${roleName}`.toLowerCase();
          if (!uniqueUsers.has(key)) {
            uniqueUsers.add(key);
            options.push({
              value: String(userId),
              label: `${userName || userId} - ${roleName || "User"}`,
            });
          }
        }
      });

      options.sort((a, b) => a.label.localeCompare(b.label));
      setReturnUserOptions(options);
    } catch (error) {
      setReturnUserOptions([]);
    } finally {
      setLoadingReturnUsers(false);
    }
  };

  /**
   * Checks if the send-back-to-me feature is enabled for the current task
   * 
   * @async
   * @returns {Promise<void>}
   */
  const fetchSendBackToMeStatus = useCallback(async () => {
    const taskId = taskInfo.taskId;
    const processId = taskInfo.processId;
    const activitySeqNo = taskInfo.activitySeqNo;

    if (!taskId || !processId || !activitySeqNo || !sessionId) {
      setIsSigningAuthorityEnabled(true);
      return;
    }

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

      if (!response.ok) {
        setIsSigningAuthorityEnabled(true);
        return;
      }

      const responseText = await response.text();

      if (!responseText.trim()) {
        setIsSigningAuthorityEnabled(true);
        return;
      }

      const jsonResponse = JSON.parse(responseText);
      const encryptedData = jsonResponse.Data;

      if (!encryptedData) {
        setIsSigningAuthorityEnabled(true);
        return;
      }

      const decryptedResult = await decryptData(encryptedData);

      let parsedData;
      if (typeof decryptedResult === 'object') {
        parsedData = decryptedResult;
      } else {
        // It's a string, try to parse
        try {
          parsedData = JSON.parse(decryptedResult);
        } catch (e) {
          try {
            parsedData = eval(`(${decryptedResult})`);
          } catch (evalError) {
            setIsSigningAuthorityEnabled(true);
            return;
          }
        }
      }

      let sendBackToMeValue = false;

      // Extract sendbacktome value from different possible response structures
      if (parsedData?.Data?.Records?.sendbacktome !== undefined) {
        sendBackToMeValue = parsedData.Data.Records.sendbacktome;
      } else if (parsedData?.Records?.sendbacktome !== undefined) {
        sendBackToMeValue = parsedData.Records.sendbacktome;
      } else if (parsedData?.sendbacktome !== undefined) {
        sendBackToMeValue = parsedData.sendbacktome;
      } else if (parsedData?.data?.records?.sendbacktome !== undefined) {
        sendBackToMeValue = parsedData.data.records.sendbacktome;
      }
      // Determine if signing authority should be disabled
      const shouldDisableSigningAuthority =
        sendBackToMeValue === true ||
        sendBackToMeValue === "true" ||
        sendBackToMeValue === 1 ||
        sendBackToMeValue === "1";


      setIsSigningAuthorityEnabled(!shouldDisableSigningAuthority);
    } catch (error) {
      setIsSigningAuthorityEnabled(true);
    }
  }, [taskInfo.taskId, taskInfo.processId, taskInfo.activitySeqNo, sessionId]);

  /* ------------------------------------------------------------------
   * Effect Hooks
   * ------------------------------------------------------------------ */

  /**
   * Effect hook to monitor changes to isSigningAuthorityEnabled state
   */
  useEffect(() => {
  }, [isSigningAuthorityEnabled]);

  /**
   * Effect hook to fetch send-back-to-me status when task info changes
   */
  useEffect(() => {

    if (taskInfo.taskId && taskInfo.processId && taskInfo.activitySeqNo) {
      fetchSendBackToMeStatus();
    }
  }, [
    taskInfo.taskId,
    taskInfo.processId,
    taskInfo.activitySeqNo,
    fetchSendBackToMeStatus,
  ]);

  /**
   * Effect hook to load all data on component mount
   */
  useEffect(() => {
    const loadAllData = async () => {
      setLoading(true);
      try {
        await fetchQuarterMasterData();
        await fetchSendBackToMeStatus();
      } catch (error) {
        setError(error.message || "Failed to load data");
      } finally {
        setLoading(false);
      }
    };

    loadAllData();
  }, []);

  /**
   * Effect hook to fetch return users when task info is available
   */
  useEffect(() => {
    if (taskInfo.taskId && taskInfo.processId && taskInfo.currentActivity) {
      fetchReturnUsers();
    }
  }, [taskInfo.taskId, taskInfo.processId, taskInfo.currentActivity]);

  /* ------------------------------------------------------------------
   * Approval Action State Management
   * ------------------------------------------------------------------ */

  /** @type {[string|null, Function]} Current approval action (approve/reject/null) */
  const [approvalAction, setApprovalAction] = useState(null);

  /** @type {[string, Function]} Selected user ID for return operations */
  const [returnToUser, setReturnToUser] = useState("");

  /** @type {[string, Function]} Official remarks from approver */
  const [approverRemarks, setApproverRemarks] = useState("");

  /** @type {[boolean, Function]} Flag indicating if send-back-to-me is enabled */
  const [sendBackToMe, setSendBackToMe] = useState(false);

  /** @type {[string, Function]} Priority level for the task */
  const [priority, setPriority] = useState(taskInfo.priority);

  /* ------------------------------------------------------------------
   * Event Handlers
   * ------------------------------------------------------------------ */

  /**
   * Handles changes to approval action selection
   * 
   * @param {string} action - The approval action ("approve" or "reject")
   * @returns {void}
   */
  const handleApprovalActionChange = (action) => {
    setApprovalAction(approvalAction === action ? "" : action);
    if (action !== "reject") {
      setReturnToUser("");
    }
  };

  /* ------------------------------------------------------------------
   * Action Handlers
   * ------------------------------------------------------------------ */

  /**
   * Handles save as draft operation
   * 
   * @async
   * @returns {Promise<Object>} API response object
   */
  const saveAsDraft = async () => {
    const taskStatusId = 22; // Draft status ID

    const rawPayload = {
      token: "HRFGVJISOVp1fncC",
      P_id: sessionId,
      typeofsubmit: "draft",
      p_task_id: taskInfo.taskId,
      p_process_id: taskInfo.processId,
      p_quartersnumber: propertyInfo.quarters_no || "",
      p_address: propertyInfo.address || "",
      p_floor: apiData?.property_info?.floor_id || "",
      p_street: propertyInfo.street || "",
      p_quarterscategoryid: apiData?.property_info?.quarters_category || "",
      p_buildingtypeid: apiData?.property_info?.building_id || "",
      p_plintharea: propertyInfo.plinth_area || "",
      p_quartersstatus: statusInfo.status,
      p_resident_id: currentResidingEmployee.employee_id || "",
      p_resident_name: currentResidingEmployee.employee_name || "",
      p_department: currentResidingEmployee.employee_department || "",
      p_designation: currentResidingEmployee.employee_designation || "",
      p_ocupieddate: currentResidingEmployee.occupied_date || "",
      p_contactno: currentResidingEmployee.contact_no || "",
      p_licencefee: feesInfo.licence_fee || "",
      p_swdcharges: feesInfo.swd_charges || "",
      p_servicecharges: feesInfo.service_charges || "",
      p_garagecharges: feesInfo.garageFee || "",
      p_cautiondeposit: feesInfo.caution_deposit || "",
      p_effectivefrom: statusInfo.effective_date || "",
      p_validtill: currentResidingEmployee.valid_till_date || "",
      p_assign_to: employeeId,
      p_assigned_role: null,
      p_task_status_id: taskStatusId,
      p_initiatedby: employeeId,
      p_badge: 0,
      p_priority: parseInt(priority) || 1,
      p_starred: 0,
      p_remarks: approverRemarks || "",
      p_user_id: employeeId.toString(),
      p_current_activity: taskInfo.currentActivity || 1,
      p_activity_seq_no: taskInfo.activitySeqNo || 0,
    };

    try {
      const encryptedPayload = await encryptPayloadForGo(rawPayload);

      const response = await fetch(QUARTERS_MASTER_EU_SUBMIT_API, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ Data: encryptedPayload }),
      });

      const responseData = await response.json();

      if (!response.ok) {
        Swal.fire({
          title: "Failed!",
          text: "API Error occurred",
          icon: "error",
          timer: 3000,
          showConfirmButton: false,
        });
        return responseData;
      }

      const decryptedData = await decryptData(responseData.Data);
      const setMessage = decryptedData.Message;

      Swal.fire({
        title: "Draft Saved!",
        text:
          setMessage ||
          "The Quarters Master request has been saved as draft successfully.",
        icon: "success",
        timer: 3000,
        showConfirmButton: false,
      }).then(() => {
        // Refresh data after successful save
        fetchQuarterMasterData();
      });
    } catch (error) {
      Swal.fire({
        title: "Network Error",
        text: "Network error occurred",
        icon: "error",
        showConfirmButton: false,
      });
      return { error: true, message: "Network error occurred" };
    }
  };

  /**
   * Handles form submission with approval action
   * 
   * @async
   * @returns {Promise<void>}
   */
  const handleSubmit = async () => {
    // Validation for approval action
    if (!approvalAction) {
      Swal.fire("Select Action", "Please choose Approve or Reject.", "warning");
      return;
    }

    // Validation for approver remarks
    if (!approverRemarks.trim()) {
      Swal.fire(
        "Remarks Required",
        "Please fill in Official Remarks.",
        "warning"
      );
      return;
    }

    const isApprove = approvalAction === "approve";
    const isReject = approvalAction === "reject";

    setLoading(true);

    // Extract return role from selected user option
    let returnToRole = "";
    if (returnUserOption && returnUserOption.label) {
      const parts = returnUserOption.label.split(" - ");
      if (parts.length > 1) {
        returnToRole = parts[1];
      } else {
        returnToRole = returnUserOption.label;
      }
    }


    // Set task status ID based on action (4 for approve, 10 for reject)
    const taskStatusId = isApprove ? 4 : 10;

    // Build payload for submission
    const rawPayload = {
      token: "HRFGVJISOVp1fncC",
      P_id: sessionId,
      typeofsubmit: "submit",
      p_task_id: taskInfo.taskId,
      p_process_id: taskInfo.processId,
      p_quartersnumber: propertyInfo.quarters_no || "",
      p_address: propertyInfo.address || "",
      p_floor: apiData?.property_info?.floor_id || "",
      p_street: propertyInfo.street || "",
      p_quarterscategoryid: apiData?.property_info?.quarters_category || "",
      p_buildingtypeid: apiData?.property_info?.building_id || "",
      p_plintharea: propertyInfo.plinth_area || "",
      p_quartersstatus: statusInfo.status,
      p_resident_id: currentResidingEmployee.employee_id || "",
      p_resident_name: currentResidingEmployee.employee_name || "",
      p_department: currentResidingEmployee.employee_department || "",
      p_designation: currentResidingEmployee.employee_designation || "",
      p_ocupieddate: currentResidingEmployee.occupied_date || "",
      p_contactno: currentResidingEmployee.contact_no || "",
      p_licencefee: feesInfo.licence_fee || "",
      p_swdcharges: feesInfo.swd_charges || "",
      p_servicecharges: feesInfo.service_charges || "",
      p_garagecharges: feesInfo.garageFee || "",
      p_cautiondeposit: feesInfo.caution_deposit || "",
      p_effectivefrom: statusInfo.effective_date || "",
      p_validtill: currentResidingEmployee.valid_till_date || "",
      p_initiatedby: apiData?.task_info?.initiatedby || employeeId,
      p_badge: apiData?.task_info?.badge || 0,
      p_priority: apiData?.task_info?.priority || parseInt(priority) || 1,
      p_starred: apiData?.task_info?.starred || 0,
      p_remarks: approverRemarks || "",
      p_user_id: employeeId,
      p_user_role: role,
      p_task_status_id: taskStatusId,
      p_current_activity: taskInfo.currentActivity || 1,
      p_is_task_approved: isApprove ? 1 : 0,
      p_is_task_return: isReject ? 1 : 0,
      p_role: role,
      p_requested_user: employeeId,
      p_return_to_role: isReject
        ? (returnUserOptions.find((opt) => opt.value === returnToUser)
          ?.label.replace(/^\S+\s-\s/, "") || "")
        : "",
      p_return_to_user: isReject ? returnToUser : "",
      p_send_back_to_me: sendBackToMe,
      p_send_back_to_user: sendBackToMe ? employeeId : "",
    };

    try {
      const encryptedPayload = await encryptPayloadForGo(rawPayload);

      const response = await fetch(QUARTERS_MASTER_EU_SUBMIT_API, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ Data: encryptedPayload }),
      });

      const responseData = await response.json();

      if (!response.ok) {
        Swal.fire({
          title: "Failed!",
          text: `API Error: ${response.status}`,
          icon: "error",
          timer: 3000,
          showConfirmButton: false,
        });
        setLoading(false);
        return responseData;
      }

      const decryptedData = await decryptData(responseData.Data);

      const setMessage =
        decryptedData.Message ||
        decryptedData.status_message ||
        "Action completed";

      // Show success message based on action
      Swal.fire({
        title: isApprove ? "Approved!" : "Rejected & Returned!",
        text: setMessage,
        icon: "success",
        timer: 3000,
        showConfirmButton: false,
      });

      // Reset form state
      setReturnToUser("");
      setSendBackToMe(false);
      setApprovalAction(null);
      setApproverRemarks("");

      // Navigate to inbox after successful action
      navigate("/HR-INB-001");
    } catch (error) {
      Swal.fire({
        title: "Network Error",
        text: error.message || "Network error occurred",
        icon: "error",
        showConfirmButton: false,
      });
    } finally {
      setLoading(false);
    }
  };

  /* ------------------------------------------------------------------
   * Effect Hook for Priority Synchronization
   * ------------------------------------------------------------------ */

  /**
   * Effect hook to sync priority state with task info
   */
  useEffect(() => {
    if (taskInfo.priority) {
      setPriority(taskInfo.priority);
    }
  }, [taskInfo.priority]);

  /* ------------------------------------------------------------------
   * Memoized Values
   * ------------------------------------------------------------------ */

  /**
   * Memoized return user options including default "Select" option
   * 
   * @type {Array<Object>}
   */
  const returnUserOption = useMemo(() => {
    const initialOption = { value: "", label: "Select Next/Return User" };
    return [initialOption, ...returnUserOptions];
  }, [returnUserOptions]);

  /* ------------------------------------------------------------------
   * Loading and Error State Rendering
   * ------------------------------------------------------------------ */

  // Loading state
  if (loading) {
    return (
      <Box sx={outerBackground}>
        <Box sx={innerBackground}>
          <Container maxWidth="xl" sx={{ py: 4, textAlign: "center" }}>
            <Typography variant="h6">Loading data...</Typography>
          </Container>
        </Box>
      </Box>
    );
  }

  // Error state
  if (error) {
    return (
      <Box sx={outerBackground}>
        <Box sx={innerBackground}>
          <Container maxWidth="xl" sx={{ py: 4, textAlign: "center" }}>
            <Typography variant="h6" color="error">
              Error: {error}
            </Typography>
          </Container>
        </Box>
      </Box>
    );
  }

  /* ------------------------------------------------------------------
   * Main Component Render
   * ------------------------------------------------------------------ */

  return (
    // Main container with gradient background animation
    <Container
      maxWidth="xl"
      sx={{
        animation: `${gradientFlow} 15s ease infinite`,
        py: 4,
      }}
    >
      {/* Header section with process-specific icons and title */}
      <HeaderSection
        processId="4"
        onProcessNameLoaded={(name) => setProcessName(name)}
        title={`${processName} Approval`}
        iconConfig={headerIconConfig}
        showEfileButton
      />

      {/* Process roadmap showing current workflow stage */}
      <Roadmap
        processId={taskInfo.processId}
        currentActivity={taskInfo.currentActivity || 1}
        signingAuthority={role || "initiator"}
        sessionId={sessionId}
      />

      {/* Approver section with action buttons and remarks */}
      <Box sx={{ mt: 2, py: 2 }}>
        <ApproverSection
          approvalAction={approvalAction}
          handleApprovalActionChange={handleApprovalActionChange}
          returnToUser={returnToUser}
          setReturnToUser={setReturnToUser}
          returnUserOptions={returnUserOption}
          loadingReturnUsers={loadingReturnUsers}
          approverRemarks={approverRemarks}
          setApproverRemarks={(value) => {
            setApproverRemarks(value);
            // Validation for official remarks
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
          handleSave={saveAsDraft}
          handleSubmit={handleSubmit}
          handlePreview={false}
          sendBackToMe={sendBackToMe}
          setSendBackToMe={setSendBackToMe}
          priority={priority}
          setPriority={setPriority}
        />
      </Box>

      {/* Comments History Section */}
      <Box sx={{ mt: 3 }}>
        <CommentsHistory
          taskId={taskInfo.taskId}
          processId={taskInfo.processId}
          sessionId={sessionId}
          title="Comment & Approval History"
          searchable={true}
          emptyMessage="No comments found for this request."
        />
      </Box>

      {/* Quarters Details Section Card */}
      <DependentSectionCard color={color}>
        {/* Section header with toggle button */}
        <Box
          onClick={() => setOpenQd(!openQd)}
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            cursor: "pointer",
          }}
        >
          <Typography variant="h4">
            Quarters Details
          </Typography>
          <IconButton
            onClick={() => setOpenQd(!openQd)}
            sx={{
              transform: openQd ? "rotate(180deg)" : "rotate(0deg)",
              transition: "0.3s",
            }}
          >
            <ExpandMoreIcon sx={{ fontSize: 30, color: color }} />
          </IconButton>
        </Box>

        {/* Collapsible content area */}
        <Collapse in={openQd} timeout="auto" unmountOnExit>
          {/* Property Information subsection */}
          <Typography
            variant="h6"
            sx={{ fontWeight: "bold", mb: 1, mt: 2 }}
          >
            Property Informations
          </Typography>
          <Divider sx={{ mb: 1 }} />

          {/* Property information fields grid */}
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2, py: 1 }}>
            {propertyInfoConfig.map((field, index) => (
              <TextField
                key={index}
                label={field.label}
                value={propertyInfo[field.key] || ""}
                sx={disabledTextFieldSx}
                disabled={field.disabled}
              />
            ))}
          </Box>

          {/* Charges & Fees subsection */}
          <Typography
            variant="h6"
            sx={{ fontWeight: "bold", mb: 1, mt: 2 }}
          >
            Charges & Fees
          </Typography>
          <Divider sx={{ mb: 1 }} />

          {/* Charges and fees fields grid */}
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2, py: 1 }}>
            {chargesFeesConfig.map((field, index) => (
              <TextField
                key={index}
                label={field.label}
                value={feesInfo[field.key] || ""}
                sx={disabledTextFieldSx}
                disabled={field.disabled}
              />
            ))}
          </Box>

          {/* Current Residing Employee subsection */}
          <Typography
            variant="h6"
            sx={{ fontWeight: "bold", mb: 1, mt: 2 }}
          >
            Current Residing Employee
          </Typography>
          <Divider sx={{ mb: 1 }} />

          {/* Employee information fields grid */}
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2, py: 1 }}>
            {currentResidingEmployeeConfig.map((field, index) => (
              <TextField
                key={index}
                label={field.label}
                value={currentResidingEmployee[field.key] || ""}
                sx={disabledTextFieldSx}
                disabled={field.disabled}
              />
            ))}
          </Box>

          {/* Status subsection */}
          <Typography
            variant="h6"
            sx={{ fontWeight: "bold", mb: 1, mt: 2 }}
          >
            Status
          </Typography>
          <Divider sx={{ mb: 1 }} />

          {/* Status fields grid */}
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2, py: 1 }}>
            {statusConfig.map((field, index) => (
              <TextField
                key={index}
                label={field.label}
                value={statusInfo[field.key] || ""}
                sx={disabledTextFieldSx}
                disabled={field.disabled}
              />
            ))}
          </Box>
        </Collapse>
      </DependentSectionCard>
    </Container>
  );
};

export default QmsMasterApproval;