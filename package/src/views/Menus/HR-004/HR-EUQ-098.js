/**
 * @fileoverview Quarters Master Additional Details Management Component
 * @module QmsMasterAdditionalDetails
 *
 * @description
 * This component provides the additional details interface for the Quarters Master EU management system.
 * It allows users to view, edit, and process quarters information from the task inbox, including
 * property details, employee information, financial data, and status updates.
 *
 * Key Features:
 * - Fetches task-specific quarters data from API
 * - Displays comprehensive property, employee, and fee information in readonly mode
 * - Allows editing of status and effective date fields
 * - Supports save as draft and submit operations with task progression
 * - Includes comments and approval history tracking
 * - Integrates with inbox workflow for task management
 * - Provides delete functionality for task removal
 *
 * Component Flow:
 * 1. Initializes with task ID from location state
 * 2. Fetches quarters data, status dropdown, and return users
 * 3. Checks send-back-to-me status for workflow permissions
 * 4. Renders readonly property, employee, and fee information
 * 5. Provides editable status and effective date fields
 * 6. Supports save, submit, delete, and back navigation actions
 * 7. Displays comment and approval history
 *
 * Security:
 * - Uses JWT token and session ID from browser cookies
 * - All API payloads are encrypted/decrypted before transmission
 * - Task-specific access control through session validation
 *
 * @author
 * Dinesh Ram G
 *
 * @version 1.0.0
 * @since 15-12-2025
 */

import React, { useEffect, useState, useCallback, useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Box,
  Typography,
  Container,
  Divider,
  TextField,
  IconButton,
  Collapse,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
} from "@mui/material";
import { ExpandMore as ExpandMoreIcon } from "@mui/icons-material";
import { gradientFlow } from "src/components/ui/InfoCards";
import DependentSectionCard from "../../../components/ui/TopColorCard";
import HeaderSection from "../../../components/Process/HeaderSection";
import RemarksAndActions from "src/components/Process/RemarksSections_Additional";
import CommentsHistory from "../../../components/Process/CommentsSection";
import {
  decryptData,
  encryptPayloadForGo,
  validateJsonData,
} from "src/components/Encryption/EncryptionKey";
import Cookies from "js-cookie";
import Swal from "sweetalert2";
import DatePickerField from "../../../components/ui/Date";
import {
  QUARTERS_STATUS_DROPDOWN_API,
  QUARTERS_MASTER_EU_SUBMIT_API,
  QUARTERS_MASTER_EU_DATA_FETCH_API,
  SENDBACK_ENDPOINT,
  QMS_DELETE,
} from "./HR-EUQ-003";

/**
 * QmsMasterAdditionalDetails Component
 *
 * @returns {JSX.Element} Quarters Master additional details management interface
 */
