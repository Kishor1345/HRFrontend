/**
 * @fileoverview Quarters Master EU Management Component
 * @module QmsMasterEu
 *
 * @description
 * This component provides a comprehensive interface for managing Quarters Master data.
 * It allows users to view, edit, and submit quarters information including property details,
 * current residing employee information, charges & fees, and status updates.
 *
 * Key Features:
 * - Fetches quarters list and details via encrypted APIs
 * - Displays property information, employee details, and financial data
 * - Supports draft saving and form submission with validation
 * - Integrates with inbox system for task management
 * - Includes collapsible sections for better UX
 * - Uses Material-UI components for consistent styling
 *
 * Security:
 * - Uses JWT token and session ID from browser cookies
 * - All API payloads are encrypted/decrypted before transmission
 * - Sensitive data is handled through secure encryption methods
 *
 * Component Flow:
 * 1. Fetch quarters dropdown on mount
 * 2. Load existing task data if accessed from inbox
 * 3. Display readonly property, employee, and fee information
 * 4. Allow editing of status and effective date
 * 5. Submit form with remarks and priority
 *
 * @author
 * Dinesh Ram G
 *
 * @version 1.0.0
 * @since 13-12-2025
 */

import React, { useEffect, useState, useMemo } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  Box,
  Typography,
  Container,
  Divider,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  IconButton,
  Collapse,
  Alert,
} from "@mui/material";
import { ExpandMore as ExpandMoreIcon } from "@mui/icons-material";
import { gradientFlow } from "src/components/ui/InfoCards";
import DependentSectionCard from "../../../components/ui/TopColorCard";
import HeaderSection from "../../../components/Process/HeaderSection";
import SearchableSelect from "../../../components/ui/SearchableSelect";
import RemarksAndActions from "../../../components/Process/RemarksSectionNoPreview";
import RemarksAndActionsWithDelete from "../../../components/Process/RemarksSectionNoPreview";
import DatePickerField from "../../../components/ui/Date";
import Swal from "sweetalert2";

import {
  QUARTERS_DROPDOWN_API,
  QUARTERS_MASTER_API,
  QUARTERS_STATUS_DROPDOWN_API,
  QUARTERS_MASTER_EU_SUBMIT_API,
  QUARTERS_MASTER_EU_DATA_FETCH_API,
} from "./HR-EUQ-003";

import {
  decryptData,
  encryptPayloadForGo,
} from "src/components/Encryption/EncryptionKey";
import Cookies from "js-cookie";

/**
 * QmsMasterEu Component
 *
 * @returns {JSX.Element} Quarters Master EU management interface
 */