const QmsMasterAdditionalDetails = () => {
  /* ------------------------------------------------------------------
   * Authentication & Session Constants
   * ------------------------------------------------------------------ */

  /** @type {string} Session ID retrieved from browser cookies */
  const sessionId = Cookies.get("session_id");

  /** @type {string} JWT authentication token for API requests */
  const jwtToken = Cookies.get("HRToken");

  /** @type {string} Current employee ID from cookies */
  const employeeId = Cookies.get("EmpId");

  /** @type {string} Selected user role from cookies */
  const role = Cookies.get("selectedRole");

  /** @type {Function} Navigation function from react-router-dom */
  const navigate = useNavigate();

  /* ------------------------------------------------------------------
   * Location and Initial Data
   * ------------------------------------------------------------------ */

  /** @type {Object} Location object containing current route information */
  const location = useLocation();

  /** @type {Object} State passed from previous navigation */
  const { taskId: initialTaskId } = location.state || {};

  /* ------------------------------------------------------------------
   * Component State Management
   * ------------------------------------------------------------------ */

  /** @type {[boolean, Function]} Collapse state for Quarters Details section */
  const [openQd, setOpenQd] = useState(true);

  /** @type {[boolean, Function]} Flag indicating if signing authority is enabled */
  const [isSigningAuthorityEnabled, setIsSigningAuthorityEnabled] =
    useState(true);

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

  /** @type {[string, Function]} Remarks/notes for the form submission */
  const [remarks, setRemarks] = useState("");

  /** @type {[string, Function]} Name of the current process */
  const [processName, setProcessName] = useState("");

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
   * Form Data States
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

  /** @type {[Array<Object>, Function]} Dropdown options for status field */
  const [statusDropdown, setStatusDropdown] = useState();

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

  /* ------------------------------------------------------------------
   * Event Handlers
   * ------------------------------------------------------------------ */

  /**
   * Handles changes to status form fields
   *
   * @param {Object} e - The change event object
   * @param {Object} e.target - The target element
   * @param {string} e.target.name - The name of the field being changed
   * @param {string} e.target.value - The new value of the field
   * @returns {void}
   */
  const handleChangeStatus = (e) => {
    const { name, value } = e.target;
    setStatusInfo((prev) => ({ ...prev, [name]: value }));
  };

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

      if (
        !decryptedObj.data ||
        !decryptedObj.data.records ||
        decryptedObj.data.records.length === 0
      ) {
        throw new Error("No data found for the given task ID");
      }

      const record = decryptedObj.data.records[0];
      setApiData(record);

      // Extract task info from API response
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
        effective_date: formatDate(statusData.effectivefrom) || "",
      });

      setLoading(false);
    } catch (error) {
      setError(error.message || "Failed to fetch data");
      setLoading(false);
    }
  };

  /**
   * Fetches status dropdown options from the API
   *
   * @async
   * @returns {Promise<void>}
   */
  const fetchStatus = async () => {
    const rawPayload = {
      token: "HRFGVJISOVp1fncC",
      P_id: sessionId,
      section_id: 13,
      status: 1,
    };
    const encryptedPayload = await encryptPayloadForGo(rawPayload);

    const response = await fetch(QUARTERS_STATUS_DROPDOWN_API, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${jwtToken}`,
      },
      body: JSON.stringify({ Data: encryptedPayload }),
    });

    const encryptedResponse = await response.json();
    const decryptedObj = await decryptData(encryptedResponse.Data);
    setStatusDropdown(decryptedObj.data.records);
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
        parsedData?.data?.records ||
        parsedData?.Data?.Records ||
        parsedData?.records ||
        [];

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
    const activityId = taskInfo.activitySeqNo;

    if (!taskId || !processId || !activityId || !sessionId) {
      setIsSigningAuthorityEnabled(true);
      return;
    }

    try {
      const jwtToken = Cookies.get("HRToken");
      if (!jwtToken) {
        setIsSigningAuthorityEnabled(true);
        return;
      }

      const body = {
        token: "HRFGVJISOVp1fncC",
        session_id: sessionId,
        P_id: taskId,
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

      if (!response.ok) {
        setIsSigningAuthorityEnabled(true);
        return;
      }

      const responseText = await response.text();

      if (!responseText.trim()) {
        setIsSigningAuthorityEnabled(true);
        return;
      }

      let encryptedResponse;
      try {
        encryptedResponse = JSON.parse(responseText);
      } catch (e) {
        setIsSigningAuthorityEnabled(true);
        return;
      }

      const encryptedData = encryptedResponse?.Data ?? encryptedResponse?.data;
      if (!encryptedData) {
        setIsSigningAuthorityEnabled(true);
        return;
      }

      let decryptedString;
      try {
        decryptedString = await decryptData(encryptedData);
      } catch (decryptError) {
        setIsSigningAuthorityEnabled(true);
        return;
      }

      if (typeof decryptedString !== "string" || !decryptedString.trim()) {
        setIsSigningAuthorityEnabled(true);
        return;
      }

      let parsedData;
      try {
        parsedData = validateJsonData(decryptedString)
          ? JSON.parse(decryptedString)
          : decryptedString;
      } catch (parseError) {
        setIsSigningAuthorityEnabled(true);
        return;
      }

      const records =
        parsedData?.Records ??
        parsedData?.Data?.Records ??
        parsedData?.records ??
        {};
      const sendBackToMeValue = records.sendbacktome;

      const enableStatus = !(
        sendBackToMeValue === true ||
        sendBackToMeValue === "true" ||
        sendBackToMeValue === 1
      );

      setIsSigningAuthorityEnabled(enableStatus);
    } catch (err) {
      setIsSigningAuthorityEnabled(true);
    }
  }, [
    taskInfo.taskId,
    taskInfo.processId,
    taskInfo.activitySeqNo,
    encryptPayloadForGo,
    decryptData,
    validateJsonData,
  ]);

  /* ------------------------------------------------------------------
   * Effect Hooks
   * ------------------------------------------------------------------ */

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

  /**
   * Effect hook to fetch status dropdown on component mount
   */
  useEffect(() => {
    fetchStatus();
  }, []);

  /* ------------------------------------------------------------------
   * Additional State Management
   * ------------------------------------------------------------------ */

  /** @type {[string, Function]} Approver remarks for the form submission */
  const [approverRemarks, setApproverRemarks] = useState("");

  /** @type {[string, Function]} Priority level for the task */
  const [priority, setPriority] = useState(taskInfo.priority);

  /** @type {Object} Configuration for header section icons */
  const headerIconConfig = useMemo(
    () => ({
      guidelines: true, // Show guidelines icon
      video: true, // Show video icon
      heldoc: true, // Show heldoc icon
      flowchart: true, // Show flowchart icon
    }),
    [],
  );

  /* ------------------------------------------------------------------
   * Action Handlers
   * ------------------------------------------------------------------ */

  /**
   * Handles deletion of the current task
   *
   * @async
   * @returns {Promise<void>}
   */
  const handleDelete = async () => {
    const confirmResult = await Swal.fire({
      title: "Are you sure?",
      text: "Do you want to delete the task? This action cannot be undone.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#ED553B",
      cancelButtonColor: "#6c757d",
      confirmButtonText: "Yes, Delete",
      cancelButtonText: "No, Cancel",
    });

    if (!confirmResult.isConfirmed) return;

    try {
      setLoading(true);
      setError("");
      if (!jwtToken) throw new Error("Authentication token missing.");
      if (!taskInfo.taskId)
        throw new Error("Task ID is missing. Cannot delete the NOC request.");

      const rawPayload = {
        token: "HRFGVJISOVp1fncC",
        P_id: sessionId,
        process_id: taskInfo.processId,
        task_id: taskInfo.taskId,
      };

      const encryptedPayload = await encryptPayloadForGo(rawPayload);

      const response = await fetch(QMS_DELETE, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ Data: encryptedPayload }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        let errorMsg = `Failed to delete NOC request. Server status: ${response.status}`;
        try {
          const errorJson = JSON.parse(errorText);
          errorMsg = errorJson.message || errorJson.error || errorText;
        } catch {}
        throw new Error(errorMsg);
      }

      const responseData = await response.json();

      await Swal.fire({
        title: "Deleted!",
        text: "The NOC request has been successfully deleted. Redirecting to Inbox...",
        icon: "success",
        timer: 1000,
        showConfirmButton: false,
      });

      // Navigate to inbox
      window.location.href = "/HR-INB-001";
    } catch (err) {
      setError(err.message || "Failed to delete NOC request");
      Swal.fire({
        title: "Error",
        text: err.message || "Failed to delete NOC. Please try again.",
        icon: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  /**
   * Handles back navigation
   *
   * @returns {void}
   */
  const handleBack = () => {
    window.history.back();
  };

  /**
   * Formats a date string for display
   *
   * @param {string} dateString - The date string to format
   * @returns {string} Formatted date string in YYYY-MM-DD format
   */
  const formatDate = (dateString) => {
    if (!dateString) return "";
    const parts = dateString.split("-");
    if (parts.length === 3) {
      const [day, month, year] = parts;
      return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
    }
    return dateString;
  };

  /**
   * Handles save as draft operation
   *
   * @async
   * @returns {Promise<void>}
   */
  const handleSave = async () => {
    const taskStatusId = 22; // Draft status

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
      p_remarks: approverRemarks || remarks || "",
      p_user_id: employeeId.toString(),
      p_user_role: role,
      p_current_activity: taskInfo.currentActivity || 1,
      p_activity_seq_no: taskInfo.activitySeqNo || 0,
      p_is_task_approved: 0,
      p_is_task_return: 0,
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
          title: "Save Failed!",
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
        title: "Saved as Draft!",
        text:
          setMessage || "The Quarters Master request has been saved as draft.",
        icon: "success",
        timer: 3000,
        showConfirmButton: false,
      });
    } catch (error) {
      Swal.fire({
        title: "Network Error",
        text: "Network error occurred",
        icon: "error",
        showConfirmButton: true,
      });
    }
  };

  /**
   * Handles form submission
   *
   * @async
   * @returns {Promise<void>}
   */
  const handleSubmit = async () => {
    if (statusInfo.status === "" || statusInfo.effective_date === "") {
      Swal.fire({
        title: "Required Fields Missing",
        text: "Status and Effective Date are required",
        icon: "warning",
      });
      return;
    }

    const taskStatusId = 4; // Submitted status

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
      p_assign_to: employeeId,
      p_assigned_role: null,
      p_task_status_id: taskStatusId,
      p_initiatedby: employeeId,
      p_badge: 0,
      p_priority: parseInt(priority) || 1,
      p_starred: 0,
      p_remarks: approverRemarks || remarks || "",
      p_user_id: employeeId.toString(),
      p_user_role: role,
      p_current_activity: taskInfo.currentActivity || 1,
      p_activity_seq_no: taskInfo.activitySeqNo || 0,
      p_is_task_approved: 1,
      p_is_task_return: 0,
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
          title: "Submission Failed!",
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
        title: "Submitted Successfully!",
        text: setMessage || "The Quarters Master request has been submitted.",
        icon: "success",
        timer: 3000,
        showConfirmButton: false,
      });
      setTimeout(() => {
        navigate("/HR-INB-001");
      }, 1500);
    } catch (error) {
      Swal.fire({
        title: "Network Error",
        text: "Network error occurred",
        icon: "error",
        showConfirmButton: true,
      });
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
        title={`${processName} Additional Details`}
        iconConfig={headerIconConfig}
        showEfileButton
      />

      {/* Remarks and Actions section */}
      <RemarksAndActions
        remarks={remarks}
        onRemarksChange={setRemarks}
        priority={priority}
        onPriorityChange={setPriority}
        onSave={handleSave}
        onSubmit={handleSubmit}
        onDelete={handleDelete}
        onCancel={handleBack}
        loading={loading}
        isSavedSuccessfully={false}
        initiator={true}
        draft={false}
        additionalDetails={true}
      />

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
          <Typography variant="h4">Quarters Details</Typography>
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
          <Typography variant="h6" sx={{ fontWeight: "bold", mb: 1, mt: 2 }}>
            Property Informations
          </Typography>
          <Divider sx={{ mb: 1 }} />

          {/* Property information fields grid */}
          <Box
            sx={{
              display: "flex",
              flexWrap: "wrap",
              gap: 2,
              py: 1,
            }}
          >
            {propertyInfoConfig.map((field, index) => (
              <TextField
                key={index}
                label={field.label}
                type={field.type}
                value={propertyInfo[field.key] || ""}
                sx={disabledTextFieldSx}
                disabled={field.disabled}
              />
            ))}
          </Box>

          {/* Current Residing Employee subsection */}
          <Typography variant="h6" sx={{ fontWeight: "bold", mb: 1, mt: 2 }}>
            Current Residing Employee
          </Typography>
          <Divider sx={{ mb: 1 }} />

          {/* Employee information fields grid */}
          <Box
            sx={{
              display: "flex",
              flexWrap: "wrap",
              gap: 2,
              py: 1,
            }}
          >
            {currentResidingEmployeeConfig.map((field, index) => (
              <TextField
                key={index}
                label={field.label}
                type={field.type}
                value={currentResidingEmployee[field.key] || ""}
                sx={disabledTextFieldSx}
                disabled={field.disabled}
              />
            ))}
          </Box>

          {/* Charges & Fees subsection */}
          <Typography variant="h6" sx={{ fontWeight: "bold", mb: 1, mt: 2 }}>
            Charges & Fees
          </Typography>
          <Divider sx={{ mb: 1 }} />

          {/* Charges and fees fields grid */}
          <Box
            sx={{
              display: "flex",
              flexWrap: "wrap",
              gap: 2,
              py: 1,
            }}
          >
            {chargesFeesConfig.map((field, index) => (
              <TextField
                key={index}
                label={field.label}
                type={field.type}
                value={feesInfo[field.key] || ""}
                sx={disabledTextFieldSx}
                disabled={field.disabled}
              />
            ))}
          </Box>

          {/* Status subsection with editable fields */}
          <Typography
            variant="h6"
            sx={{
              fontWeight: "bold",
              mb: 1,
              mt: 2,
            }}
          >
            Status
          </Typography>
          <Divider sx={{ mb: 1 }} />

          {/* Status and effective date fields */}
          <Box
            sx={{
              display: "flex",
              flexWrap: "wrap",
              gap: 2,
              py: 1,
            }}
          >
            {/* Status dropdown */}
            <FormControl sx={{ flex: "0 0 calc(25% - 16px)" }}>
              <InputLabel>Status *</InputLabel>
              <Select
                label="Status"
                name="status"
                value={statusInfo.status}
                onChange={handleChangeStatus}
              >
                {statusDropdown &&
                  statusDropdown.map((item) => {
                    return <MenuItem value={item.name}>{item.name}</MenuItem>;
                  })}
              </Select>
            </FormControl>

            {/* Effective date picker */}
            <DatePickerField
              label="Effective Date *"
              name="effective_date"
              value={statusInfo.effective_date}
              onChange={handleChangeStatus}
              sx={{ flex: "0 0 calc(25% - 16px)" }}
            />
          </Box>
        </Collapse>
      </DependentSectionCard>
    </Container>
  );
};

export default QmsMasterAdditionalDetails;