const QmsMasterEu = () => {
  /* ------------------------------------------------------------------
   * Router & Navigation
   * ------------------------------------------------------------------ */

  /** @type {Function} Navigation function from react-router-dom */
  const navigate = useNavigate();

  /** @type {Object} Location object containing current route information */
  const location = useLocation();

  /* ------------------------------------------------------------------
   * Authentication & Session Management
   * ------------------------------------------------------------------ */

  /** @type {string} Session ID retrieved from browser cookies */
  const sessionId = Cookies.get("session_id");

  /** @type {string} JWT authentication token for API requests */
  const jwtToken = Cookies.get("HRToken");

  /** @type {string} Current employee ID from cookies */
  const employeeId = Cookies.get("EmpId");

  /** @type {string} Selected user role from cookies */
  const role = Cookies.get("selectedRole");

  /* ------------------------------------------------------------------
   * Component State Management
   * ------------------------------------------------------------------ */

  /** @type {[string, Function]} Selected quarters number */
  const [quaters, setquaters] = useState("");

  /** @type {[Array<Object>, Function]} List of available quarters for dropdown */
  const [quatersList, setQuatersList] = useState([]);

  /** @type {[string, Function]} Search text for filtering quarters dropdown */
  const [qautersSearch, setQautersSearch] = useState("");

  /** @type {[boolean, Function]} Collapse state for Quarters Details section */
  const [openQd, setOpenQd] = useState(true);

  /** @type {[boolean, Function]} Validation error flag for status field */
  const [statusError, setStatusError] = useState(false);

  /** @type {[boolean, Function]} Validation error flag for effective date field */
  const [effectiveDateError, setEffectiveDateError] = useState(false);

  /* ------------------------------------------------------------------
   * Header Configuration
   * ------------------------------------------------------------------ */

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
   * Data State Management
   * ------------------------------------------------------------------ */

  /** @type {[Object, Function]} Current residing employee information */
  const [currentResidingEmployee, setCurrentResidingEmployee] = useState({
    resident_id: "",
    resident_name: "",
    departmentname: "",
    designationname: "",
    mobilenumber: "",
    dateofoccupied: "",
    dateofalloted: "",
    validtill: "",
  });

  /** @type {[Object, Function]} Property information data */
  const [propertyInfo, setPropertyInfo] = useState({
    address: "",
    street: "",
    floor_name: "",
    category_name: "",
    building_type: "",
    plintharea: "",
    quartersstatus: "",
  });

  /** @type {[Object, Function]} Fees and charges information */
  const [feesInfo, setFeesInfo] = useState({
    licencefee: "",
    cautiondeposit: "",
    swdcharges: "",
    servicecharges: "",
    garagecharges: "",
  });

  /** @type {[Object, Function]} Form data for editable fields */
  const [formData, setFormData] = useState({
    effective_date: "",
    status: "",
  });

  /** @type {[Array<Object>, Function]} Dropdown options for status field */
  const [statusDropdown, setStatusDropdown] = useState();

  /** @type {[string, Function]} Generated task ID for new submissions */
  const [generatedTaskId, setGeneratedTaskId] = useState("");

  /** @type {string} Current route path for conditional rendering */
  const path = location.pathname;

  /* ------------------------------------------------------------------
   * Helper Functions
   * ------------------------------------------------------------------ */

  /**
   * Resets all form states to their initial empty values
   *
   * @returns {void}
   */
  const funMakeEmpty = () => {
    setCurrentResidingEmployee({
      resident_id: "",
      resident_name: "",
      departmentname: "",
      designationname: "",
      mobilenumber: "",
      dateofoccupied: "",
      dateofalloted: "",
      validtill: "",
    });
    setPropertyInfo({
      address: "",
      street: "",
      floor_name: "",
      category_name: "",
      building_name: "",
      plintharea: "",
      quartersstatus: "",
    });
    setFeesInfo({
      licencefee: "",
      cautiondeposit: "",
      swdcharges: "",
      servicecharges: "",
      garagecharges: "",
    });
    setFormData({
      effective_date: "",
      status: "",
    });
    setStatusDropdown([]);
    setRemarks("");
    setquaters("");
  };

  /** @type {boolean} Flag variable for conditional logic (currently unused) */
  let flag = true;

  /* ------------------------------------------------------------------
   * Field Configuration Arrays
   * ------------------------------------------------------------------ */

  /** @type {Array<Object>} Configuration for current residing employee fields */
  const currentResidingEmployeeConfig = [
    {
      key: "resident_id",
      label: "Employee ID",
      type: "text",
      disabled: true,
    },
    {
      key: "resident_name",
      label: "Name",
      type: "text",
      disabled: true,
    },
    {
      key: "departmentname",
      label: "Department",
      type: "text",
      disabled: true,
    },
    {
      key: "designationname",
      label: "Designation",
      type: "text",
      disabled: true,
    },
    {
      key: "mobilenumber",
      label: "Contact No",
      type: "text",
      disabled: true,
    },
    {
      key: "dateofoccupied",
      label: "Occupied Date",
      type: "text",
      disabled: true,
    },
    {
      key: "dateofalloted",
      label: "Alloted Date",
      type: "text",
      disabled: true,
    },
    {
      key: "validtill",
      label: "Valid Till Date",
      type: "text",
      disabled: true,
    },
  ];

  /** @type {Array<Object>} Configuration for property information fields */
  const propertyInfoConfig = [
    { key: "address", label: "Address", type: "text", disabled: true },
    { key: "street", label: "Street", type: "text", disabled: true },
    { key: "floor_name", label: "Floor", type: "text", disabled: true },
    {
      key: "category_name",
      label: "Quarters Category",
      type: "text",
      disabled: true,
    },
    {
      key: "building_name",
      label: "Building Type",
      type: "text",
      disabled: true,
    },
    { key: "plintharea", label: "Plinth Area", type: "text", disabled: true },
    {
      key: "quartersstatus",
      label: "Quarters Status",
      type: "text",
      disabled: true,
    },
  ];

  /** @type {Array<Object>} Configuration for charges and fees fields */
  const chargesFeesConfig = [
    {
      key: "licencefee",
      label: "Licence Fee",
      type: "text",
      disabled: true,
    },
    {
      key: "cautiondeposit",
      label: "Caution Deposit",
      type: "text",
      disabled: true,
    },
    {
      key: "swdcharges",
      label: "SWD Charges",
      type: "text",
      disabled: true,
    },
    {
      key: "servicecharges",
      label: "Service Charges",
      type: "text",
      disabled: true,
    },
    {
      key: "garagecharges",
      label: "Garage Fee",
      type: "text",
      disabled: true,
    },
  ];

  /* ------------------------------------------------------------------
   * UI Constants
   * ------------------------------------------------------------------ */

  /** @type {string} Primary color for UI theming */
  const color = "#4caf50";

  /** @type {Object} Style object for section headings */
  const sectionHeadingStyle = {
    marginBottom: "16px",
    fontSize: "18px",
    fontWeight: "600",
    color: "#374151",
  };

  /* ------------------------------------------------------------------
   * API Functions
   * ------------------------------------------------------------------ */

  /**
   * Fetches the list of available quarters for dropdown selection
   *
   * @async
   * @returns {Promise<void>}
   */
  const fetchQuarteres = async () => {
    const rawPayload = {
      token: "HRFGVJISOVp1fncC",
      P_id: sessionId,
    };
    const encryptedPayload = await encryptPayloadForGo(rawPayload);

    const response = await fetch(QUARTERS_DROPDOWN_API, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${jwtToken}`,
      },
      body: JSON.stringify({ Data: encryptedPayload }),
    });

    const encryptedResponse = await response.json();
    const decryptedObj = await decryptData(encryptedResponse.Data);
    const encryptedQuartersList = decryptedObj;
    setQuatersList(encryptedQuartersList.data.records);
  };

  /**
   * Fetches detailed information for the selected quarters
   *
   * @async
   * @returns {Promise<void>}
   */
  const fetchQuarteresDetails = async () => {
    const rawPayload = {
      token: "HRFGVJISOVp1fncC",
      P_id: sessionId,
      displayname: quaters,
    };
    const encryptedPayload = await encryptPayloadForGo(rawPayload);

    const response = await fetch(QUARTERS_MASTER_API, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${jwtToken}`,
      },
      body: JSON.stringify({ Data: encryptedPayload }),
    });

    const encryptedResponse = await response.json();
    const decryptedObj = await decryptData(encryptedResponse.Data);

    // Check if data is null and show warning for non-inbox paths
    if (decryptedObj.data === null && path !== "/HR-EUQ-004") {
      Swal.fire({
        title: "Process Ongoing",
        text: decryptedObj.message,
        icon: "warning",
      });
      setquaters("");
      funMakeEmpty();
      return;
    }

    const record = decryptedObj.data.records[0];
    setCurrentResidingEmployee(record.current_residing_employee);
    setFeesInfo(record.charges_and_fees);
    setPropertyInfo(record.property_info);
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
   * Creates the appropriate payload object for save/submit operations
   *
   * @param {number} taskStatusId - The task status ID (22 for draft, 4 for submit)
   * @returns {Object|null} The raw payload object for API request
   */
  const payloadForSave = (taskStatusId) => {
    var taskIdToPass;

    // Determine task ID based on current path
    if (path === "/HR-EUQ-004") {
      taskIdToPass = location.state.taskId;
    } else if (generatedTaskId !== "" && path === "/HR-EUQ-001") {
      taskIdToPass = generatedTaskId;
    } else {
      taskIdToPass = null;
    }

    // Create payload for draft save (taskStatusId = 22)
    if (taskStatusId === 22) {
      const rawPayload = {
        token: "HRFGVJISOVp1fncC",
        P_id: sessionId,
        typeofsubmit: "draft",
        p_task_id: taskIdToPass,
        p_process_id: 4,
        p_quartersnumber: quaters,
        p_address: propertyInfo.address === null ? "" : propertyInfo.address,
        p_floor: propertyInfo.floor_id === null ? "" : propertyInfo.floor_id,
        p_street: propertyInfo.street === null ? "" : propertyInfo.street,
        p_quarterscategoryid:
          propertyInfo.quarters_category === null
            ? ""
            : propertyInfo.quarters_category,
        p_buildingtypeid:
          propertyInfo.building_id === null ? "" : propertyInfo.building_id,
        p_plintharea:
          propertyInfo.plintharea === null ? "" : propertyInfo.plintharea,
        p_quartersstatus: formData.status,
        p_resident_id:
          currentResidingEmployee.resident_id === null
            ? ""
            : currentResidingEmployee.resident_id,
        p_resident_name:
          currentResidingEmployee.resident_name === null
            ? ""
            : currentResidingEmployee.resident_name,
        p_department:
          currentResidingEmployee.departmentname === null
            ? ""
            : currentResidingEmployee.departmentname,
        p_designation:
          currentResidingEmployee.designationname === null
            ? ""
            : currentResidingEmployee.designationname,
        p_ocupieddate:
          currentResidingEmployee.dateofoccupied === null
            ? ""
            : currentResidingEmployee.dateofoccupied,
        p_contactno:
          currentResidingEmployee.mobilenumber === null
            ? ""
            : currentResidingEmployee.mobilenumber,
        p_licencefee: feesInfo.licencefee === null ? "" : feesInfo.licencefee,
        p_swdcharges: feesInfo.swdcharges === null ? "" : feesInfo.swdcharges,
        p_servicecharges:
          feesInfo.servicecharges === null ? "" : feesInfo.servicecharges,
        p_garagecharges:
          feesInfo.garagecharges === null ? "" : feesInfo.garagecharges,
        p_cautiondeposit:
          feesInfo.cautiondeposit === null ? "" : feesInfo.cautiondeposit,
        p_effectivefrom: formData.effective_date,
        p_validtill:
          currentResidingEmployee.validtill === null
            ? ""
            : currentResidingEmployee.validtill,
        p_assign_to: employeeId,
        p_assigned_role: null,
        p_task_status_id: taskStatusId,
        p_initiatedby: employeeId,
        p_badge: 0,
        p_priority: parseInt(priority),
        p_starred: 0,
        p_remarks: remarks,
        p_user_id: employeeId,
        p_current_activity: 1,
        p_is_task_approved: null,
        p_is_task_return: null,
      };
      return rawPayload;
    }

    // Create payload for final submit (taskStatusId = 4)
    if (taskStatusId === 4) {
      const rawPayload = {
        token: "HRFGVJISOVp1fncC",
        P_id: sessionId,
        typeofsubmit: "submit",
        p_task_id: taskIdToPass,
        p_process_id: 4,
        p_quartersnumber: quaters,
        p_address: propertyInfo.address === null ? "" : propertyInfo.address,
        p_floor: propertyInfo.floor_id === null ? "" : propertyInfo.floor_id,
        p_street: propertyInfo.street === null ? "" : propertyInfo.street,
        p_quarterscategoryid:
          propertyInfo.quarters_category === null
            ? ""
            : propertyInfo.quarters_category,
        p_buildingtypeid:
          propertyInfo.building_id === null ? "" : propertyInfo.building_id,
        p_plintharea:
          propertyInfo.plintharea === null ? "" : propertyInfo.plintharea,
        p_quartersstatus: formData.status,
        p_resident_id:
          currentResidingEmployee.resident_id === null
            ? ""
            : currentResidingEmployee.resident_id,
        p_resident_name:
          currentResidingEmployee.resident_name === null
            ? ""
            : currentResidingEmployee.resident_name,
        p_department:
          currentResidingEmployee.departmentname === null
            ? ""
            : currentResidingEmployee.departmentname,
        p_designation:
          currentResidingEmployee.designationname === null
            ? ""
            : currentResidingEmployee.designationname,
        p_ocupieddate:
          currentResidingEmployee.dateofoccupied === null
            ? ""
            : currentResidingEmployee.dateofoccupied,
        p_contactno:
          currentResidingEmployee.mobilenumber === null
            ? ""
            : currentResidingEmployee.mobilenumber,
        p_licencefee: feesInfo.licencefee === null ? "" : feesInfo.licencefee,
        p_swdcharges: feesInfo.swdcharges === null ? "" : feesInfo.swdcharges,
        p_servicecharges:
          feesInfo.servicecharges === null ? "" : feesInfo.servicecharges,
        p_garagecharges:
          feesInfo.garagecharges === null ? "" : feesInfo.garagecharges,
        p_cautiondeposit:
          feesInfo.cautiondeposit === null ? "" : feesInfo.cautiondeposit,
        p_effectivefrom: formData.effective_date,
        p_validtill:
          currentResidingEmployee.validtill === null
            ? ""
            : currentResidingEmployee.validtill,
        p_task_status_id: taskStatusId,
        p_initiatedby: employeeId,
        p_badge: 0,
        p_priority: parseInt(priority),
        p_starred: 0,
        p_remarks: remarks,
        p_user_id: employeeId.toString(),
        p_user_role: role,
        p_current_activity: 1,
        p_is_task_approved: 1,
        p_is_task_return: 0,
      };
      return rawPayload;
    }
  };

  /**
   * Saves the form as draft or submits it based on task status ID
   *
   * @async
   * @param {number} taskStatusId - Task status ID (22 for draft, 4 for submit)
   * @returns {Promise<Object>} API response object
   */
  // const saveAsDraftAndSubmit = async (taskStatusId) => {
  //   // Validation for required fields (skip validation for draft saves)
  //   if ((formData.status === "" && taskStatusId !== 22) && (formData.effective_date === "" && taskStatusId !== 22)) {
  //     setStatusError(true);
  //     setEffectiveDateError(true);
  //   }
  //   if (formData.status === "" ,formData.effective_date === "" && taskStatusId !== 22) {
  //     setStatusError(true);
  //     Swal.fire({
  //       title: "Required Fields Missing",
  //       text: "Status,Effective Date is required...",
  //       icon: "warning",
  //     });
  //     return;
  //   }
  //   // if (formData.effective_date === "" && taskStatusId !== 22) {
  //   //   setEffectiveDateError(true);
  //   //   Swal.fire({
  //   //     title: "Required Fields Missing",
  //   //     text: "Effective Date is required...",
  //   //     icon: "warning",
  //   //   });
  //   //   return;
  //   // }
  //   if (remarks === "" && taskStatusId !== 22) {
  //     Swal.fire({
  //       title: "Required Fields Missing",
  //       text: "Remarks is required...",
  //       icon: "warning",
  //     });
  //     return;
  //   }

  //   const rawPayload = payloadForSave(taskStatusId);

  //   try {
  //     const encryptedPayload = await encryptPayloadForGo(rawPayload);

  //     const response = await fetch(QUARTERS_MASTER_EU_SUBMIT_API, {
  //       method: "POST",
  //       headers: {
  //         "Content-Type": "application/json",
  //         Authorization: `Bearer ${jwtToken}`,
  //       },
  //       body: JSON.stringify({ Data: encryptedPayload }),
  //     });

  //     const responseData = await response.json();

  //     if (!response.ok) {
  //       Swal.fire({
  //         title: "Failed!",
  //         text: "API Error:",
  //         icon: "error",
  //         timer: 3000,
  //         showConfirmButton: false,
  //       });
  //       return responseData;
  //     }

  //     const decryptedData = await decryptData(responseData.Data);
  //     const decryptedApiResponse = decryptedData;
  //     const setMesage = decryptedApiResponse.Message;
  //     setGeneratedTaskId(decryptedApiResponse.Data.task_id);

  //     // Show success message based on action type
  //     Swal.fire({
  //       title: taskStatusId === 22 ? "Draft Saved!" : "Submitted!",
  //       text: setMesage,
  //       icon: "success",
  //       timer: 3000,
  //       showConfirmButton: false,
  //     });

  //     // Reset form and navigate after successful submit
  //     if (taskStatusId === 4) {
  //       funMakeEmpty();

  //       setTimeout(() => {
  //         navigate("/HR-DAS-001");
  //       }, 1500);
  //     }

  //     return decryptedApiResponse;
  //   } catch (error) {
  //     Swal.fire({
  //       title: "Network Error",
  //       text: "Network error occurred",
  //       icon: "error",
  //       showConfirmButton: false,
  //     });
  //     return { error: true, message: "Network error occurred" };
  //   }
  // };
  /**
   * Saves the form as draft or submits it based on task status ID
   *
   * @async
   * @param {number} taskStatusId - Task status ID (22 for draft, 4 for submit)
   * @returns {Promise<Object>} API response object
   */
  const saveAsDraftAndSubmit = async (taskStatusId) => {
    // Reset errors first
    setStatusError(false);
    setEffectiveDateError(false);

    let hasError = false;

    // Validate status for submit (not draft)
    if (taskStatusId !== 22) {
      if (formData.status === "") {
        setStatusError(true);
        hasError = true;
      }

      if (formData.effective_date === "") {
        setEffectiveDateError(true);
        hasError = true;
      }

      if (remarks === "") {
        Swal.fire({
          title: "Required Fields Missing",
          text: "Remarks is required...",
          icon: "warning",
        });
        return;
      }

      // Show combined error message if fields are missing
      if (hasError) {
        let missingFields = [];
        if (formData.status === "") missingFields.push("Status");
        if (formData.effective_date === "")
          missingFields.push("Effective Date");

        Swal.fire({
          title: "Required Fields Missing",
          text: `${missingFields.join(", ")} is required...`,
          icon: "warning",
        });
        return;
      }
    }

    const rawPayload = payloadForSave(taskStatusId);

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
          text: "API Error:",
          icon: "error",
          timer: 3000,
          showConfirmButton: false,
        });
        return responseData;
      }

      const decryptedData = await decryptData(responseData.Data);
      const decryptedApiResponse = decryptedData;
      const setMesage = decryptedApiResponse.Message;
      setGeneratedTaskId(decryptedApiResponse.Data.task_id);

      // Show success message based on action type
      Swal.fire({
        title: taskStatusId === 22 ? "Draft Saved!" : "Submitted!",
        text: setMesage,
        icon: "success",
        timer: 3000,
        showConfirmButton: false,
      });

      // Reset form and navigate after successful submit
      if (taskStatusId === 4) {
        funMakeEmpty();

        setTimeout(() => {
          navigate("/HR-DAS-001");
        }, 1500);
      }

      return decryptedApiResponse;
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
   * Fetches quarters details by task ID (used for inbox items)
   *
   * @async
   * @param {string} taskId - The task ID to fetch details for
   * @returns {Promise<void>}
   */
  const fetchQuarteresDetailsByTaskId = async (taskId) => {
    const rawPayload = {
      token: "HRFGVJISOVp1fncC",
      P_id: sessionId,
      task_id: taskId,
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
    const record = decryptedObj.data.records[0];

    setCurrentResidingEmployee(record.current_residing_employee);
    setFeesInfo(record.charges_and_fees);
    setPropertyInfo(record.property_info);
    setquaters(record.property_info.quartersnumber);

    /**
     * Formats a date string for compatibility with the date picker component
     *
     * @param {string} dateString - The date string to format
     * @returns {string} Formatted date string in YYYY-MM-DD format
     */
    const formatDateForDatePicker = (dateString) => {
      if (!dateString) return "";

      if (dateString.match(/^\d{4}-\d{2}-\d{2}$/)) {
        return dateString;
      }

      const parts = dateString.split("-");
      if (parts.length === 3) {
        const [day, month, year] = parts;
        return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
      }

      return dateString;
    };

    setFormData({
      effective_date:
        formatDateForDatePicker(record.status.effectivefrom) || "",
      status: record.status.Client_quarters_status || "",
    });

    setPriority(record.task_info?.priority?.toString() || "");

    if (record.property_info.quartersnumber) {
      fetchStatus();
    }
  };

  /* ------------------------------------------------------------------
   * Lifecycle Hooks
   * ------------------------------------------------------------------ */

  /**
   * useEffect hook to fetch quarters list on component mount
   * Also fetches task details if accessed from inbox
   */
  useEffect(() => {
    fetchQuarteres();
    if (path === "/HR-EUQ-004") {
      const { taskId } = location.state || {};
      fetchQuarteresDetailsByTaskId(taskId);
      // flag = false
    }
  }, []);

  /**
   * useEffect hook to fetch quarters details and status when quarters is selected
   */
  useEffect(() => {
    if (quaters != "") {
      fetchQuarteresDetails();
      fetchStatus();
    }
  }, [quaters]);

  /* ------------------------------------------------------------------
   * Additional State Management
   * ------------------------------------------------------------------ */

  /** @type {[string, Function]} Remarks/notes for the form submission */
  const [remarks, setRemarks] = useState("");

  /** @type {[string, Function]} Priority level for the task */
  const [priority, setPriority] = useState("17");

  /* ------------------------------------------------------------------
   * UI Styling
   * ------------------------------------------------------------------ */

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
   * Event Handlers
   * ------------------------------------------------------------------ */

  /**
   * Handles changes to form fields
   *
   * @param {Object} e - The change event object
   * @param {Object} e.target - The target element
   * @param {string} e.target.name - The name of the field being changed
   * @param {string} e.target.value - The new value of the field
   * @returns {void}
   */
  const handleChangeStatus = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    // Clear validation errors when field is edited
    if (name === "status") {
      setStatusError(false);
    }
    if (name === "effective_date") {
      setEffectiveDateError(false);
    }
  };

  /* ------------------------------------------------------------------
   * Component Render
   * ------------------------------------------------------------------ */

  return (
    <>
      {/* Main container with gradient background animation */}
      <Container
        maxWidth="xl"
        sx={{
          animation: `${gradientFlow} 15s ease infinite`,
          py: 4,
        }}
      >
        {/* Header section with process-specific icons */}
        <HeaderSection
          processId="4" // Process ID for Office Order
          // onEfileClick={handleEFile}
          iconConfig={headerIconConfig}
          showEfileButton={false}
        />

        {/* Quarters Details section card with collapsible content */}
        <DependentSectionCard
          color={color}
          sx={{
            "&:hover": {
              transform: "translateY(0px)",
            },
          }}
        >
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
            <h3 style={sectionHeadingStyle}> Quarters Details</h3>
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
              {/* Searchable quarters dropdown */}
              <Box sx={{ flex: "0 0 calc(25% - 16px)", py: 1 }}>
                <SearchableSelect
                  label="Quarters Number"
                  value={quaters}
                  onSelect={(selected) => setquaters(selected)}
                  onClear={() => {
                    setquaters("");
                    funMakeEmpty();
                  }}
                  items={quatersList}
                  searchText={qautersSearch}
                  onSearchChange={setQautersSearch}
                  getValueKey={(item) => item.quartersnumber}
                  getDisplayLabel={(item) => item.quartersnumber}
                  sx={{ width: "100%" }}
                  disabled={path === "/HR-EUQ-004"}
                  clearBtn={path !== "/HR-EUQ-004"}
                />
              </Box>

              {/* Property information fields */}
              {propertyInfoConfig.map((field, index) => (
                <React.Fragment key={index}>
                  <TextField
                    label={field.label}
                    type={field.type === "date" ? "date" : "text"}
                    value={propertyInfo[field.key] || ""}
                    sx={disabledTextFieldSx}
                    disabled={field.disabled}
                  />
                </React.Fragment>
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
              <>
                {currentResidingEmployeeConfig.map((field, index) => (
                  <React.Fragment key={index}>
                    <TextField
                      label={field.label}
                      type={field.type}
                      value={currentResidingEmployee[field.key] || ""}
                      sx={disabledTextFieldSx}
                      disabled={field.disabled}
                    />
                  </React.Fragment>
                ))}
              </>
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
              <>
                {chargesFeesConfig.map((field, index) => (
                  <React.Fragment key={index}>
                    {field.type === "text" && (
                      <TextField
                        label={field.label}
                        type={field.type}
                        value={feesInfo[field.key] || ""}
                        sx={disabledTextFieldSx}
                        disabled={field.disabled}
                      />
                    )}
                  </React.Fragment>
                ))}
              </>
            </Box>

            {/* Status subsection with editable fields */}
            <>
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
                <FormControl
                  sx={{ flex: "0 0 calc(25% - 16px)" }}
                  error={statusError}
                >
                  <InputLabel>Status *</InputLabel>
                  <Select
                    label="Status"
                    name="status"
                    value={formData.status}
                    onChange={handleChangeStatus}
                    disabled={quaters === "" ? "true" : ""}
                    sx={{
                      "& .MuiOutlinedInput-notchedOutline": {
                        borderColor: statusError
                          ? "#FA896B !important"
                          : "rgba(0, 0, 0, 0.23)",
                      },
                      "&:hover .MuiOutlinedInput-notchedOutline": {
                        borderColor: statusError
                          ? "#FA896B !important"
                          : "rgba(0, 0, 0, 0.87)",
                      },
                      "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
                        borderColor: statusError
                          ? "#FA896B !important"
                          : "primary.main",
                      },
                    }}
                  >
                    {/* Populate dropdown with status options */}
                    {quaters &&
                      statusDropdown &&
                      statusDropdown.map((item) => {
                        return (
                          <MenuItem value={item.name}>{item.name}</MenuItem>
                        );
                      })}
                  </Select>
                </FormControl>

                {/* Effective date picker */}
                <DatePickerField
                  label="Effective Date *"
                  name="effective_date"
                  value={formData.effective_date}
                  onChange={handleChangeStatus}
                  disabled={!quaters}
                  error={effectiveDateError}
                  sx={{
                    flex: "0 0 calc(25% - 16px)",
                    "& .MuiOutlinedInput-root": {
                      "& .MuiOutlinedInput-notchedOutline": {
                        borderColor: effectiveDateError ? "#FA896B" : undefined,
                      },
                      "&:hover .MuiOutlinedInput-notchedOutline": {
                        borderColor: effectiveDateError ? "#FA896B" : undefined,
                      },
                      "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
                        borderColor: effectiveDateError ? "#FA896B" : undefined,
                      },
                    },
                  }}
                />
              </Box>
            </>
          </Collapse>
        </DependentSectionCard>

        {/* Conditional rendering of Remarks section based on path */}
        {/* For regular form path - show standard remarks section */}
        {path !== "/HR-EUQ-004" ? (
          <DependentSectionCard color={color}>
            <Box sx={{ mt: 1 }}>
              <RemarksAndActions
                remarks={remarks}
                onRemarksChange={setRemarks}
                priority={priority}
                onPriorityChange={setPriority}
                onSave={() => saveAsDraftAndSubmit(22)}
                onSubmit={() => saveAsDraftAndSubmit(4)}
                isSavedSuccessfully={false}
                initiator={true}
                draft={true}
                additionalDetails={false}
                showHandle={true}
              />
            </Box>
          </DependentSectionCard>
        ) : (
          <DependentSectionCard color={color}>
            <Box sx={{ mt: 1 }}>
              <RemarksAndActionsWithDelete
                remarks={remarks}
                onRemarksChange={setRemarks}
                priority={priority}
                onPriorityChange={setPriority}
                onSave={() => saveAsDraftAndSubmit(22)}
                onSubmit={() => saveAsDraftAndSubmit(4)}
                taskId={location.state.taskId}
                processId={4}
                onDeleteSuccess={() => {
                  // Navigate to inbox after successful deletion
                  navigate("/HR-INB-001");
                }}
                // loading={loading}
                isSavedSuccessfully={false}
                initiator={true}
                draft={true}
                additionalDetails={false}
              />
            </Box>
          </DependentSectionCard>
        )}
      </Container>
    </>
  );
};

export default QmsMasterEu;
