/**
 * @file QmsMaster.jsx
 * @author Susmitha V
 * @date 05-01-2026
 * @version 1.0.0
 *
 * @overview Quarters Master System (QMS) - Estate Management Module
 *
 * @description
 * This component serves as the main interface for managing quarters/estate data in the system.
 * It provides functionality to add, edit, delete, and manage quarter details with comprehensive
 * validation, draft saving, and API integration.
 *
 * @features
 * - Dual mode operation: "New" and "Existing" quarters management
 * - Excel upload/download with validation
 * - Draft saving and loading functionality
 * - Real-time validation against database
 * - Multi-step form with comprehensive field validation
 * - Priority-based workflow management
 * - Encrypted API communication
 *
 * @dependencies
 * - React 18+ with Hooks
 * - Material-UI 5+ for UI components
 * - react-router-dom for navigation
 * - js-cookie for cookie management
 * - sweetalert2 for user notifications
 * - Custom encryption/decryption utilities
 *
 * @security-features
 * - Encrypted API payload transmission
 * - Session-based authentication
 * - Cookie-based user session management
 * - Input validation and sanitization
 *
 * @usage
 * // Basic usage in routing
 * <Route path="/qms-master" element={<QmsMaster />} />
 *
 * // From inbox with draft data
 * navigate('/qms-master', { state: { taskId: '12345' } });
 *
 * @props
 * This component receives props via react-router location state:
 * @prop {string} [location.state.taskId] - Task ID for loading draft data from inbox
 *
 * @returns {JSX.Element} Complete QMS estate management interface
 */

// ============================================================================
// IMPORT SECTION
// ============================================================================

// React core imports - for component lifecycle and state management
import React, { useEffect, useState, useMemo, useCallback } from "react";

// React Router imports - for navigation and location access
import { useNavigate, useLocation } from "react-router-dom";

// Material-UI component imports - for building the user interface
import {
  Box, // Container for layout
  Container, // Page container with responsive width
  IconButton, // Interactive icon buttons
  Collapse, // Expand/collapse animation
  Grid, // Grid layout system
  alpha, // Color transparency utility
  TextField, // Text input fields
  Typography, // Text display component
} from "@mui/material";

// Material-UI icon imports - for visual indicators
import {
  ExpandMore as ExpandMoreIcon, // Expand/collapse icon
  Add as AddIcon, // Add new item icon
} from "@mui/icons-material";

// Custom UI component imports - from project-specific components
import { gradientFlow } from "src/components/ui/InfoCards"; // Background animation
import DependentSectionCard from "../../../components/ui/TopColorCard"; // Styled card component
import HeaderSection from "../../../components/Process/HeaderSection"; // Process header

import CommonDataTable from "../../../components/ui/Exceltable"; // Data table with CRUD
import { ViewButton, SaveButton, CancelButton } from "src/components/ui/Button"; // Custom buttons
import {
  decryptData, // Function to decrypt API responses
  encryptPayloadForGo, // Function to encrypt data for backend
} from "src/components/Encryption/EncryptionKey"; // Encryption utilities
import Cookies from "js-cookie"; // Cookie management library
import Swal from "sweetalert2"; // Alert/notification library
import AnimatedSlide from "src/components/ui/Transition"; // Animation component
import Dropdown from "src/components/ui/Dropdown"; // Dropdown component
import MultiSelect from "src/components/ui/MultiSelectDropDown"; // Multi-select dropdown
import DatePickerField from "src/components/ui/Date";
import { HostName, HostName2, Host } from "src/assets/host/Host"; // API host configuration
import CommentsHistory from "src/components/Process/CommentsSection";
import RemarksAndActions from "src/components/Process/RemarksSections_Additional";
/**
 * @component QmsMaster
 * @description Main component for Quarters Master System management
 *
 * @lifecycle
 * ┌─────────────────────────────────────────────────────────────────────────
 * │ 1. MOUNT: Initialize component, fetch dropdown data
 * │ 2. EFFECT: Load draft data if taskId exists in location state
 *  3. RENDER: Display form, table, and action sections
 *  4. EVENT: Handle user interactions (add, edit, delete, upload)
 *  5. UNMOUNT: Cleanup timers and listeners
 *
 *
 * @state-management
 * - useState: Local component state (form fields, table data, etc.)
 * - useMemo: Memoized values for performance optimization
 * - useEffect: Side effects and data fetching
 * - useLocation: Access to router location state
 * - useNavigate: Programmatic navigation
 *
 * @data-flow
 * 1. Initialize → Fetch dropdown options (quarters type, categories, etc.)
 * 2. Load draft → If taskId present, load existing draft data
 * 3. User input → Validate → Update state
 * 4. Submit → Encrypt → API call → Response handling
 * 5. Navigation → Redirect to dashboard on success
 */
const QmsMasterAdditionalDetails = ({ record = {} }) => {
  // ========================================================================
  // HOOK INITIALIZATION
  // ========================================================================

  /**
   * @hook useNavigate
   * @description React Router hook for programmatic navigation
   * @returns {function} navigate function for routing
   */
  const navigate = useNavigate();

  /**
   * @hook useLocation
   * @description React Router hook to access current location/route state
   * @returns {Object} location object with pathname and state
   */
  const location = useLocation();

  // ========================================================================
  // STATE DECLARATIONS
  // ========================================================================

  // UI State Management
  /**
   * @state {boolean} openQd
   * @description Controls visibility of quarters details section (collapse/expand)
   * @initial true (expanded by default)
   */
  const [openQd, setOpenQd] = useState(true);

  /**
   * @state {boolean} isFormOpen
   * @description Controls visibility of the add/edit form modal
   * @initial false (form hidden by default)
   */
  const [isFormOpen, setIsFormOpen] = useState(false);

  /**
   * @state {boolean} isEditing
   * @description Flag indicating if form is in edit mode (vs add mode)
   * @initial false (add mode by default)
   */
  const [isEditing, setIsEditing] = useState(false);

  /**
   * @state {number|null} editingIndex
   * @description Index of the row being edited in the table
   * @initial null (no row being edited)
   */
  const [editingIndex, setEditingIndex] = useState(null);

  // Form Data State
  /**
   * @state {Object} form
   * @description Holds current form field values for add/edit operations
   * @structure
   * - quarters_category: string - Category of the quarter
   * - building_number: string - Building number/name
   * - quarters_number: string - Unique quarter number
   * - display_name: string - Display name for the quarter
   * - street: string - Street address
   * - floor: string - Floor number/name
   * - plinth_area: string - Area in square feet
   * - license_fees: string - License fee amount
   * - service_charge: string - Service charge amount
   * - caution_deposit: string - Caution deposit amount
   * - swd_charge: string - SWD charge amount
   * - quarters_status: string - Current status (Vacant/Occupied)
   */

  /**
   * @state {NodeJS.Timeout|null} validationTimeout
   * @description Timeout reference for delayed validation checks
   * @initial null (no active timeout)
   */
  const [validationTimeout, setValidationTimeout] = useState(null);

  // User Input & Selection State
  /**
   * @state {string} remarks
   * @description User remarks/comments for the quarter entry
   * @initial "" (empty string)
   */
  const [remarks, setRemarks] = useState("");

  /**
   * @state {string} priority
   * @description Priority level for the task/request
   * @initial "17" (default priority)
   */
  const [priority, setPriority] = useState("");
  const [campusOptions, setCampusOptions] = useState([]);
  /**
   * @state {string} quartersType
   * @description Selected quarters type ("New" or "Existing")
   * @initial "" (not selected)
   */
  const [quartersType, setQuartersType] = useState("");

  /**
   * @state {string} qautersTypeSearch
   * @description Search term for filtering quarters type dropdown
   * @initial "" (empty search)
   */

  /**
   * @state {Array} selectedQuarterCategory
   * @description Currently selected quarter category object
   * @initial null (no selection)
   */
  const [selectedQuarterCategory, setSelectedQuarterCategory] = useState(null);

  /**
   * @state {Array} selectedBuildingNumbers
   * @description Array of selected building number objects
   * @initial [] (empty array)
   */
  const [selectedBuildingNumbers, setSelectedBuildingNumbers] = useState([]);

  /**
   * @state {Array} selectedQuartersNumber
   * @description Array of selected quarter number objects
   * @initial [] (empty array)
   */
  const [selectedQuartersNumber, setSelectedQuartersNumber] = useState([]);

  // Data Loading State
  /**
   * @state {boolean} loadingBuildings
   * @description Loading state for building numbers API call
   * @initial false (not loading)
   */
  const [loadingBuildings, setLoadingBuildings] = useState(false);
  /**
   * @state {string} approvalAction - Current approval action
   * Tracks user's approval action selection (approve/reject/return)
   */
  const [approvalAction, setApprovalAction] = useState("");
  /**
   * @state {boolean} loadingQuartersType
   * @description Loading state for quarters type API call
   * @initial false (not loading)
   */
  const [loadingQuartersType, setLoadingQuartersType] = useState(false);

  /**
   * @state {boolean} loadingCategories
   * @description Loading state for category API call
   * @initial false (not loading)
   */
  const [loadingCategories, setLoadingCategories] = useState(false);

  /**
   * @state {boolean} loadingStatus
   * @description Loading state for quarters status API call
   * @initial false (not loading)
   */
  const [loadingStatus, setLoadingStatus] = useState(false);

  /**
   * @state {boolean} loadingFloor
   * @description Loading state for floor data API call
   * @initial false (not loading)
   */
  const [loadingFloor, setLoadingFloor] = useState(false);

  /**
   * @state {boolean} isDraftLoading
   * @description Loading state for draft data loading
   * @initial false (not loading)
   */
  const [isDraftLoading, setIsDraftLoading] = useState(false);

  // Data Lists State
  /**
   * @state {Array} quatersTypeList
   * @description List of available quarters types from API
   * @initial [] (empty array)
   */
  const [quatersTypeList, setQuatersTypeList] = useState([]);
  const [yesno, setYesNo] = useState([]);
  const [loading, setLoading] = useState([]);
  /**
   * @state {Array} quarterCategoryList
   * @description List of available quarter categories from API
   * @initial [] (empty array)
   */
  const [quarterCategoryList, setQuarterCategoryList] = useState([]);

  /**
   * @state {Array} buildingNumbers
   * @description List of available building numbers based on selected category
   * @initial [] (empty array)
   */
  const [buildingNumbers, setBuildingNumbers] = useState([]);

  /**
   * @state {Array} quartersNumber
   * @description List of available quarter numbers based on selected category and building
   * @initial [] (empty array)
   */
  const [quartersNumber, setQuartersNumber] = useState([]);

  /**
   * @state {Array} quartersStatusOptions
   * @description List of available quarters status options from API
   * @initial [] (empty array)
   */
  const [quartersStatusOptions, setQuartersStatusOptions] = useState([]);

  /**
   * @state {Array} displayNameOptions
   * @description List of available display name options (cached from API)
   * @initial [] (empty array)
   */
  const [displayNameOptions, setDisplayNameOptions] = useState([]);

  /**
   * @state {Array} floorList
   * @description List of available floor options from API
   * @initial [] (empty array)
   */
  const [floorList, setFloorList] = useState([]);

  // Table & Data State
  /**
   * @state {Array} tableRows
   * @description Data rows displayed in the main data table
   * @initial [] (empty array)
   */
  const [tableRows, setTableRows] = useState([]);

  /**
   * @state {boolean} shouldLoadTableData
   * @description Flag to trigger table data loading from API
   * @initial false (don't load)
   */
  const [shouldLoadTableData, setShouldLoadTableData] = useState(false);

  // UI Control State
  /**
   * @state {boolean} isBuildingEnabled
   * @description Enables/disables building number selection based on category selection
   * @initial false (disabled until category selected)
   */
  const [isBuildingEnabled, setIsBuildingEnabled] = useState(false);

  /**
   * @state {boolean} isQuartersEnabled
   * @description Enables/disables quarter number selection based on building selection
   * @initial false (disabled until building selected)
   */
  const [isQuartersEnabled, setIsQuartersEnabled] = useState(false);

  // Draft & Task Management
  /**
   * @state {string|null} taskId
   * @description Current task ID for draft operations
   * @initial null (no active task)
   */

  /**
   * @state {Array|null} draftData
   * @description Draft data loaded from API or local storage
   * @initial null (no draft data)
   */
  const [draftData, setDraftData] = useState(null);

  /**
   * @state {string|null} referenceNo
   * @description Reference number for the current task/request
   * @initial null (no reference number)
   */
  const [referenceNo, setReferenceNo] = useState(null);

  /**
   * @state {boolean|null} draftSaved
   * @description Flag indicating if draft was successfully saved
   * @initial null (not saved)
   */
  const [, setDraftSaved] = useState(null);
  // Approval workflow state
  const [returnToUser, setReturnToUser] = useState(""); // User to return task to
  const [sendBackToMe, setSendBackToMe] = useState(false); // Flag to send task back to current user

  // Field validation errors
  const [fieldErrors, setFieldErrors] = useState({}); // Object storing field validation errors
  /** @type {[boolean, Function]} Loading state for data fetching */

  const [returnUserOptions, setReturnUserOptions] = useState([]);
  const [approverRemarks, setApproverRemarks] = useState("");
  /** @type {[string, Function]} Error message state */
  const [error, setError] = useState(null);
  const [loadingReturnUsers, setLoadingReturnUsers] = useState(false);
  const [isSigningAuthorityEnabled, setIsSigningAuthorityEnabled] =
    useState(true);

  const [activitySeqNo, setActivitySeqNo] = useState("");
  const [processId, setProcessId] = useState("");

  // ========================================================================
  // MEMOIZED VALUES
  // ========================================================================

  /**
   * @constant {Object} headerIconConfig
   * @description Configuration for header section icons visibility
   * @memoized Prevents unnecessary re-renders
   * @returns {Object} Icon configuration object
   */
  const headerIconConfig = useMemo(
    () => ({
      guidelines: true, // Show guidelines icon
      video: true, // Show video icon
      heldoc: true, // Show help document icon
      flowchart: true, // Show flowchart icon
    }),
    [], // Empty dependency array - constant value
  );

  /**
   * @constant {string} path
   * @description Current route path from location
   * @returns {string} Current pathname
   */
  const path = location.pathname;
  const { taskId: initialTaskId } = location.state || {};
  const commentsHeaderColor = "#3F51B5";
  const jwtToken = Cookies.get("HRToken");
  const GET_ROLE_API = `${HostName2}/GetReturnRole`;
  const SENDBACK_ENDPOINT = `${HostName2}/GetSendBackToMe`;
  const sessionId = Cookies.get("session_id");

  /**
   * @constant {string} color
   * @description Primary color theme for the component (orange)
   * @returns {string} Color hex code
   */
  const color = "#ed6c02";
  const [form, setForm] = useState({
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
  });
  const normalizedRecord = useMemo(() => {
    if (!activitySeqNo && !processId && !initialTaskId) return null;

    return {
      taskId: initialTaskId,
      processId: processId,
      activitySeqNo: activitySeqNo,
    };
  }, [activitySeqNo, processId, initialTaskId]);

  const taskId = normalizedRecord?.taskId;
  const processIdFromRecord = normalizedRecord?.processId;
  const activitySeqNoFromRecord = normalizedRecord?.activitySeqNo;

  console.log("task id:", taskId);
  console.log("process id:", processIdFromRecord);
  console.log("activity no:", activitySeqNoFromRecord);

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

      const records =
        parsedData?.Data?.Records || // First check Data.Records
        parsedData?.data?.records || // Then check data.records
        parsedData?.records || // Then check records
        []; // Default empty array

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

      setReturnUserOptions(mappedOptions);
    } catch (e) {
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

  // ========================================================================
  // EFFECT HOOKS - COMPONENT LIFECYCLE
  // ========================================================================

  /**
   * @effect Close form on quarters type change
   * @description Closes the form when quarters type changes
   *
   * @dependencies [quartersType]
   * @trigger When quartersType changes
   *
   * @algorithm
   * 1. Check if quartersType changes
   * 2. Close the form by setting isFormOpen to false
   * 3. Reset the form
   */
  useEffect(() => {
    // Close form when quarters type changes
    if (isFormOpen) {
      setIsFormOpen(false);
      resetForm();
    }
  }, [quartersType]);

  /**
   * @effect Form Reset on Close
   * @description Resets form state when form is closed
   *
   * @dependencies [isFormOpen]
   * @trigger When isFormOpen changes to false
   *
   * @algorithm
   * 1. Check if form is closed (isFormOpen === false)
   * 2. Call resetForm() to clear all form fields
   * 3. Reset editing state and index
   */
  useEffect(() => {
    if (!isFormOpen) {
      resetForm();
    }
  }, [isFormOpen]);
  /**
   * @effect Initial Data Fetching
   * @description Fetches initial dropdown data and loads draft if available
   *
   * @dependencies [] (runs once on mount)
   * @trigger Component mount
   *
   * @algorithm
   * 1. Fetch all dropdown data in parallel (quarters type, status, categories, floors)
   * 2. Check for taskId in location state (from inbox navigation)
   * 3. If taskId exists, load draft data with delay for state updates
   * 4. Handle errors and cleanup
   */
  // useEffect(() => {
  //   // Async function to fetch all initial data
  //   const fetchInitialData = async () => {
  //     try {
  //       // Fetch all dropdown data concurrently
  //       await Promise.allSettled([
  //         fetchQuatersType(), // Quarters types
  //         fetchQuartersStatus(), // Quarters status options
  //         fetchCategoryType(), // Quarter categories
  //         fetchFloor(), // Floor options
  //         fetchYesNo(),
  //       ]);

  //       // Check if coming from inbox with draft data
  //       if (location.state?.taskId) {
  //         // Delay to ensure state updates complete
  //         setTimeout(() => {
  //           setTaskId(location.state.taskId); // Set task ID
  //           fetchDraftData(); // Load draft data
  //         }, 10); // 1 second delay
  //       } else {
  //         // Close any open loading dialogs
  //         Swal.close();
  //       }
  //     } catch (error) {
  //       // Close loading dialogs on error
  //       Swal.close();
  //     }
  //   };

  //   // Execute initial data fetching
  //   fetchInitialData();
  // }, []); // Empty dependency array - runs once on mount
  useEffect(() => {
    // Fetch all initial data
    const fetchInitialData = async () => {
      // Show loading indicator

      try {
        // Fetch all dropdown data first - IMPORTANT: Wait for these to complete
        await Promise.allSettled([
          fetchQuatersType(),
          fetchCategoryType(),
          fetchQuartersNumber(),
          fetchQuartersStatus(),
          fetchFloor(),
          fetchYesNo(),
          fetchCampus(),
        ]);

        // Check if we're coming from inbox (draft data)
        if (location.state?.taskId) {
          // Wait for state to update completely
          setTimeout(() => {
            // Fetch draft data
            fetchDraftData();
          }, 10); // Increased timeout to ensure state updates
        } else {
          Swal.close();
        }
      } catch (error) {
        Swal.close();
      }
    };

    fetchInitialData();
  }, []);
  /**
   * @effect Draft Loading Completion
   * @description Handles post-draft loading operations
   *
   * @dependencies [isDraftLoading, draftData]
   * @trigger When draft loading completes and data is available
   *
   * @algorithm
   * 1. Check if draft loading is complete and data exists
   * 2. Close any open loading dialogs
   * 3. Show success notification
   */
  useEffect(() => {
    if (!isDraftLoading && draftData) {
      // Close any open loading dialogs
      Swal.close();

      // Show success message
      Swal.fire({
        icon: "success",
        title: "Draft Loaded Successfully",
        text: "All draft data has been loaded",
        timer: 1500,
        showConfirmButton: false,
      });
    }
  }, [isDraftLoading, draftData]);

  /**
   * @effect Table Data Loading
   * @description Fetches table data when shouldLoadTableData flag is true
   *
   * @dependencies [shouldLoadTableData]
   * @trigger When shouldLoadTableData changes to true
   *
   * @algorithm
   * 1. Check if shouldLoadTableData is true
   * 2. Call fetchTableDataFromAPI()
   * 3. Reset flag after loading
   */
  useEffect(() => {
    if (shouldLoadTableData) {
      fetchTableDataFromAPI(form.campus); // Pass campus ID from form
    }
  }, [shouldLoadTableData, form.campus]); // Add form.campus as dependency

  /**
   * @effect Building Numbers Fetching
   * @description Fetches building numbers when quarter category is selected
   *
   * @dependencies [selectedQuarterCategory]
   * @trigger When selectedQuarterCategory changes
   *
   * @algorithm
   * 1. If category selected, fetch building numbers for that category
   * 2. If no category selected, clear building numbers and disable selection
   * 3. Handle loading states and errors
   */
  useEffect(() => {
    if (selectedQuarterCategory) {
      fetchBuildingNumber([selectedQuarterCategory]);
    } else {
      // Clear building numbers when no category selected
      setBuildingNumbers([]);
      setSelectedBuildingNumbers([]);
      setIsBuildingEnabled(false);
    }
  }, [selectedQuarterCategory]);

  /**
   * @effect Quarter Numbers Fetching
   * @description Fetches quarter numbers when category or building selection changes
   *
   * @dependencies [selectedQuarterCategory, selectedBuildingNumbers]
   * @trigger When either category or building selection changes
   *
   * @algorithm
   * 1. If category or building selected, fetch quarter numbers
   * 2. If no selection, clear quarter numbers and disable selection
   * 3. Handle loading states and errors
   */
  useEffect(() => {
    if (selectedQuarterCategory || selectedBuildingNumbers.length > 0) {
      fetchQuartersNumber(
        selectedQuarterCategory ? [selectedQuarterCategory] : [],
        selectedBuildingNumbers,
      );
    } else {
      // Clear quarter numbers when no selection
      setQuartersNumber([]);
      setSelectedQuartersNumber([]);
      setIsQuartersEnabled(false);
    }
  }, [selectedQuarterCategory, selectedBuildingNumbers]);

  // ========================================================================
  // FORM UTILITY FUNCTIONS
  // ========================================================================

  /**
   * @function resetForm
   * @description Resets the form to its initial empty state
   *
   * @side-effects
   * - Clears all form fields
   * - Resets editing state to false
   * - Clears editing index
   *
   * @usage Called when form is cancelled or closed
   */
  const resetForm = () => {
    // Reset all form fields to empty strings
    setForm({
      isServantQuarters: "",
      servantQuartersNo: "",
      address: "",
      effectiveFrom: "",
      garageCharges: "",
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
    });

    // Reset editing state
    setIsEditing(false);
    setEditingIndex(null);
  };

  // Replace your current handleDateChange with this:
  const handleDateChange = (e) => {
    const { name, value } = e.target;

    // Store the raw date value (not formatted) in state
    const updatedForm = { ...form, [name]: value };
    setForm(updatedForm);
  };

  /**
   * @function handleFormChange
   * @async
   * @description Handles changes to form input fields with real-time validation
   *
   * @param {Event} e - Input change event
   *
   * @algorithm
   * 1. Extract field name and value from event
   * 2. Validate numeric fields (plinth_area, fees, charges, deposits)
   * 3. Show error for invalid numeric input
   * 4. Update form state with new value
   * 5. Trigger real-time validation for key fields (category, building, quarter)
   *
   * @validation
   * - Numeric fields: Must be valid numbers, non-negative, max 2 decimals
   * - Real-time validation: Checks against database for duplicate quarters
   */

  const role = Cookies.get("selectedRole") || "";
  console.log("Role:", role);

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
            setForm((prev) => ({
              ...prev,
              campus: matchedCampus.value, // "1"
              campusCode: matchedCampus.campusCode,
              campusName: matchedCampus.campusName,
            }));

            console.log("Auto selected campusId:", matchedCampus.value);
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
    if (form?.campus) {
      console.log("Calling category API with:", form.campus);
      fetchCategoryType(form.campus);
    }
  }, [form.campus]);
  /**
   * @function fetchCategoryType
   * @async
   * @description Fetches quarter category options from API
   *
   * @algorithm
   * 1. Set loading state to true
   * 2. Retrieve authentication tokens
   * 3. Construct and encrypt payload
   * 4. Make API call to get category dropdown
   * 5. Decrypt and parse response
   * 6. Format options with Category and Id
   * 7. Store in sessionStorage for debugging
   * 8. Update state with results
   *
   * @api-endpoint POST /Quarter_Category_Dropdown
   * @api-params {Object} payload
   * - token: "HRFGVJISOVp1fncC"
   * - session_id: from cookies
   */

  const fetchCategoryType = async (campusId) => {
    if (!campusId) {
      console.warn("CampusId missing. API not called.");
      return; // ⛔ stop here if campusId not available
    }

    try {
      setLoadingCategories(true);

      const jwtToken = Cookies.get("HRToken");
      const session_id = Cookies.get("session_id");

      if (!jwtToken || !session_id) {
        throw new Error("Authentication required");
      }

      const payloadToEncrypt = {
        token: "HRFGVJISOVp1fncC",
        session_id: session_id,
        campus_id: parseInt(campusId), // ✅ ensure this is defined
      };

      console.log("Sending CampusId:", campusId); // 🔍 Debug

      const encryptedPayload = await encryptPayloadForGo(payloadToEncrypt);

      const response = await fetch(
        "https://wftest1.iitm.ac.in:2000/Quarter_Category_Dropdown",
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
        throw new Error(`HTTP Error: ${response.status}`);
      }

      const responseData = await response.json();
      const decryptedData = await decryptData(responseData.Data);

      if (
        decryptedData &&
        decryptedData.status === 200 &&
        Array.isArray(decryptedData?.data?.records)
      ) {
        const categoryOptions = decryptedData.data.records.map((item) => ({
          Category: item.name,
          Id: item.id,
          value: item.name,
          label: item.name,
        }));

        setQuarterCategoryList(categoryOptions);
      } else {
        setQuarterCategoryList([]);
      }
    } catch (error) {
      console.error("Category API Error:", error);
      setQuarterCategoryList([]);
    } finally {
      setLoadingCategories(false);
    }
  };

  const handleFormChange = async (e) => {
    const { name, value } = e.target;

    // Update form state with new value
    const updatedForm = { ...form, [name]: value };
    setForm(updatedForm);

    // Clear any existing validation timeout
    if (validationTimeout) {
      clearTimeout(validationTimeout);
    }

    // Real-time validation when all three key fields are filled (for New quarters only)
    if (
      quartersType === "New" &&
      (name === "quarters_category" ||
        name === "building_number" ||
        name === "quarters_number")
    ) {
      // Extract key fields for validation
      const { quarters_category, building_number, quarters_number } =
        updatedForm;

      // If all key fields are filled, schedule validation
      if (quarters_category && building_number && quarters_number) {
        const timeoutId = setTimeout(async () => {
          try {
            // STEP 1: First validate category
            const categoryValidation =
              await validateCategoryAPI(quarters_category);
            console.log("category validation: ", categoryValidation);
            if (!categoryValidation.exists) {
              Swal.close();
              Swal.fire({
                icon: "warning",
                title: "Invalid Category",
                html: `
              <div style="text-align: left;">
                <p style="color: #ed6c02; font-weight: bold;">⚠️ Category Not Found</p>
                <div style="background: #fff4e5; padding: 15px; border-radius: 6px; margin: 10px 0; border-left: 4px solid #ed6c02;">
                  <p><strong>Category:</strong> <span style="color: #ed6c02">${quarters_category}</span></p>
                  <p style="margin-top: 10px; font-size: 14px;">
                    This category does not exist in the database. Please check the category name.
                  </p>
                </div>
              </div>
            `,
                timer: 4000,
                showConfirmButton: false,
              });
              return; // Stop here if category doesn't exist
            }

            // STEP 2: If category exists, validate building
            const buildingValidation = await validateBuildingAPI(
              categoryValidation.data,
              building_number,
            );
            console.log("building validation: ", buildingValidation);
            if (!buildingValidation.exists) {
              Swal.close();
              Swal.fire({
                icon: "warning",
                title: "Invalid Building",
                html: `
              <div style="text-align: left;">
                <p style="color: #ed6c02; font-weight: bold;">⚠️ Building Not Found</p>
                <div style="background: #fff4e5; padding: 15px; border-radius: 6px; margin: 10px 0; border-left: 4px solid #ed6c02;">
                  <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
                    <div><strong>Category:</strong> ${quarters_category}</div>
                    <div><strong>Building:</strong> <span style="color: #ed6c02">${building_number}</span></div>
                  </div>
                  <p style="margin-top: 10px; font-size: 14px;">
                    This building number does not exist for the selected category.
                  </p>
                </div>
              </div>
            `,
                timer: 4000,
                showConfirmButton: false,
              });
              return; // Stop here if building doesn't exist
            }

            // STEP 3: If both exist, validate quarter combination
            const quarterValidation = await validateQuarterAPI(
              categoryValidation.data,
              buildingValidation.data,
              quarters_number,
            );
            console.log("quartersno validation: ", quarterValidation);
            // Close any open notifications
            Swal.close();

            if (quarterValidation.exists) {
              // Combination already exists - show error
              Swal.fire({
                icon: "error",
                title: "Already Exists!",
                html: `
              <div style="text-align: left;">
                <p style="color: #d32f2f; font-weight: bold;">❌ This Combination Already Exists</p>
                <div style="background: #ffebee; padding: 15px; border-radius: 6px; margin: 15px 0; border-left: 4px solid #d32f2f;">
                  <p style="font-weight: bold; margin-bottom: 10px;">Found in Database:</p>
                  <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
                    <div><strong>Category:</strong> <span style="color: #d32f2f">${quarters_category}</span></div>
                    <div><strong>Building:</strong> <span style="color: #d32f2f">${building_number}</span></div>
                    <div><strong>Quarter:</strong> <span style="color: #d32f2f">${quarters_number}</span></div>
                  </div>
                  
                </div>
                <p style="color: #666; font-size: 14px;">
                  This exact combination already exists in the database. You cannot add it again.
                </p>
              </div>
            `,
                timer: 5000,
                showConfirmButton: false,
              });
            } else {
              // All validations passed - show success
              Swal.fire({
                icon: "success",
                title: "Available!",
                html: `
              <div style="text-align: left;">
                <p style="color: #2e7d32; font-weight: bold;">✓ Combination Available</p>
                <div style="background: #e8f5e9; padding: 15px; border-radius: 6px; margin: 15px 0; border-left: 4px solid #2e7d32;">
                  <p style="font-weight: bold; margin-bottom: 10px;">Valid Combination:</p>
                  <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
                    <div><strong>Category:</strong> <span style="color: #2e7d32">${quarters_category}</span></div>
                    <div><strong>Building:</strong> <span style="color: #2e7d32">${building_number}</span></div>
                    <div><strong>Quarter:</strong> <span style="color: #2e7d32">${quarters_number}</span></div>
                  </div>
                </div>
                <p style="color: #666; font-size: 14px;">
                  This combination is available and can be added to the database.
                </p>
              </div>
            `,
                timer: 4000,
                showConfirmButton: false,
              });
            }
          } catch (error) {
            // Handle validation errors
            Swal.close();
            Swal.fire({
              icon: "error",
              title: "Validation Error",
              text: "Error checking database. Please try again.",
              timer: 2000,
              showConfirmButton: false,
            });
          }
        }, 1000); // 1 second delay for user input completion

        setValidationTimeout(timeoutId);
      }
    }
  };
  /**
   * @function validateNumericField
   * @description Validates a single numeric field value
   *
   * @param {string} fieldName - Name of the field being validated
   * @param {string} value - Field value to validate
   *
   * @returns {string|null} Error message if invalid, null if valid
   *
   * @validation-rules
   * 1. Can be empty (optional field)
   * 2. Must be valid number format (digits, optional decimal point)
   * 3. Cannot be negative
   * 4. Maximum 2 decimal places
   * 5. No scientific notation
   * 6. No multiple decimal points
   * 7. No invalid characters
   *
   * @example
   * validateNumericField("plinth_area", "1200.50") // returns null (valid)
   * validateNumericField("license_fees", "-100")   // returns "LICENSE FEES cannot be negative"
   */
  const validateNumericField = (fieldName, value) => {
    // Allow empty values (optional fields)
    if (value === "" || value === null || value === undefined) {
      return null;
    }

    const strValue = value.toString().trim();

    // Rule 1: Must be valid number format
    const isValidNumber = /^-?\d*\.?\d+$/.test(strValue);
    if (!isValidNumber) {
      return `${fieldName
        .replace("_", " ")
        .toUpperCase()} must be a valid number`;
    }

    // Rule 2: Must be a real number (not NaN)
    const numValue = parseFloat(strValue);
    if (isNaN(numValue)) {
      return `${fieldName
        .replace("_", " ")
        .toUpperCase()} is not a valid number`;
    }

    // Rule 3: Cannot be negative
    if (numValue < 0) {
      return `${fieldName.replace("_", " ").toUpperCase()} cannot be negative`;
    }

    // Rule 4: Max 2 decimal places
    if (strValue.includes(".")) {
      const decimalParts = strValue.split(".");
      if (decimalParts[1].length > 2) {
        return `${fieldName
          .replace("_", " ")
          .toUpperCase()} can have maximum 2 decimal places`;
      }
    }

    // Rule 5: No scientific notation
    if (strValue.includes("e") || strValue.includes("E")) {
      return `${fieldName
        .replace("_", " ")
        .toUpperCase()} cannot be in scientific notation`;
    }

    // Rule 6: No multiple decimal points
    const decimalCount = (strValue.match(/\./g) || []).length;
    if (decimalCount > 1) {
      return `${fieldName
        .replace("_", " ")
        .toUpperCase()} cannot have multiple decimal points`;
    }

    // Rule 7: No invalid characters
    const invalidChars = /[^0-9.-]/;
    if (invalidChars.test(strValue)) {
      return `${fieldName
        .replace("_", " ")
        .toUpperCase()} contains invalid characters`;
    }

    return null; // No error - field is valid
  };

  /**
   * @constant {Object} numericInputProps
   * @description Standard input properties for numeric fields
   * @type {Object}
   * @property {string} type - Input type (number)
   * @property {string} step - Increment step (0.01 for decimal values)
   * @property {string} min - Minimum value (0)
   * @property {string} inputMode - Keyboard mode (decimal)
   * @property {string} pattern - Input pattern regex
   * @property {Function} onInput - Real-time validation handler
   */
  const numericInputProps = {
    type: "number",
    step: "0.01", // Allow decimal values with 2 decimal places
    min: "0", // Minimum value is 0 (no negative numbers)
    inputMode: "decimal", // Show decimal keyboard on mobile
    pattern: "[0-9]*[.,]?[0-9]*", // Pattern for validation
    onInput: (e) => {
      // Real-time input validation
      const value = e.target.value;
      if (!/^[0-9]*[.,]?[0-9]*$/.test(value)) {
        // Remove invalid characters
        e.target.value = value.slice(0, -1);
      }
    },
  };

  /**
   * @function handleDropdownChange
   * @description Handles changes to dropdown/select fields
   *
   * @param {string} fieldName - Name of the form field
   * @param {Object} selected - Selected option object
   *
   * @side-effects
   * - Updates form state with selected value
   * - Preserves other form field values
   */
  const handleDropdownChange = (fieldName, selected) => {
    const value = selected?.value || ""; // Extract value or use empty string
    setForm({
      ...form, // Spread existing form values
      [fieldName]: value, // Update specific field
    });
  };

  // ========================================================================
  // API DATA FETCHING FUNCTIONS
  // ========================================================================

  /**
   * @function fetchQuatersType
   * @async
   * @description Fetches quarters type options from API (Type combo values)
   *
   * @algorithm
   * 1. Set loading state to true
   * 2. Retrieve authentication tokens from cookies
   * 3. Construct and encrypt payload
   * 4. Make API call to get quarters type combo values
   * 5. Decrypt and parse response
   * 6. Filter active items and format for dropdown
   * 7. Update state with results
   * 8. Handle errors gracefully
   *
   * @api-endpoint POST /ComboValueMaster
   * @api-params {Object} payload
   * - token: "HRFGVJISOVp1fncC"
   * - session_id: from cookies
   * - comboname: "Type"
   */
  const fetchQuatersType = async () => {
    try {
      setLoadingQuartersType(true); // Start loading

      // Get authentication tokens
      const jwtToken = Cookies.get("HRToken");
      const session_id = Cookies.get("session_id");

      // Validate authentication
      if (!jwtToken || !session_id) {
        throw new Error("Authentication required");
      }

      // Construct payload for encryption
      const payloadToEncrypt = {
        token: "HRFGVJISOVp1fncC", // Static API token
        session_id: session_id, // User session ID
        comboname: "Type", // Requesting Type combo values
      };

      // Encrypt payload for secure transmission
      const encryptedPayload = await encryptPayloadForGo(payloadToEncrypt);
      const requestBody = { Data: encryptedPayload };

      // Make API request
      const response = await fetch(`${Host}/ComboValueMaster`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`, // Bearer token authentication
        },
        body: JSON.stringify(requestBody),
      });

      // Check HTTP response status
      if (!response.ok) {
        throw new Error(`HTTP Error: ${response.status}`);
      }

      // Parse response
      const responseData = await response.json();
      const encryptedData = responseData.Data;

      // Decrypt response data
      const decryptedData = await decryptData(encryptedData);

      // Validate response status
      if (decryptedData.Status !== 200) {
        throw new Error(decryptedData.message || "Failed to fetch data");
      }

      // Process and format data for dropdown
      if (Array.isArray(decryptedData.Data)) {
        const quartersTypeOptions = decryptedData.Data.filter(
          (item) => item.isactive === "1",
        ).map((item) => ({
          quarterstype: item.combovalue,
          value: item.combovalue,
          id: item.id,
        }));

        setQuatersTypeList(quartersTypeOptions); // Update state
      } else {
        throw new Error("Invalid data format received");
      }
    } catch (err) {
      // Handle errors gracefully
      setQuatersTypeList([]); // Clear list on error
    } finally {
      setLoadingQuartersType(false); // End loading
    }
  };
  const fetchYesNo = async () => {
    try {
      setLoading(true); // Use proper loading state

      const jwtToken = Cookies.get("HRToken");
      const session_id = Cookies.get("session_id");

      if (!jwtToken || !session_id) {
        throw new Error("Authentication required");
      }

      const payloadToEncrypt = {
        token: "HRFGVJISOVp1fncC",
        session_id: session_id,
        comboname: "YesNo",
      };

      const encryptedPayload = await encryptPayloadForGo(payloadToEncrypt);
      const requestBody = { Data: encryptedPayload };

      const response = await fetch(`${HostName}/ComboValueMaster`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        throw new Error(`HTTP Error: ${response.status}`);
      }

      const responseData = await response.json();
      const encryptedData = responseData.Data;
      const decryptedData = await decryptData(encryptedData);

      if (decryptedData.Status !== 200) {
        throw new Error(decryptedData.message || "Failed to fetch data");
      }

      if (Array.isArray(decryptedData.Data)) {
        const yesNoOptions = decryptedData.Data.filter(
          (item) => item.isactive === "1",
        )
          .sort((a, b) => Number(a.displayseq) - Number(b.displayseq))
          .map((item) => ({
            label: item.combovalue,
            value: item.combovalue,
          }));

        setYesNo(yesNoOptions);
      } else {
        throw new Error("Invalid data format received");
      }
    } catch (err) {
      console.error("Error fetching YesNo options:", err);
      setYesNo([]);
    } finally {
      setLoading(false); // End loading
    }
  };
  useEffect(() => {
    fetchYesNo();
  }, []);

  /**
   * @function fetchQuartersStatus
   * @async
   * @description Fetches quarters status options from API
   *
   * @algorithm
   * 1. Set loading state to true
   * 2. Retrieve authentication tokens
   * 3. Construct and encrypt payload with section_id
   * 4. Make API call to get status dropdown values
   * 5. Decrypt and parse response
   * 6. Format options for dropdown
   * 7. Update state with results
   *
   * @api-endpoint POST /quartersmaster_status_dropdown
   * @api-params {Object} payload
   * - token: "HRFGVJISOVp1fncC"
   * - P_id: session_id
   * - section_id: 13 (quarters master section)
   * - status: 1 (active status)
   */
  const fetchQuartersStatus = async () => {
    try {
      setLoadingStatus(true); // Start loading

      // Get authentication tokens
      const jwtToken = Cookies.get("HRToken");
      const session_id = Cookies.get("session_id");

      // Validate authentication
      if (!jwtToken || !session_id) {
        throw new Error("Authentication required");
      }

      // Construct payload
      const payloadToEncrypt = {
        token: "HRFGVJISOVp1fncC",
        P_id: session_id, // Process ID (session ID)
        section_id: 13, // Quarters master section
        status: 1, // Active status
      };

      // Encrypt payload
      const encryptedPayload = await encryptPayloadForGo(payloadToEncrypt);
      const requestBody = { Data: encryptedPayload };

      // Make API request
      const response = await fetch(
        `${HostName}/quartersmaster_status_dropdown`,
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

      // Process response data (handle different response structures)
      let statusOptions = [];

      if (
        decryptedData?.data?.records &&
        Array.isArray(decryptedData.data.records)
      ) {
        statusOptions = decryptedData.data.records.map((item) => ({
          value: item.name, // Status value
          label: item.name, // Display label
        }));
      } else if (
        decryptedData?.records &&
        Array.isArray(decryptedData.records)
      ) {
        statusOptions = decryptedData.records.map((item) => ({
          value: item.name,
          label: item.name,
        }));
      }

      setQuartersStatusOptions(statusOptions); // Update state
    } catch (err) {
      setQuartersStatusOptions([]); // Clear on error
    } finally {
      setLoadingStatus(false); // End loading
    }
  };

  /**
   * @function fetchCategoryType
   * @async
   * @description Fetches quarter category options from API
   *
   * @algorithm
   * 1. Set loading state to true
   * 2. Retrieve authentication tokens
   * 3. Construct and encrypt payload
   * 4. Make API call to get category dropdown
   * 5. Decrypt and parse response
   * 6. Format options with Category and Id
   * 7. Store in sessionStorage for debugging
   * 8. Update state with results
   *
   * @api-endpoint POST /Quarter_Category_Dropdown
   * @api-params {Object} payload
   * - token: "HRFGVJISOVp1fncC"
   * - session_id: from cookies
   */

  /**
   * @function fetchBuildingNumber
   * @async
   * @description Fetches building numbers for selected quarter categories
   *
   * @param {Array} selectedCategories - Array of selected category objects
   * @param {Object} [record] - Optional record object for draft loading
   *
   * @algorithm
   * 1. Set loading state to true
   * 2. Retrieve authentication tokens
   * 3. Extract category IDs from selected categories
   * 4. Construct and encrypt payload with category IDs
   * 5. Make API call to get building numbers
   * 6. Decrypt and parse response
   * 7. Format building options with ID and number
   * 8. Enable building selection
   * 9. Update state with results
   *
   * @api-endpoint POST /Quarter_building_master
   * @api-params {Object} payload
   * - token: "HRFGVJISOVp1fncC"
   * - session_id: from cookies
   * - quarter_category_ids: comma-separated category IDs
   */
  // const fetchBuildingNumber = async (selectedCategories, record) => {
  //   try {
  //     setLoadingBuildings(true); // Start loading

  //     // Get authentication tokens
  //     const jwtToken = Cookies.get("HRToken");
  //     const session_id = Cookies.get("session_id");

  //     // Validate authentication
  //     if (!jwtToken || !session_id) {
  //       throw new Error("Authentication required");
  //     }

  //     // Extract category IDs from selected categories
  //     const categoryIdsString = selectedCategories
  //       .map((item) => item.Id) // Get ID from each category
  //       .join(","); // Join with commas

  //     // Construct payload
  //     const payloadToEncrypt = {
  //       token: "HRFGVJISOVp1fncC",
  //       session_id,
  //       quarter_category_ids: categoryIdsString || record?.category_id, // Use record data if provided
  //     };

  //     // Encrypt payload
  //     const encryptedPayload = await encryptPayloadForGo(payloadToEncrypt);

  //     // Make API request
  //     const response = await fetch(
  //       `${HostName}/Quarter_building_master`,
  //       {
  //         method: "POST",
  //         headers: {
  //           "Content-Type": "application/json",
  //           Authorization: `Bearer ${jwtToken}`,
  //         },
  //         body: JSON.stringify({ Data: encryptedPayload }),
  //       }
  //     );

  //     // Check response status
  //     if (!response.ok) {
  //       throw new Error(`HTTP Error: ${response.status}`);
  //     }

  //     // Parse response
  //     const { Data } = await response.json();
  //     const decryptedData = await decryptData(Data);

  //     // Process response data
  //     if (Array.isArray(decryptedData?.data?.records)) {
  //       const uniqueBuildings = decryptedData.data.records.map((item) => ({
  //         building_id: item.Building_ID, // Building ID
  //         building_number: item.Building_Number, // Building number/name
  //         label: item.Building_Number, // Display label
  //         value: item.Building_ID, // Value for selection
  //       }));

  //       setBuildingNumbers(uniqueBuildings); // Update state
  //       setIsBuildingEnabled(true); // Enable building selection
  //     } else {
  //       setBuildingNumbers([]); // Clear on invalid response
  //       setIsBuildingEnabled(true); // Still enable (but empty)
  //     }
  //   } catch (error) {
  //     setBuildingNumbers([]); // Clear on error
  //     setIsBuildingEnabled(true); // Enable with empty list
  //   } finally {
  //     setLoadingBuildings(false); // End loading
  //   }
  // };
  const fetchBuildingNumber = async (selectedCategories, record) => {
    try {
      setLoadingBuildings(true);

      const jwtToken = Cookies.get("HRToken");
      const session_id = Cookies.get("session_id");

      if (!jwtToken || !session_id) {
        throw new Error("Authentication required");
      }

      // Handle both array of category objects and string category name
      let categoryIdsString = "";

      if (Array.isArray(selectedCategories) && selectedCategories.length > 0) {
        // If it's an array of category objects
        if (selectedCategories[0] && selectedCategories[0].Id) {
          categoryIdsString = selectedCategories
            .map((item) => item.Id)
            .join(",");
        } else if (typeof selectedCategories[0] === "string") {
          // If it's a string (category name from draft), find the ID
          const categoryName = selectedCategories[0];
          const foundCategory = quarterCategoryList.find(
            (cat) => cat.Category === categoryName,
          );
          if (foundCategory?.Id) {
            categoryIdsString = foundCategory.Id.toString();
          }
        }
      } else if (record?.category_id) {
        // If record has category_id
        categoryIdsString = record.category_id.toString();
      } else if (typeof selectedQuarterCategory === "string") {
        // If quarter category is stored as string in state
        const foundCategory = quarterCategoryList.find(
          (cat) => cat.Category === selectedQuarterCategory,
        );
        if (foundCategory?.Id) {
          categoryIdsString = foundCategory.Id.toString();
        }
      }

      // Don't proceed if no category IDs found
      if (!categoryIdsString) {
        console.warn("No category IDs found for building fetch");
        setBuildingNumbers([]);
        setIsBuildingEnabled(true);
        return;
      }

      const payloadToEncrypt = {
        token: "HRFGVJISOVp1fncC",
        session_id,
        quarter_category_ids: categoryIdsString,
      };

      const encryptedPayload = await encryptPayloadForGo(payloadToEncrypt);

      const response = await fetch(`${HostName}/Quarter_building_master`, {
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

      const { Data } = await response.json();
      const decryptedData = await decryptData(Data);

      if (Array.isArray(decryptedData?.data?.records)) {
        const uniqueBuildings = decryptedData.data.records.map((item) => ({
          building_id: item.Building_ID,
          building_number: item.Building_Number,
          label: item.Building_Number,
          value: item.Building_ID,
        }));

        setBuildingNumbers(uniqueBuildings);
        setIsBuildingEnabled(true);
      } else {
        setBuildingNumbers([]);
        setIsBuildingEnabled(true);
      }
    } catch (error) {
      console.error("Error fetching building numbers:", error);
      setBuildingNumbers([]);
      setIsBuildingEnabled(true);
    } finally {
      setLoadingBuildings(false);
    }
  };
  /**
   * @function fetchQuartersNumber
   * @async
   * @description Fetches quarter numbers for selected category and building
   *
   * @param {Array} [categoryIds] - Array of category objects
   * @param {Array} [buildingItems] - Array of building objects
   * @param {Object} [record] - Optional record object for draft loading
   *
   * @algorithm
   * 1. Reset quarter number state
   * 2. Validate input parameters
   * 3. Extract category ID and building IDs
   * 4. Construct and encrypt payload
   * 5. Make API call to get quarter numbers
   * 6. Decrypt and parse response
   * 7. Format quarter options with ID and number
   * 8. Enable quarter selection
   * 9. Update state with results
   *
   * @api-endpoint POST /Estate_quarters_number
   * @api-params {Object} payload
   * - token: "HRFGVJISOVp1fncC"
   * - P_id: session_id
   * - category_id: category ID
   * - building_ids: comma-separated building IDs
   */
  const fetchQuartersNumber = async (
    categoryIds = [],
    buildingItems = [],
    record = null,
  ) => {
    try {
      // Reset state
      // setQuartersNumber([]);
      // setSelectedQuartersNumber([]);
      // setIsQuartersEnabled(false);

      // Validate input - need at least some data to fetch
      if (categoryIds.length === 0 && buildingItems.length === 0 && !record) {
        return; // Nothing to fetch
      }

      let categoryId = null;
      let buildingIdsString = "";

      // Handle record data (from draft) vs state data
      if (record) {
        // Use data from record
        categoryId = record.category_id || null;

        if (record.building_id) {
          buildingIdsString = record.building_id.toString();
        }
      } else {
        // Use data from state selections
        categoryId = categoryIds?.[0]?.Id || null;

        buildingIdsString = buildingItems
          .map((item) => item.building_id)
          .filter(Boolean) // Remove null/undefined
          .join(","); // Join with commas
      }

      // Check if we have required data
      if (!categoryId && !buildingIdsString) {
        return; // Cannot fetch without data
      }

      // Get authentication tokens
      const jwtToken = Cookies.get("HRToken");
      const session_id = Cookies.get("session_id");

      if (!jwtToken || !session_id) {
        throw new Error("Authentication required");
      }

      // Construct payload
      const payloadToEncrypt = {
        token: "HRFGVJISOVp1fncC",
        P_id: session_id,
        category_id: categoryId,
        building_ids: buildingIdsString,
      };

      // Encrypt payload
      const encryptedPayload = await encryptPayloadForGo(payloadToEncrypt);

      // Make API request
      const response = await fetch(`${HostName}/Estate_quarters_number`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ Data: encryptedPayload }),
      });

      // Check response status
      if (!response.ok) {
        throw new Error(`HTTP Error: ${response.status}`);
      }

      // Parse response
      const { Data } = await response.json();
      const decryptedData = await decryptData(Data);

      // Process response data
      const records = decryptedData?.data?.records || [];

      if (Array.isArray(records)) {
        const quartersOptions = records.map((item) => ({
          quarters_id: item.Quarters_Id, // Quarter ID
          quarter_number: item.Quarters_Number, // Quarter number
          label: item.Quarters_Number, // Display label
          value: item.Quarters_Id, // Value for selection
        }));

        setQuartersNumber(quartersOptions); // Update state
        setIsQuartersEnabled(true); // Enable quarter selection
      } else {
        setQuartersNumber([]); // Clear on invalid response
        setIsQuartersEnabled(true); // Enable with empty list
      }
    } catch (error) {
      // Show error notification

      setIsQuartersEnabled(true); // Enable selection despite error
    }
  };

  /**
   * @function fetchFloor
   * @async
   * @description Fetches floor options from API
   *
   * @algorithm
   * 1. Set loading state to true
   * 2. Retrieve authentication tokens
   * 3. Construct and encrypt payload
   * 4. Make API call to get floor dropdown
   * 5. Decrypt and parse response
   * 6. Format floor options with name and number
   * 7. Store in sessionStorage for debugging
   * 8. Update state with results
   *
   * @api-endpoint POST /qmesfloordropdown
   * @api-params {Object} payload
   * - token: "HRFGVJISOVp1fncC"
   * - session_id: from cookies
   */
  const fetchFloor = async () => {
    try {
      setLoadingFloor(true); // Start loading

      // Get authentication tokens
      const jwtToken = Cookies.get("HRToken");
      const session_id = Cookies.get("session_id");

      // Validate authentication
      if (!jwtToken || !session_id) {
        throw new Error("Authentication required");
      }

      // Construct payload
      const payloadToEncrypt = {
        token: "HRFGVJISOVp1fncC",
        session_id: session_id,
      };

      // Encrypt payload
      const encryptedPayload = await encryptPayloadForGo(payloadToEncrypt);
      const requestBody = { Data: encryptedPayload };

      // Make API request
      const response = await fetch(`${HostName}/qmesfloordropdown`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify(requestBody),
      });

      // Check response status
      if (!response.ok) {
        throw new Error(`HTTP Error: ${response.status}`);
      }

      // Parse response
      const responseData = await response.json();
      const encryptedData = responseData.Data;

      // Decrypt response
      const decryptedData = await decryptData(encryptedData);

      // Process response data
      if (
        decryptedData &&
        decryptedData.status === 200 &&
        Array.isArray(decryptedData?.data?.records)
      ) {
        const floorOptions = decryptedData.data.records.map((item) => ({
          floor_name: item.floor_name, // Floor name
          floor_number: item.floor_number, // Floor number
          id: item.id, // Floor ID
          value: item.floor_name, // For dropdown value
          label: item.floor_name, // For dropdown display
        }));

        setFloorList(floorOptions); // Update state

        // Store in sessionStorage for debugging
        sessionStorage.setItem("floor_options", JSON.stringify(floorOptions));
      } else {
        setFloorList([]); // Clear on invalid response
      }
    } catch (error) {
      setFloorList([]); // Clear on error
    } finally {
      setLoadingFloor(false); // End loading
    }
  };

  /**
   * @function fetchDraftData
   * @async
   * @description Fetches draft data from API using task ID
   *
   * @algorithm
   * 1. Set loading state to true
   * 2. Retrieve authentication tokens
   * 3. Construct and encrypt payload with task ID
   * 4. Make API call to fetch draft data
   * 5. Decrypt and parse response
   * 6. Process and populate form fields
   * 7. Load table rows from draft data
   * 8. Show success notification
   * 9. Handle errors gracefully
   *
   * @api-endpoint POST /quartersmaster_data_fetch_for_approval
   * @api-params {Object} payload
   * - token: "HRFGVJISOVp1fncC"
   * - P_id: session_id
   * - task_id: task ID from location state
   */
  const fetchDraftData = async () => {
    try {
      setIsDraftLoading(true);
      const jwtToken = Cookies.get("HRToken");
      const session_id = Cookies.get("session_id");

      if (!jwtToken || !session_id) throw new Error("Authentication required");

      const payloadToEncrypt = {
        token: "HRFGVJISOVp1fncC",
        P_id: session_id,
        task_id: initialTaskId,
      };

      const encryptedPayload = await encryptPayloadForGo(payloadToEncrypt);
      const response = await fetch(
        `${Host}/quartersmaster_data_fetch_for_approval`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${jwtToken}`,
          },
          body: JSON.stringify({ Data: encryptedPayload }),
        },
      );

      const responseData = await response.json();
      const decryptedData = await decryptData(responseData.Data);

      if (
        decryptedData?.status === 200 &&
        decryptedData?.data?.records?.length > 0
      ) {
        const firstRecord = decryptedData.data.records[0];

        // ✅ NEW: Store activity_seq_no and process_id in state
        setActivitySeqNo(firstRecord.activity_seq_no || "");
        setProcessId(firstRecord.process_id || "");

        setPriority(firstRecord.priority || "");
        // ✅ FIX 1: Set Quarters Type (matches SearchableSelect value)
        if (firstRecord.quarters_type) {
          setQuartersType(firstRecord.quarters_type);
        }

        // ✅ FIX 2: Set Category (Construct object so MultiSelect renders immediately)
        if (firstRecord.category_name) {
          const catObj = {
            Category: firstRecord.category_name,
            Id: firstRecord.category_id || 0,
            value: firstRecord.category_name,
            label: firstRecord.category_name,
          };
          setSelectedQuarterCategory(catObj);
        }

        // ✅ FIX 3: Set Building (Construct object for MultiSelect)
        if (firstRecord.building_name) {
          const bldgObj = {
            building_id: firstRecord.building_id || 0,
            building_number: firstRecord.building_name,
            label: firstRecord.building_name,
            value: firstRecord.building_id || firstRecord.building_name,
          };
          setSelectedBuildingNumbers([bldgObj]);
        }

        // ✅ FIX 4: Set Quarters Number (Use "quarters_number" to match API key)
        if (firstRecord.quarters_number) {
          const qtrObj = {
            quarters_id: firstRecord.quarters_id || 0,
            quarter_number: firstRecord.quarters_number,
            label: firstRecord.quarters_number,
            value: firstRecord.quarters_id || firstRecord.quarters_number,
          };
          setSelectedQuartersNumber([qtrObj]);
          setIsQuartersEnabled(true);
        }

        // Update Form State
        setForm({
          quarters_category: firstRecord.category_name || "",
          building_number: firstRecord.building_name || "",
          quarters_number: firstRecord.quarters_number || "",
          quarters_type: firstRecord.quarters_type || "",
          display_name: firstRecord.display_name || "",
          street: firstRecord.street || "",
          floor: firstRecord.floor_name || "",
          plinth_area: firstRecord.plinth_area?.toString() || "",
          license_fees: firstRecord.licence_fee?.toString() || "",
          service_charge: firstRecord.service_charge?.toString() || "",
          caution_deposit: firstRecord.caution_deposit?.toString() || "",
          swd_charge: firstRecord.swd_charge?.toString() || "",
          quarters_status: firstRecord.quarters_status || "",
          address: firstRecord.address || "",
          isServantQuarters: firstRecord.is_servant_quarters || "",
          servantQuartersNo: firstRecord.servant_quarters_no || "",
          address: firstRecord.address || "",
          effectiveFrom: formatDate(firstRecord.effective_from) || "",
          garageCharges: firstRecord.garage_charges || "",
          campus: firstRecord.campus_id || "",
        });

        // Map Table Rows
        const tableRowsData = decryptedData.data.records.map(
          (record, index) => ({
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

            quarters_id: record.QuartersMasterID || 0,
            building_id: record.building_id || 0,
            category_id: record.category_id || 0,
            floor_id: record.floor_id || 0,
            isServantQuarters: record.is_servant_quarters === 1 ? "Yes" : "No",
            servantQuartersNo: record.servant_quarters_no || "",
            address: record.address || "",
            effectiveFrom: formatDate(record.effective_from)
              ? formatDate(record.effective_from.split("T")[0])
              : "",
            garageCharges: record.garage_charges || "",
            task_id: record.task_id,
            reference_no: record.reference_no,
            campus: firstRecord.campus_code || "",
            _isDraft: true, // Flag for draft rows
            _source: "draft", // Source indicator
          }),
        );

        setTableRows(tableRowsData);
      }
    } catch (error) {
      console.error("Draft Fetch Error:", error);
    } finally {
      setIsDraftLoading(false);
    }
  };

  /**
   * @function fetchAllDropdownValues
   * @async
   * @description Fetches dropdown values for table cell editing
   *
   * @param {string} columnId - Column identifier
   * @param {string} source - Source type for dropdown
   *
   * @returns {Promise<Array<string>>} Array of dropdown values
   *
   * @algorithm
   * 1. Check column/source type
   * 2. For display_name: Return cached display name options
   * 3. For quarters_status: Return quarters status options
   * 4. For street: Return unique street values from table data
   * 5. For floor: Return floor names from API
   * 6. Return empty array for unsupported types
   */
  const fetchAllDropdownValues = async (columnId, source) => {
    try {
      console.log("🔍 yesno array:", yesno);
      console.log("🔍 yesno length:", yesno.length);
      // For display_name field
      if (columnId === "display_name" || source === "display_name") {
        // Return display names from fetched API options
        const values = displayNameOptions.map((option) => option.value);
        return values;
      }

      // For quarters_status field
      else if (columnId === "quarters_status" || source === "quarters_status") {
        const values = quartersStatusOptions.map((option) => option.value);
        console.log("Status: ", quartersStatusOptions);
        return values;
      }

      // For quarters_status field
      else if (
        columnId === "isServantQuarters" ||
        source === "isServantQuarters"
      ) {
        const values = yesno.map((option) => option.value);
        console.log("✅ Values to return:", values);
        return values;
      }

      // For street field
      else if (columnId === "campus" || source === "campus") {
        const campusValues = campusOptions.map((item) => item.label);
        console.log("✅ Campus to return:", campusValues);
        return campusValues;
      }

      // For floor field
      else if (columnId === "floor" || source === "floor") {
        // Return floor names from API
        const floorNames = floorList.map((item) => item.floor_name);
        return floorNames;
      }
      return []; // Empty array for unsupported types
    } catch (error) {
      return []; // Return empty array on error
    }
  };
  // formatDate function :
  const formatDate = (dateString) => {
    if (!dateString) return "";

    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return ""; // Invalid date check

      const day = String(date.getDate()).padStart(2, "0");
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const year = date.getFullYear();

      return `${day}-${month}-${year}`;
    } catch (error) {
      console.error("Date formatting error:", error);
      return "";
    }
  };
  /**
   * @function fetchTableDataFromAPI
   * @async
   * @description Fetches table data from API based on selected filters
   *
   * @algorithm
   * 1. Retrieve authentication tokens
   * 2. Construct payload with selected filters (category, building, quarters)
   * 3. Encrypt payload and make API call
   * 4. Decrypt and parse response
   * 5. Format table rows with required fields
   * 6. Update table state with fetched data
   * 7. Handle empty results and errors
   *
   * @api-endpoint POST /Estate_master_details
   * @api-params {Object} payload
   * - token: "HRFGVJISOVp1fncC"
   * - P_id: session_id
   * - category_id: selected category ID (optional)
   * - building_ids: selected building IDs (optional)
   * - quarters_ids: selected quarter IDs (optional)
   */
  const fetchTableDataFromAPI = async (campusId) => {
    try {
      const jwtToken = Cookies.get("HRToken");
      const session_id = Cookies.get("session_id");

      const payload = {
        token: "HRFGVJISOVp1fncC",
        P_id: session_id,
      };

      // Add campus ID to payload
      if (campusId) {
        payload.Campus_Id = Number(campusId);
      }

      if (selectedQuarterCategory?.Id)
        payload.Category_Id = Number(selectedQuarterCategory.Id);
      if (selectedBuildingNumbers.length > 0)
        payload.Building_Id = selectedBuildingNumbers
          .map((b) => b.building_id)
          .join(",");
      if (selectedQuartersNumber.length > 0)
        payload.Quarters_Id = selectedQuartersNumber
          .map((q) => q.quarters_id)
          .join(",");

      const encryptedPayload = await encryptPayloadForGo(payload);
      const response = await fetch(`${HostName}/Estate_master_details`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ Data: encryptedPayload }),
      });

      const responseData = await response.json();
      const decryptedData = await decryptData(responseData.Data);

      if (decryptedData?.data?.records) {
        const tableData = decryptedData.data.records.map((item) => ({
          id: item.Quarters_Id || Math.random(),
          quarters_category: selectedQuarterCategory?.Category || "",
          building_number: item.Building_Name || "",
          quarters_number: item.Quarters_Number || "",
          display_name: item.Display_Name || "",
          isServantQuarters: item.Is_Servant_Quarters,
          servantQuartersNo: item.Servant_Quarters_No || "",
          effectiveFrom: formatDate(item.Effective_From)
            ? formatDate(item.Effective_From.split("T")[0])
            : "",
          floor: item.Floor_Name || "",
          street: item.Street || "",
          address: item.Address || "",
          plinth_area: item.Plinth_Area || "",
          license_fees: item.Licence_Fee || "",
          service_charge: item.Service_Charges || "",
          caution_deposit: item.Caution_Deposit || "",
          swd_charge: item.SWD_Charges || "",
          garageCharges: item.Garage_Charges || "",
          quarters_status: item.Quarters_Status || "",
          campus: item.Campus_Code || "",
        }));

        setTableRows(tableData);
      }
    } catch (error) {
      console.error("Table Load Error:", error);
    } finally {
      setShouldLoadTableData(false);
    }
  };

  // ========================================================================
  // EVENT HANDLERS - USER INTERACTIONS
  // ========================================================================

  /**
   * @function handleAddButtonClick
   * @description Handles the "View" button click for existing quarters
   *
   * @algorithm
   * 1. Validate quarters type is "Existing"
   * 2. Validate quarter category is selected
   * 3. Clear existing table data
   * 4. Set flag to load table data
   * 5. Show loading notification
   * 6. Expand quarters details section
   *
   * @validation
   * - Must have "Existing" quarters type
   * - Must have selected quarter category
   */
  const handleAddButtonClick = () => {
    // Validate quarters type
    if (quartersType !== "Existing") {
      Swal.fire({
        icon: "warning",
        title: "Invalid Selection",
        text: "Please select 'Existing' as Quarters Type to add data",
        timer: 1000,
        showConfirmButton: false,
      });
      return;
    }

    // Validate quarter category is selected
    if (!selectedQuarterCategory || !selectedQuarterCategory.Id) {
      Swal.fire({
        icon: "error",
        title: "Validation Error",
        text: "Please select Quarter Category",
        timer: 1000,
        showConfirmButton: false,
      });
      return;
    }

    // Validate campus is selected
    if (!form.campus) {
      Swal.fire({
        icon: "error",
        title: "Missing Field",
        text: "Please select Campus",
        timer: 1000,
        showConfirmButton: false,
      });
      return;
    }

    // Clear existing table data before loading new
    setTableRows([]);

    const selectedCampus = campusOptions.find(
      (item) => item.campusCode === form.campus || item.value === form.campus,
    );

    const campusId = selectedCampus?.value || form.campus;
    // Set flag to load table data from API
    setShouldLoadTableData({
      active: true,
      campusId: campusId,
    });
    setOpenQd(true); // Expand quarters details section

    // Show loading notification
  };

  /**
   * @function handleEditClick
   * @description Handles edit button click from table row
   *
   * @param {number} index - Index of the row to edit
   *
   * @algorithm
   * 1. Get row data from tableRows at specified index
   * 2. Populate form fields with row data
   * 3. Set editing state to true
   * 4. Store editing index
   * 5. Open the form modal
   *
   * @side-effects
   * - Updates form state with row data
   * - Sets isEditing to true
   * - Sets editingIndex
   * - Opens form modal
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
      isServantQuarters: rowToEdit.isServantQuarters || "",
      servantQuartersNo: rowToEdit.servantQuartersNo || "",
      address: rowToEdit.address || "",
      effectiveFrom: formatDate(rowToEdit.effectiveFrom) || "",
      garageCharges: rowToEdit.garageCharges || "",
      campus: rowToEdit.campus || "",
    });

    // Set editing state
    setIsEditing(true);
    setEditingIndex(index);
    setIsFormOpen(true); // Open form modal
  };

  /**
   * @function handleFormSave
   * @async
   * @description Handles form submission for adding/editing quarters
   *
   * @algorithm
   * 1. Validate numeric fields
   * 2. For "New" quarters type:
   *    a. Check required fields
   *    b. Validate combination doesn't exist in database
   *    c. Add new row to table
   * 3. For "Existing" quarters type:
   *    a. Validate editing state
   *    b. Preserve key fields (category, building, quarter)
   *    c. Update existing row
   * 4. Show success notification
   * 5. Close form and reset
   *
   * @validation
   * - Numeric fields: Must be valid numbers
   * - New quarters: Must not duplicate existing database entries
   * - Existing quarters: Can only modify non-key fields
   */
  const handleFormSave = async () => {
    // Define numeric fields for validation
    const numericFields = [
      "plinth_area",
      "license_fees",
      "service_charge",
      "caution_deposit",
      "swd_charge",
      "garageCharges",
    ];

    // Validate all numeric fields
    const fieldErrors = [];
    numericFields.forEach((field) => {
      const error = validateNumericField(field, form[field]);
      if (error) {
        fieldErrors.push({
          field: field.replace("_", " ").toUpperCase(),
          message: error,
        });
      }
    });

    // Show validation errors if any
    if (fieldErrors.length > 0) {
      const errorMessages = fieldErrors
        .map((err) => `<strong>${err.field}:</strong> ${err.message}`)
        .join("<br>");

      Swal.fire({
        icon: "error",
        title: "Validation Error",
        html: `<div style="text-align: left;">${errorMessages}</div>`,
        showConfirmButton: true,
        confirmButtonColor: color,
      });
      return;
    }

    // Handle based on quarters type
    if (quartersType === "New") {
      // Check required fields for new quarters
      if (
        !form.quarters_category ||
        !form.building_number ||
        !form.quarters_number
      ) {
        Swal.fire({
          icon: "error",
          title: "Missing Required Fields",
          html: `
          <div style="text-align: left;">
            <p>Please fill in all required fields:</p>
            <ul style="margin-left: 20px;">
              <li>Quarters Category</li>
              <li>Building Number</li>
              <li>Quarters Number</li>
            </ul>
          </div>
        `,
          timer: 3000,
          showConfirmButton: false,
        });
        return;
      }

      try {
        // Validate combination doesn't exist in database
        const validation = await validateCombinationAgainstAllAPIs(
          form.quarters_category,
          form.building_number,
          form.quarters_number,
        );

        // Close any open notifications
        Swal.close();

        // Check validation result
        if (validation.combinationExists === true) {
          // Combination exists - block submission
          Swal.fire({
            icon: "error",
            title: "Cannot Add - Already Exists",
            html: `
            <div style="text-align: left;">
              <h4 style="color: #d32f2f; margin-bottom: 15px;">❌ Combination Already Exists in Database</h4>
              
              <div style="background: #ffebee; padding: 20px; border-radius: 8px; margin-bottom: 20px; border: 2px solid #ef9a9a;">
                <p style="font-weight: bold; color: #c62828; margin-bottom: 15px; font-size: 16px;">
                  🚫 Found Matching Record
                </p>
                <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 15px; background: white; padding: 15px; border-radius: 6px;">
                  <div style="text-align: center; padding: 10px; background: #fce4ec; border-radius: 4px;">
                    <p style="font-weight: bold; margin: 0 0 5px 0; color: #ad1457;">Category</p>
                    <p style="font-size: 18px; font-weight: bold; color: #d32f2f;">${form.quarters_category}</p>
                  </div>
                  <div style="text-align: center; padding: 10px; background: #fce4ec; border-radius: 4px;">
                    <p style="font-weight: bold; margin: 0 0 5px 0; color: #ad1457;">Building</p>
                    <p style="font-size: 18px; font-weight: bold; color: #d32f2f;">${form.building_number}</p>
                  </div>
                  <div style="text-align: center; padding: 10px; background: #fce4ec; border-radius: 4px;">
                    <p style="font-weight: bold; margin: 0 0 5px 0; color: #ad1457;">Quarter</p>
                    <p style="font-size: 18px; font-weight: bold; color: #d32f2f;">${form.quarters_number}</p>
                  </div>
                </div>
                <p style="margin-top: 15px; color: #d32f2f; font-weight: bold;">
                  ⚠️ This exact combination already exists in the database!
                </p>
              </div>
              
              <div style="background: #fff3e0; padding: 15px; border-radius: 6px; margin-bottom: 20px;">
                <p style="color: #f57c00; font-weight: bold; margin-bottom: 10px;">What This Means:</p>
                <ul style="margin: 0; padding-left: 20px; color: #666;">
                  <li>The category exists in the database</li>
                  <li>The building exists for this category</li>
                  <li>The quarter number exists for this building</li>
                  <li>This is an exact duplicate</li>
                </ul>
              </div>
              
              <div style="background: #f44336; color: white; padding: 12px; border-radius: 4px; text-align: center;">
                <p style="margin: 0; font-weight: bold;">FORM SUBMISSION BLOCKED</p>
                <p style="margin: 5px 0 0 0; font-size: 14px;">You cannot add duplicate quarters</p>
              </div>
            </div>
          `,
            showConfirmButton: true,
            confirmButtonText: "Understood",
            confirmButtonColor: color,
            width: 800,
          });
          return; // Block form submission
        }

        // Combination doesn't exist - allow submission
        if (validation.combinationExists === false) {
                   const selectedCampusObj = campusOptions.find(
  (item) => item.value === form.campus || item.campusCode === form.campus
);

          // Create new row object
          const newRow = {
            id:
              isEditing && editingIndex !== null
                ? tableRows[editingIndex].id // Keep existing ID for edits
                : `new_${Date.now()}_${Math.random()
                    .toString(36)
                    .substr(2, 9)}`, // Generate unique ID for new rows
            display_name:
              form.display_name ||
              `${form.building_number}-${form.quarters_number}`, // Default display name
            street: form.street || "",
            floor: form.floor || "",
            plinth_area: form.plinth_area || "",
            license_fees: form.license_fees || "",
            service_charge: form.service_charge || "",
            caution_deposit: form.caution_deposit || "",
            swd_charge: form.swd_charge || "",
            quarters_status: form.quarters_status || "",
            quarters_category: form.quarters_category || "",
            building_number: form.building_number || "",
            quarters_number: form.quarters_number || "",
            garageCharges: form.garageCharges || null,
            effectiveFrom: form.effectiveFrom || null,
            address: form.address || null,
            isServantQuarters: form.isServantQuarters || null,
            servantQuartersNo: form.servantQuartersNo || null,
              campus: selectedCampusObj?.campusCode || userCampusCode || "",
            // quarters_id: validation.details?.quarterId || null,
            // building_id: validation.details?.buildingId || null,
            // category_id: validation.details?.categoryId || null,
            _validated: true, // Flag for validation
            _validatedAt: new Date().toISOString(),
            _validatedAgainstDB: true,
            _validationDetails: validation.details,
          };

          // Update table rows
          if (isEditing && editingIndex !== null) {
            // Update existing row
            const updatedRows = [...tableRows];
            updatedRows[editingIndex] = newRow;
            setTableRows(updatedRows);
          } else {
            // Add new row
            setTableRows([...tableRows, newRow]);
          }

          // Show success message
          Swal.fire({
            icon: "success",
            title: isEditing ? "Quarter Updated" : "New Quarter Added",
            timer: 1500,
            showConfirmButton: false,
          });

          // Close form and reset
          setIsFormOpen(false);
          resetForm();
        } else {
          // Validation error
          Swal.fire({
            icon: "error",
            title: "Validation Error",
            text: validation.message || "Could not validate against database",
            timer: 2000,
            showConfirmButton: false,
          });
        }
      } catch (error) {
        // Handle validation errors
        Swal.close();
        Swal.fire({
          icon: "error",
          title: "Validation Failed",
          text: "Error checking database. Please try again.",
          timer: 2000,
          showConfirmButton: false,
        });
      }
    } else if (quartersType === "Existing") {
      // Handle existing quarters - edit/update functionality

      // Validate editing state
      if (!isEditing) {
        Swal.fire({
          icon: "warning",
          title: "Cannot Add New",
          text: "For 'Existing' quarters type, you can only edit existing records. Use 'New' type to add new quarters.",
          timer: 2000,
          showConfirmButton: false,
        });
        return;
      }

      // Validate editing index
      if (
        editingIndex === null ||
        editingIndex < 0 ||
        editingIndex >= tableRows.length
      ) {
        Swal.fire({
          icon: "error",
          title: "Invalid Edit",
          text: "Cannot find the quarter to update. Please try again.",
          timer: 2000,
          showConfirmButton: false,
        });
        return;
      }

      const originalRow = tableRows[editingIndex];

      // Create updated row - preserve key fields, update others
      const updatedRow = {
        ...originalRow,
        display_name:
          form.display_name ||
          originalRow.display_name ||
          `${form.building_number}-${form.quarters_number}`,
        street: form.street || originalRow.street || "",
        floor: form.floor || originalRow.floor || "",

        // Numeric fields
        plinth_area: form.plinth_area || originalRow.plinth_area || "",
        license_fees: form.license_fees || originalRow.license_fees || "",
        service_charge: form.service_charge || originalRow.service_charge || "",
        caution_deposit:
          form.caution_deposit || originalRow.caution_deposit || "",
        swd_charge: form.swd_charge || originalRow.swd_charge || "",
        garageCharges: form.garageCharges || originalRow.garageCharges || "",

        // Status and additional fields
        quarters_status:
          form.quarters_status || originalRow.quarters_status || "",
        isServantQuarters:
          form.isServantQuarters || originalRow.isServantQuarters || "",
        servantQuartersNo:
          form.servantQuartersNo || originalRow.servantQuartersNo || "",
        address: form.address || originalRow.address || "",
        effectiveFrom:
          formatDate(form.effectiveFrom) ||
          formatDate(originalRow.effectiveFrom) ||
          "",

        // Preserve key fields (cannot be modified)
        quarters_category: originalRow.quarters_category,
        building_number: originalRow.building_number,
        quarters_number: originalRow.quarters_number,
        campus: form.campus !== originalRow.campus,
        // Metadata
        _updated: true,
        _updatedAt: new Date().toISOString(),
        _updatedFields: {
          // Track which fields were updated
          display_name: form.display_name !== originalRow.display_name,
          street: form.street !== originalRow.street,
          floor: form.floor !== originalRow.floor,
          plinth_area: form.plinth_area !== originalRow.plinth_area,
          license_fees: form.license_fees !== originalRow.license_fees,
          service_charge: form.service_charge !== originalRow.service_charge,
          caution_deposit: form.caution_deposit !== originalRow.caution_deposit,
          swd_charge: form.swd_charge !== originalRow.swd_charge,
          quarters_status: form.quarters_status !== originalRow.quarters_status,

          // Track new fields
          isServantQuarters:
            form.isServantQuarters !== originalRow.isServantQuarters,
          servantQuartersNo:
            form.servantQuartersNo !== originalRow.servantQuartersNo,
          address: form.address !== originalRow.address,
          effectiveFrom:
            formatDate(form.effectiveFrom) !==
            formatDate(originalRow.effectiveFrom),
          garageCharges: form.garageCharges !== originalRow.garageCharges,
          campus: form.campus !== originalRow.campus,
        },
      };

      // Update table
      const updatedRows = [...tableRows];
      updatedRows[editingIndex] = updatedRow;
      setTableRows(updatedRows);

      // Count updated fields
      const updatedFieldCount = Object.values(updatedRow._updatedFields).filter(
        Boolean,
      ).length;

      // Show success message
      Swal.fire({
        icon: "success",
        title: "Quarter Updated Successfully",

        timer: 2500,
        showConfirmButton: false,
      });

      // Close form and reset
      setIsFormOpen(false);
      resetForm();
    } else {
      // Invalid quarters type
      Swal.fire({
        icon: "error",
        title: "Invalid Quarters Type",
        text: "Please select either 'New' or 'Existing' quarters type",
        timer: 2000,
        showConfirmButton: false,
      });
    }
  };

  /**
   * @function handleFormCancel
   * @description Handles form cancellation
   *
   * @side-effects
   * - Closes form modal
   * - Resets form to initial state
   */
  const handleFormCancel = () => {
    setIsFormOpen(false);
    resetForm();
  };

  /**
   * @function handleDeleteRow
   * @description Handles deletion of a table row with confirmation
   *
   * @param {number} index - Index of the row to delete
   *
   * @algorithm
   * 1. Show confirmation dialog
   * 2. If confirmed, remove row from table
   * 3. Show success notification
   * 4. If cancelled, do nothing
   */
  const handleDeleteRow = (index) => {
    // Remove row immediately
    setTableRows((prev) => prev.filter((_, i) => i !== index));

    // Optional: Show success notification
    Swal.fire({
      icon: "success",
      title: "Deleted!",
      text: "Quarter has been deleted.",
      timer: 1200,
      showConfirmButton: false,
    });
  };

  /**
   * @function handleSubmit
   * @description Handles table row submission (for inline editing)
   *
   * @param {Object} values - Updated row values
   * @param {number|null} editIndex - Index of row being edited (null for new rows)
   *
   * @algorithm
   * 1. For "New" quarters: Add or update row in table
   * 2. For "Existing" quarters: Currently no action (handled elsewhere)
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
      // For Existing quarters, inline editing is handled by the table component
      // No additional action needed here
    }
  };

  // ========================================================================
  // DATABASE VALIDATION FUNCTIONS
  // ========================================================================

  /**
   * @function validateCategoryAPI
   * @async
   * @description Validates if a category exists in the database
   *
   * @param {string} categoryName - Category name to validate
   *
   * @returns {Promise<Object>} Validation result object
   * @property {boolean} exists - Whether category exists
   * @property {Object|null} data - Category data if exists
   * @property {string} message - Validation message
   */
  const validateCategoryAPI = async (categoryName) => {
    const jwtToken = Cookies.get("HRToken");
    const session_id = Cookies.get("session_id");

    // Encrypt payload
    const encryptedPayload = await encryptPayloadForGo({
      token: "HRFGVJISOVp1fncC",
      session_id,
    });

    // Make API request
    const res = await fetch(`${HostName}/Quarter_Category_Dropdown`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${jwtToken}`,
      },
      body: JSON.stringify({ Data: encryptedPayload }),
    });

    // Parse response
    const { Data } = await res.json();
    const decrypted = await decryptData(Data);

    const records = decrypted?.data?.records || [];

    // Find category in response
    const found = records.find(
      (item) =>
        item.Category?.toString().trim().toLowerCase() ===
        categoryName.toString().trim().toLowerCase(),
    );

    return {
      exists: !!found, // Boolean indicating existence
      data: found || null, // Category data if found
      message: found
        ? `Category "${categoryName}" exists`
        : `Category "${categoryName}" not found in database`,
    };
  };

  /**
   * @function validateBuildingAPI
   * @async
   * @description Validates if a building exists for a given category
   *
   * @param {Object} categoryInfo - Category object with Id property
   * @param {string} buildingNumber - Building number to validate
   *
   * @returns {Promise<Object>} Validation result object
   * @property {boolean} exists - Whether building exists for category
   * @property {Object|null} data - Building data if exists
   * @property {string} message - Validation message
   */
  const validateBuildingAPI = async (categoryInfo, buildingNumber) => {
    const jwtToken = Cookies.get("HRToken");
    const session_id = Cookies.get("session_id");

    // Encrypt payload with category ID
    const encryptedPayload = await encryptPayloadForGo({
      token: "HRFGVJISOVp1fncC",
      session_id,
      quarter_category_ids: categoryInfo.Id.toString(),
    });

    // Make API request
    const res = await fetch(`${HostName}/Quarter_building_master`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${jwtToken}`,
      },
      body: JSON.stringify({ Data: encryptedPayload }),
    });

    // Parse response
    const { Data } = await res.json();
    const decrypted = await decryptData(Data);

    const records = decrypted?.data?.records || [];

    // Find building in response
    const found = records.find(
      (item) =>
        item.Building_Number?.toString().trim().toLowerCase() ===
        buildingNumber.toString().trim().toLowerCase(),
    );

    return {
      exists: !!found, // Boolean indicating existence
      data: found || null, // Building data if found
      message: found
        ? `Building "${buildingNumber}" exists for category "${categoryInfo.Category}"`
        : `Building "${buildingNumber}" not found for category "${categoryInfo.Category}"`,
    };
  };

  /**
   * @function validateQuarterAPI
   * @async
   * @description Validates if a quarter exists for given category and building
   *
   * @param {Object} categoryInfo - Category object
   * @param {Object} buildingData - Building object
   * @param {string} quarterNumber - Quarter number to validate
   *
   * @returns {Promise<Object>} Validation result object
   * @property {boolean} exists - Whether quarter exists
   * @property {number|null} quarterId - Quarter ID if exists
   * @property {string|null} quarterNumber - Quarter number if exists
   * @property {Array} allQuarters - All quarters for the category-building
   * @property {string} message - Validation message
   */
  const validateQuarterAPI = async (
    categoryInfo,
    buildingData,
    quarterNumber,
  ) => {
    const jwtToken = Cookies.get("HRToken");
    const session_id = Cookies.get("session_id");

    // Encrypt payload with category and building IDs
    const encryptedPayload = await encryptPayloadForGo({
      token: "HRFGVJISOVp1fncC",
      session_id,
      category_id: categoryInfo.Id,
      building_ids: buildingData.Building_ID,
    });

    // Make API request
    const res = await fetch(`${HostName}/Estate_quarters_number`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${jwtToken}`,
      },
      body: JSON.stringify({ Data: encryptedPayload }),
    });

    // Parse response
    const { Data } = await res.json();
    const decrypted = await decryptData(Data);

    const records = decrypted?.data?.records || [];

    // Find quarter by quarter number
    const matchedQuarter = records.find(
      (item) =>
        item.Quarters_Number?.toString().trim().toLowerCase() ===
        quarterNumber.toString().trim().toLowerCase(),
    );

    return {
      exists: !!matchedQuarter, // TRUE = duplicate exists
      quarterId: matchedQuarter?.Quarters_Id || null, // Quarter ID if exists
      quarterNumber: matchedQuarter?.Quarters_Number || null, // Quarter number if exists
      allQuarters: records, // All quarters for reference
      message: matchedQuarter
        ? `Quarter "${quarterNumber}" already exists (ID: ${matchedQuarter.Quarters_Id})`
        : `Quarter "${quarterNumber}" is available`,
    };
  };

  /**
   * @function validateCombinationAgainstAllAPIs
   * @async
   * @description Comprehensive validation of category-building-quarter combination
   *
   * @param {string} categoryName - Category name
   * @param {string} buildingNumber - Building number
   * @param {string} quarterNumber - Quarter number
   *
   * @returns {Promise<Object>} Complete validation result
   * @property {boolean|null} combinationExists - Whether combination exists (null on error)
   * @property {boolean} isValid - Whether combination is valid for new quarters
   * @property {string} message - Validation message
   * @property {Object|null} details - Detailed validation information
   */
  const validateCombinationAgainstAllAPIs = async (
    categoryName,
    buildingNumber,
    quarterNumber,
  ) => {
    try {
      // Step 1: Validate Category
      const categoryValidation = await validateCategoryAPI(categoryName);
      if (!categoryValidation.exists) {
        return {
          combinationExists: false,
          isValid: true, // Category not found means combination can't exist
          message: `Category "${categoryName}" not found`,
          details: {
            categoryExists: false,
            buildingExists: false,
            quarterExists: false,
          },
        };
      }

      // Step 2: Validate Building for this Category
      const buildingValidation = await validateBuildingAPI(
        categoryValidation.data,
        buildingNumber,
      );
      if (!buildingValidation.exists) {
        return {
          combinationExists: false,
          isValid: true, // Building not found means combination can't exist
          message: `Building "${buildingNumber}" not found for category "${categoryName}"`,
          details: {
            categoryExists: true,
            buildingExists: false,
            quarterExists: false,
          },
        };
      }

      // Step 3: Check if Quarter exists for this Category-Building combination
      const quarterValidation = await validateQuarterAPI(
        categoryValidation.data,
        buildingValidation.data,
        quarterNumber,
      );

      // Key check: If quarter exists with valid ID, combination exists
      if (quarterValidation.exists && quarterValidation.quarterId !== null) {
        return {
          combinationExists: true, // Combination exists in database
          isValid: false, // Not valid for new quarters
          message: `Combination already exists (Quarter ID: ${quarterValidation.quarterId})`,
          details: {
            categoryId: categoryValidation.data.Id,
            buildingId: buildingValidation.data.Building_ID,
            quarterId: quarterValidation.quarterId,
            quarterNumber: quarterValidation.quarterNumber,
            isExactMatch: true,
          },
        };
      }

      // If quarter exists (even without ID), combination exists
      if (quarterValidation.exists) {
        return {
          combinationExists: true,
          isValid: false,
          message: `Combination already exists: Category "${categoryName}", Building "${buildingNumber}", Quarter "${quarterNumber}"`,
          details: {
            categoryExists: true,
            buildingExists: true,
            quarterExists: true,
            isExactMatch: true,
          },
        };
      } else {
        // Combination doesn't exist - valid for new quarters
        return {
          combinationExists: false,
          isValid: true,
          message: `Combination available: Category "${categoryName}", Building "${buildingNumber}", Quarter "${quarterNumber}"`,
          details: {
            categoryExists: true,
            buildingExists: true,
            quarterExists: false,
            isExactMatch: false,
          },
        };
      }
    } catch (error) {
      // Handle validation errors
      return {
        combinationExists: null,
        isValid: false,
        message: `Validation error: ${error.message}`,
        details: null,
      };
    }
  };

  // ========================================================================
  // DRAFT AND SUBMISSION FUNCTIONS
  // ========================================================================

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
    const employeeId = Cookies.get("EmpId");
    const role = Cookies.get("selectedRole");
    const sessionId = Cookies.get("session_id");
    const jwtToken = Cookies.get("HRToken");

    try {
      const numericPriority = parseInt(priority, 10) || 1;

      const gridData = tableRows.map((row) => {
        // Get building ID as number (for API)
        const buildingId = row.building_id ? parseInt(row.building_id) : 0;
        // Get building name from the row
        const buildingName = row.building_number || row.building_name || "";
        const categoryName = row.quarters_category;

        // DETERMINE CAMPUS ID - FIXED LOGIC
        let campusID = null;

        if (row.campus) {
          // Try to find campus by various matching strategies
          const campusObj = campusOptions.find(
            (item) =>
              item.campusCode === row.campus ||
              item.value === row.campus ||
              item.label === row.campus ||
              (item.campusCode &&
                item.campusCode.toString() === row.campus.toString()) ||
              (item.value && item.value.toString() === row.campus.toString()),
          );

          if (campusObj) {
            // Extract the numeric ID from value if possible
            const campusValue = campusObj.value;
            campusID = !isNaN(parseInt(campusValue))
              ? parseInt(campusValue)
              : null;
          }
        }

        // If still no campus ID, try from user's role
        if (campusID === null && userCampusCode) {
          const userCampusObj = campusOptions.find(
            (item) => item.campusCode === userCampusCode,
          );
          if (userCampusObj) {
            const campusValue = userCampusObj.value;
            campusID = !isNaN(parseInt(campusValue))
              ? parseInt(campusValue)
              : null;
          }
        }

        const floorName = row.floor;

        return {
          category_name: categoryName,
          building_id: buildingId, // Numeric building ID
          building_name: buildingName, // String building name
          quarters_type: row.quarters_type || quartersType || "",
          quarters_number: row.quarters_number || "",
          quarters_status: row.quarters_status || "",
          street: row.street || "",
          floor_name: floorName,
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
          effectiveFrom: row.effectiveFrom || null, // Send raw date, not formatted
          garageCharges: row.garageCharges
            ? parseFloat(row.garageCharges)
            : null,
          campus_id: campusID, // Will be null if no campus found, not NaN
        };
      });

      console.log("Grid Data save: ", gridData);

      const payloadToEncrypt = {
        token: "HRFGVJISOVp1fncC",
        P_id: sessionId,
        typeofsubmit: "draft",
        process_id: 7,
        priority: numericPriority,
        assign_to: employeeId,
        assigned_role: "",
        task_status_id: 22,
        activity_seq_no: 1,
        user_id: employeeId,
        task_id: taskId || null,
        reference_no: referenceNo || null,
        grid_data: gridData,
        comments: remarks || "",
        p_current_activity_seq_no: 1,
        p_is_task_return: 0,
        p_is_task_approved: 1,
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
        remarks: remarks || "",
        updated_by: employeeId,
        updated_on: new Date().toISOString(),
        initiated_by: employeeId,
        initiated_on: new Date().toISOString(),
      };

      const encryptedPayload = await encryptPayloadForGo(payloadToEncrypt);

      Swal.fire({
        title: "Saving Draft...",
        allowOutsideClick: false,
        didOpen: () => Swal.showLoading(),
      });

      const response = await fetch(`${HostName}/Quarters_master_submit`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ Data: encryptedPayload }),
      });

      if (!response.ok) {
        throw new Error(`HTTP Error ${response.status}`);
      }

      const responseData = await response.json();
      const decryptedData = await decryptData(responseData.Data);

      if (!decryptedData) {
        throw new Error("Invalid server response");
      }

      const isSuccess =
        decryptedData.status === 200 ||
        decryptedData.Status === 200 ||
        decryptedData.success === true ||
        decryptedData.Success === true ||
        decryptedData.message?.toLowerCase().includes("success") ||
        decryptedData.Message?.toLowerCase().includes("success");

      if (isSuccess) {
        setDraftSaved(true);

        Swal.fire({
          icon: "success",
          title: "Draft Saved Successfully",
          timer: 3000,
          confirmButtonColor: color,
        });
      } else {
        Swal.fire({
          icon: "info",
          title: "Draft Saved",
          text: decryptedData.message || "Saved with notes",
        });
      }
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Save Failed",
        text: error.message || "Something went wrong",
        confirmButtonColor: color,
      });
    }
  };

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
    if (remarks === "") {
      Swal.fire({
        title: "Required Fields Missing",
        text: "Remarks is required...",
        icon: "warning",
      });
      return;
    }

    const employeeId = Cookies.get("EmpId");
    const role = Cookies.get("selectedRole");
    const sessionId = Cookies.get("session_id");
    const jwtToken = Cookies.get("HRToken");

    try {
      // Validation for approval action

      // Validation for approver remarks
      if (!remarks.trim()) {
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
          effectiveFrom: formatDate(row.effectiveFrom) || "",
          garageCharges: row.garageCharges
            ? parseFloat(row.garageCharges)
            : null,
          campus_id: parseInt(campusID),
        };
      });
      console.log("Grid Data submit: ", gridData);
      // Construct submission payload
      const payloadToEncrypt = {
        token: "HRFGVJISOVp1fncC",
        P_id: sessionId,
        typeofsubmit: "submit", // Indicates final submission
        process_id: processIdFromRecord, // Quarters master process
        priority: numericPriority,
        assign_to: employeeId,
        assigned_role: "",
        task_status_id: 4, // Submitted status ID
        activity_seq_no: activitySeqNoFromRecord,
        user_id: employeeId || "",
        task_id: initialTaskId, // Existing task ID if any
        reference_no: null,
        grid_data: gridData, // Quarter data
        comments: remarks || "",
        current_activity_seq_no: activitySeqNoFromRecord,
        p_is_task_return: 0,
        p_is_task_approved: 1,
        p_role: role,
        p_requested_user: "",
        p_return_to_role: "",
        p_return_to_user: "",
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
        remarks: remarks || "",
        updated_by: employeeId,
        updated_on: new Date().toISOString(),
        initiated_by: employeeId,
        initiated_on: new Date().toISOString(),
      };
      console.log("submit data: ", payloadToEncrypt);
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

        // Redirect to dashboard if confirmed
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
   * @function handleExcelUpload
   * @async
   * @description Handles Excel file upload with validation
   *
   * @param {Array} uploadedData - Array of data objects from Excel file
   *
   * @algorithm
   * 1. Validate quarters type is selected
   * 2. Show loading indicator
   * 3. Based on quarters type, validate data:
   *    - "Existing": Strict validation for modifications only
   *    - "New": Validation against database for duplicates
   * 4. Show validation results
   * 5. If valid records exist, update table
   * 6. Handle errors gracefully
   */

  const handleExcelUpload = async (uploadedData) => {
    try {
      // Validate quarters type is selected
      if (!quartersType) {
        Swal.fire({
          icon: "error",
          title: "Quarters Type Required",
          text: "Please select Quarters Type before uploading",
          timer: 1500,
        });
        return;
      }

      // Show loading indicator
      Swal.fire({
        title: "Validating Data...",
        text: `Validating ${uploadedData.length} records for ${quartersType} quarters`,
        allowOutsideClick: false,
      });

      let validationResult;

      // Validate based on quarters type
      if (quartersType === "Existing") {
        // Strict validation for existing quarters (modifications only)
        validationResult = await validateExistingQuartersStrict(uploadedData);
      } else if (quartersType === "New") {
        // Validation for new quarters with database check
        validationResult = await validateNewQuartersWithDBCheck(uploadedData);
      } else {
        Swal.close();
        Swal.fire({
          icon: "error",
          title: "Invalid Quarters Type",
          text: "Please select either 'Existing' or 'New' quarters type",
          timer: 1500,
        });
        return;
      }

      // Handle validation results
      if (validationResult.hasErrors) {
        Swal.close();
        await showValidationErrors(validationResult, uploadedData);
      } else {
        Swal.close();
        updateTableWithData(
          validationResult.validRecords,
          validationResult.operationType,
        );
      }
    } catch (error) {
      Swal.close();
      Swal.fire({
        icon: "error",
        title: "Upload Failed",
        text: "An error occurred while validating the data. Please try again.",
        timer: 2000,
        showConfirmButton: false,
      });
    }
  };
  /**
   * @function validateExistingQuartersStrict
   * @async
   * @description Strict validation for existing quarters (modifications only)
   *
   * @param {Array} uploadedData - Array of data objects from Excel
   *
   * @returns {Promise<Object>} Validation result object
   * @property {boolean} hasErrors - Whether validation has errors
   * @property {Array} errors - Array of error objects
   * @property {Array} validRecords - Array of valid records
   * @property {number} totalRecords - Total records processed
   * @property {string} operationType - Type of operation ("modification_strict")
   */
  // const validateExistingQuartersStrict = async (uploadedData) => {
  //   const errors = [];
  //   const validRecords = [];

  //   try {
  //     // Step 1: Check if existing data is loaded
  //     if (tableRows.length === 0) {
  //       errors.push({
  //         row: 0,
  //         rowNumber: 0,
  //         message: "No existing data loaded",
  //         details: "Please use 'View' button to load existing quarters first",
  //         type: "no_existing_data",
  //         severity: "error",
  //       });

  //       return {
  //         hasErrors: true,
  //         errors,
  //         validRecords: [],
  //         totalRecords: uploadedData.length,
  //         operationType: "modification_strict",
  //       };
  //     }

  //     // Step 2: Create map of existing quarters for quick lookup
  //     const existingQuartersMap = new Map();
  //     tableRows.forEach((row, index) => {
  //       const quarterNumber = row.quarters_number?.toString().trim();
  //       if (quarterNumber) {
  //         existingQuartersMap.set(quarterNumber, {
  //           ...row,
  //           originalIndex: index,
  //         });
  //       }
  //     });

  //     // Step 3: Define allowed modification fields
  //     const ALLOWED_MODIFICATION_FIELDS = [
  //       "floor",
  //       "street",
  //       "address",
  //       "plinth_area",
  //       "license_fees",
  //       "service_charge",
  //       "caution_deposit",
  //       "swd_charge",
  //       "garageCharges",
  //       "quarters_status",
  //       "isServantQuarters", // ADD THIS LINE
  //       "servantQuartersNo", // ADD THIS LINE
  //       "effectiveFrom",
  //     ];

  //     // Step 4: Define read-only fields (cannot be modified)
  //     const READ_ONLY_FIELDS = [
  //       "quarters_category",
  //       "building_number",
  //       "quarters_number",
  //       "display_name",
  //       "campus",
  //     ];

  //     // Step 5: Validate each uploaded row
  //     for (let rowIndex = 0; rowIndex < uploadedData.length; rowIndex++) {
  //       const row = uploadedData[rowIndex];
  //       const rowNumber = rowIndex + 1;

  //       // Extract quarter number for identification
  //       const uploadedQuarterNumber = row.quarters_number?.toString().trim();

  //       // Validate quarter number is provided
  //       if (!uploadedQuarterNumber || uploadedQuarterNumber === "") {
  //         errors.push({
  //           row: rowIndex,
  //           rowNumber: rowNumber,
  //           message: "QUARTERS NUMBER is required",
  //           details:
  //             "Cannot modify a quarter without specifying the quarter number",
  //           field: "quarters_number",
  //           type: "missing_quarter_number",
  //           severity: "error",
  //         });
  //         continue;
  //       }

  //       // Check if quarter exists in loaded data
  //       const existingQuarter = existingQuartersMap.get(uploadedQuarterNumber);
  //       if (!existingQuarter) {
  //         errors.push({
  //           row: rowIndex,
  //           rowNumber: rowNumber,
  //           message: `Quarter ${uploadedQuarterNumber} not found in existing data`,
  //           details:
  //             "You can only modify existing quarters. For new quarters, use 'New' type",
  //           field: "quarters_number",
  //           type: "quarter_not_found",
  //           severity: "error",
  //         });
  //         continue;
  //       }

  //       // Check for read-only field violations
  //       const readOnlyViolations = [];
  //       let hasReadOnlyViolation = false;

  //       READ_ONLY_FIELDS.forEach((field) => {
  //         const uploadedValue = row[field]?.toString().trim() || "";
  //         const existingValue = existingQuarter[field]?.toString().trim() || "";

  //         // Check if user tried to modify a read-only field
  //         if (uploadedValue !== "" && uploadedValue !== existingValue) {
  //           hasReadOnlyViolation = true;
  //           readOnlyViolations.push({
  //             field: field.replace("_", " ").toUpperCase(),
  //             uploaded: uploadedValue || "(empty)",
  //             existing: existingValue || "(empty)",
  //           });
  //         }
  //       });

  //       if (hasReadOnlyViolation) {
  //         errors.push({
  //           row: rowIndex,
  //           rowNumber: rowNumber,
  //           message: `Cannot modify read-only fields for Quarter ${uploadedQuarterNumber}`,
  //           details: `The following fields cannot be modified: ${readOnlyViolations
  //             .map((v) => v.field)
  //             .join(", ")}`,
  //           type: "read_only_violation",
  //           severity: "error",
  //           violations: readOnlyViolations,
  //         });
  //         continue;
  //       }

  //       // Check if at least one allowed field is being modified
  //       let hasAllowedModifications = false;
  //       const allowedModifications = [];

  //       ALLOWED_MODIFICATION_FIELDS.forEach((field) => {
  //         const uploadedValue = row[field]?.toString().trim() || "";
  //         const existingValue = existingQuarter[field]?.toString().trim() || "";

  //         // Special handling for numeric fields
  //         if (
  //           [
  //             "plinth_area",
  //             "license_fees",
  //             "service_charge",
  //             "caution_deposit",
  //             "swd_charge",
  //             "garageCharges",
  //           ].includes(field)
  //         ) {
  //           const uploadedNum =
  //             uploadedValue !== "" ? parseFloat(uploadedValue) : null;
  //           const existingNum =
  //             existingValue !== "" ? parseFloat(existingValue) : null;

  //           // Consider it a modification if value changed
  //           if (
  //             uploadedValue !== "" &&
  //             (uploadedNum !== existingNum || existingValue === "")
  //           ) {
  //             hasAllowedModifications = true;
  //             allowedModifications.push({
  //               field: field,
  //               uploaded: uploadedValue,
  //               existing: existingValue,
  //               isModified: true,
  //             });
  //           }
  //         }
  //         // For quarters_status field
  //         else if (field === "quarters_status") {
  //           if (uploadedValue !== "" && uploadedValue !== existingValue) {
  //             hasAllowedModifications = true;
  //             allowedModifications.push({
  //               field: field,
  //               uploaded: uploadedValue,
  //               existing: existingValue,
  //               isModified: true,
  //             });
  //           }
  //         }
  //       });

  //       // if (!hasAllowedModifications) {
  //       //   errors.push({
  //       //     row: rowIndex,
  //       //     rowNumber: rowNumber,
  //       //     message: `No allowed modifications found for Quarter ${uploadedQuarterNumber}`,
  //       //     details: `You can only modify: ${ALLOWED_MODIFICATION_FIELDS.map(
  //       //       (f) => f.replace("_", " ").toUpperCase(),
  //       //     ).join(", ")}`,
  //       //     field: "no_allowed_modifications",
  //       //     type: "no_modification",
  //       //     severity: "warning",
  //       //   });
  //       //   continue;
  //       // }

  //       // Validate numeric fields
  //       const numericErrors = validateNumericFields(row, rowIndex, rowNumber);
  //       if (numericErrors.length > 0) {
  //         errors.push(...numericErrors);
  //         continue;
  //       }

  //       // Validate quarters status
  //       if (row.quarters_status && row.quarters_status !== "") {
  //         const validStatuses = quartersStatusOptions.map((opt) => opt.value);
  //         if (!validStatuses.includes(row.quarters_status)) {
  //           errors.push({
  //             row: rowIndex,
  //             rowNumber: rowNumber,
  //             message: `Invalid QUARTERS STATUS: ${row.quarters_status}`,
  //             details: `Valid statuses are: ${validStatuses.join(", ")}`,
  //             type: "invalid_status",
  //             severity: "error",
  //           });
  //           continue;
  //         }
  //       }

  //       // Check for new rows being added (not allowed for existing quarters)
  //       const isNewQuarter = !existingQuartersMap.has(uploadedQuarterNumber);
  //       if (isNewQuarter) {
  //         errors.push({
  //           row: rowIndex,
  //           rowNumber: rowNumber,
  //           message: `Cannot add new quarter: ${uploadedQuarterNumber}`,
  //           details:
  //             "For 'Existing' quarters type, you can only modify existing quarters. Use 'New' type to add new quarters.",
  //           type: "new_quarter_not_allowed",
  //           severity: "error",
  //         });
  //         continue;
  //       }

  //       // All validations passed - create modified record
  //       const modifiedRecord = { ...existingQuarter };

  //       // Remove metadata fields
  //       delete modifiedRecord.originalIndex;
  //       delete modifiedRecord._isModification;
  //       delete modifiedRecord._originalData;
  //       delete modifiedRecord._modifications;

  //       // Apply allowed modifications
  //       ALLOWED_MODIFICATION_FIELDS.forEach((field) => {
  //         const uploadedValue = row[field]?.toString().trim() || "";
  //         if (uploadedValue !== "") {
  //           modifiedRecord[field] = uploadedValue;
  //         }
  //       });

  //       // Add metadata for tracking
  //       modifiedRecord._isModification = true;
  //       modifiedRecord._originalData = { ...existingQuarter };
  //       delete modifiedRecord._originalData.originalIndex;
  //       modifiedRecord._modifications = allowedModifications;
  //       modifiedRecord._rowIndex = rowIndex;
  //       modifiedRecord._validated = true;

  //       validRecords.push(modifiedRecord);
  //     }
  //   } catch (validationError) {
  //     errors.push({
  //       row: 0,
  //       rowNumber: 0,
  //       message: "Validation Failed",
  //       details:
  //         validationError.message || "An error occurred during validation",
  //       type: "validation_error",
  //       severity: "error",
  //     });
  //   }

  //   return {
  //     hasErrors: errors.length > 0,
  //     errors,
  //     validRecords,
  //     totalRecords: uploadedData.length,
  //     operationType: "modification_strict",
  //   };
  // };

  const validateExistingQuartersStrict = async (uploadedData) => {
    const errors = [];
    const validRecords = [];

    try {
      // Step 1: Check if existing data is loaded
      if (tableRows.length === 0) {
        errors.push({
          row: 0,
          rowNumber: 0,
          message: "No existing data loaded",
          details: "Please use 'View' button to load existing quarters first",
          type: "no_existing_data",
          severity: "error",
        });

        return {
          hasErrors: true,
          errors,
          validRecords: [],
          totalRecords: uploadedData.length,
          operationType: "modification_strict",
        };
      }

      // Step 2: Create map of existing quarters for quick lookup
      const existingQuartersMap = new Map();
      tableRows.forEach((row, index) => {
        const quarterNumber = row.quarters_number?.toString().trim();
        if (quarterNumber) {
          existingQuartersMap.set(quarterNumber, {
            ...row,
            originalIndex: index,
          });
        }
      });

      // Step 3: Define allowed modification fields
      const ALLOWED_MODIFICATION_FIELDS = [
        "floor",
        "street",
        "address",
        "plinth_area",
        "license_fees",
        "service_charge",
        "caution_deposit",
        "swd_charge",
        "garageCharges",
        "quarters_status",
        "isServantQuarters",
        "servantQuartersNo",
        "effectiveFrom",
        "campus",
      ];

      // Step 4: Define read-only fields (cannot be modified)
      const READ_ONLY_FIELDS = [
        "quarters_category",
        "building_number",
        "quarters_number",
        "display_name",
      ];

      // Step 5: Validate each uploaded row
      for (let rowIndex = 0; rowIndex < uploadedData.length; rowIndex++) {
        const row = uploadedData[rowIndex];
        const rowNumber = rowIndex + 1;

        // Extract quarter number for identification
        const uploadedQuarterNumber = row.quarters_number?.toString().trim();

        // Validate quarter number is provided
        if (!uploadedQuarterNumber || uploadedQuarterNumber === "") {
          errors.push({
            row: rowIndex,
            rowNumber: rowNumber,
            message: "QUARTERS NUMBER is required",
            details:
              "Cannot modify a quarter without specifying the quarter number",
            field: "quarters_number",
            type: "missing_quarter_number",
            severity: "error",
          });
          continue;
        }

        // Check if quarter exists in loaded data
        const existingQuarter = existingQuartersMap.get(uploadedQuarterNumber);
        if (!existingQuarter) {
          errors.push({
            row: rowIndex,
            rowNumber: rowNumber,
            message: `❌ NEW ENTRY NOT ALLOWED: Quarter ${uploadedQuarterNumber} not found in existing data`,
            details:
              "For 'Existing' quarters type, you can only modify existing quarters. Use 'New' type to add new quarters.",
            field: "quarters_number",
            type: "new_quarter_not_allowed",
            severity: "error",
          });
          continue;
        }

        // Check for read-only field violations
        const readOnlyViolations = [];
        let hasReadOnlyViolation = false;

        READ_ONLY_FIELDS.forEach((field) => {
          // Only check if the field exists in the uploaded row AND has a value different from existing
          if (
            row.hasOwnProperty(field) &&
            row[field] !== undefined &&
            row[field] !== null &&
            row[field].toString().trim() !== ""
          ) {
            const uploadedValue = row[field]?.toString().trim();
            const existingValue =
              existingQuarter[field]?.toString().trim() || "";

            // Check if user tried to modify a read-only field (only if it's different)
            if (uploadedValue !== existingValue) {
              hasReadOnlyViolation = true;
              readOnlyViolations.push({
                field: field.replace("_", " ").toUpperCase(),
                uploaded: uploadedValue,
                existing: existingValue,
              });
            }
          }
        });

        // Check if any allowed field is being modified
        const modifications = [];

        ALLOWED_MODIFICATION_FIELDS.forEach((field) => {
          // Check if the field exists in the uploaded row AND has a value
          if (
            row.hasOwnProperty(field) &&
            row[field] !== undefined &&
            row[field] !== null &&
            row[field].toString().trim() !== ""
          ) {
            const uploadedValue = row[field]?.toString().trim();
            const existingValue =
              existingQuarter[field]?.toString().trim() || "";

            // Special handling for numeric fields
            if (
              [
                "plinth_area",
                "license_fees",
                "service_charge",
                "caution_deposit",
                "swd_charge",
                "garageCharges",
              ].includes(field)
            ) {
              const uploadedNum = parseFloat(uploadedValue);
              const existingNum =
                existingValue !== "" ? parseFloat(existingValue) : null;

              // Consider it a modification if value changed
              if (
                !isNaN(uploadedNum) &&
                (existingNum === null || uploadedNum !== existingNum)
              ) {
                modifications.push({
                  field: field,
                  uploaded: uploadedValue,
                  existing: existingValue || "0",
                  isModified: true,
                });
              }
            }
            // For dropdown/text fields
            else {
              if (uploadedValue !== existingValue) {
                modifications.push({
                  field: field,
                  uploaded: uploadedValue,
                  existing: existingValue,
                  isModified: true,
                });
              }
            }
          }
        });

        // ✅ CRITICAL FIX: If at least one allowed field is modified, accept the row
        // We don't need to check modifications.length > 0 because we want to allow rows
        // even if they only modify read-only fields (which we already blocked above)

        // Validate numeric fields (only for fields that have values)
        const numericErrors = validateNumericFields(row, rowIndex, rowNumber);
        if (numericErrors.length > 0) {
          errors.push(...numericErrors);
          continue;
        }

        // Validate quarters status (only if provided)
        if (
          row.quarters_status &&
          row.quarters_status.toString().trim() !== ""
        ) {
          const validStatuses = quartersStatusOptions.map((opt) => opt.value);
          if (!validStatuses.includes(row.quarters_status.toString().trim())) {
            errors.push({
              row: rowIndex,
              rowNumber: rowNumber,
              message: `❌ INVALID QUARTERS STATUS: ${row.quarters_status}`,
              details: `Valid statuses are: ${validStatuses.join(", ")}`,
              type: "invalid_status",
              severity: "error",
            });
            continue;
          }
        }

        // Validate isServantQuarters (only if provided)
        if (
          row.isServantQuarters &&
          row.isServantQuarters.toString().trim() !== ""
        ) {
          const validYesNoValues = yesno.map((opt) => opt.value);
          if (
            !validYesNoValues.includes(row.isServantQuarters.toString().trim())
          ) {
            errors.push({
              row: rowIndex,
              rowNumber: rowNumber,
              message: `❌ INVALID IS SERVANT QUARTERS: ${row.isServantQuarters}`,
              details: `Valid values are: ${validYesNoValues.join(", ")}`,
              type: "invalid_servant_quarters",
              severity: "error",
            });
            continue;
          }
        }

        // All validations passed - create modified record
        const modifiedRecord = {
          // Preserve the original key fields and IDs
          id: existingQuarter.id,
          quarters_category: existingQuarter.quarters_category,
          building_number: existingQuarter.building_number,
          quarters_number: existingQuarter.quarters_number,
          display_name: existingQuarter.display_name,

          // Copy all existing fields first
          ...existingQuarter,
        };

        // Apply only the modifications (if any)
        modifications.forEach((mod) => {
          if (mod.field && mod.uploaded) {
            modifiedRecord[mod.field] = mod.uploaded;
          }
        });

        // Clean up any metadata from existing quarter
        delete modifiedRecord.originalIndex;
        delete modifiedRecord._isModification;
        delete modifiedRecord._originalData;
        delete modifiedRecord._modifications;
        delete modifiedRecord._rowIndex;
        delete modifiedRecord._validated;

        // Add new metadata for tracking
        if (modifications.length > 0) {
          modifiedRecord._isModification = true;
          modifiedRecord._originalData = {
            quarters_category: existingQuarter.quarters_category,
            building_number: existingQuarter.building_number,
            quarters_number: existingQuarter.quarters_number,
            display_name: existingQuarter.display_name,
            // Include original values of modified fields
            ...modifications.reduce((acc, mod) => {
              acc[mod.field] = mod.existing;
              return acc;
            }, {}),
          };
          modifiedRecord._modifications = modifications;
        } else {
          // Even if no modifications, we still need to include the record
          // because the user might be uploading the same data (no changes)
          modifiedRecord._isUnchanged = true;
        }

        modifiedRecord._rowIndex = rowIndex;
        modifiedRecord._validated = true;

        validRecords.push(modifiedRecord);
      }
    } catch (validationError) {
      errors.push({
        row: 0,
        rowNumber: 0,
        message: "Validation Failed",
        details:
          validationError.message || "An error occurred during validation",
        type: "validation_error",
        severity: "error",
      });
    }

    return {
      hasErrors: errors.length > 0,
      errors,
      validRecords,
      totalRecords: uploadedData.length,
      operationType: "modification_strict",
    };
  };
  /**
   * @function validateNewQuartersWithDBCheck
   * @async
   * @description Validates new quarters data with database duplication check
   *
   * @param {Array} uploadedData - Array of data objects from Excel
   *
   * @returns {Promise<Object>} Validation result object
   * @property {boolean} hasErrors - Whether validation has errors
   * @property {Array} errors - Array of error objects
   * @property {Array} validRecords - Array of valid records
   * @property {number} totalRecords - Total records processed
   * @property {string} operationType - Type of operation ("new")
   */
  const validateNewQuartersWithDBCheck = async (uploadedData) => {
    const errors = [];
    const validRecords = [];

    try {
      // Process each row individually
      for (let rowIndex = 0; rowIndex < uploadedData.length; rowIndex++) {
        const row = uploadedData[rowIndex];
        const rowNumber = rowIndex + 1;

        // Extract values with proper trimming
        const quarterCategory = row.quarters_category?.toString().trim() || "";
        const buildingNumber = row.building_number?.toString().trim() || "";
        const quarterNumber = row.quarters_number?.toString().trim() || "";

        // --------------------------------------------------------------------
        // STEP 1: Check for missing required fields first
        // --------------------------------------------------------------------
        const missingFields = [];
        if (!quarterCategory) missingFields.push("QUARTERS CATEGORY");
        if (!buildingNumber) missingFields.push("BUILDING NUMBER");
        if (!quarterNumber) missingFields.push("QUARTERS NUMBER");

        if (missingFields.length > 0) {
          errors.push({
            row: rowIndex,
            rowNumber: rowNumber,
            message: `Missing required fields: ${missingFields.join(", ")}`,
            type: "missing_required_field",
            severity: "error",
          });
          continue; // Skip this row, move to next
        }

        // --------------------------------------------------------------------
        // STEP 2: Check if this exact combination exists in database
        // --------------------------------------------------------------------
        let combinationExists = false;

        try {
          // Use validateCombinationAgainstAllAPIs to check if combination exists
          const validation = await validateCombinationAgainstAllAPIs(
            quarterCategory,
            buildingNumber,
            quarterNumber,
          );

          combinationExists = validation.combinationExists === true;

          console.log(`Row ${rowNumber} combination check:`, {
            quarterCategory,
            buildingNumber,
            quarterNumber,
            combinationExists,
            validation,
          });
        } catch (error) {
          console.error("Combination validation error:", error);
          errors.push({
            row: rowIndex,
            rowNumber: rowNumber,
            message: `Error checking combination in database`,
            details: error.message,
            type: "validation_error",
            severity: "error",
          });
          continue;
        }

        // If combination exists, add error and skip
        if (combinationExists) {
          errors.push({
            row: rowIndex,
            rowNumber: rowNumber,
            message: `⚠️ COMBINATION ALREADY EXISTS IN DATABASE`,
            details: `The exact combination (${quarterCategory} / ${buildingNumber} / ${quarterNumber}) already exists.`,
            type: "duplicate_combination",
            severity: "error",
          });
          continue;
        }

        // --------------------------------------------------------------------
        // STEP 3: Check for duplicates within the uploaded file
        // --------------------------------------------------------------------
        const duplicateInFile = uploadedData
          .slice(0, rowIndex)
          .some((prevRow, prevIdx) => {
            const prevCategory =
              prevRow.quarters_category?.toString().trim().toLowerCase() || "";
            const prevBuilding =
              prevRow.building_number?.toString().trim().toLowerCase() || "";
            const prevQuarter =
              prevRow.quarters_number?.toString().trim().toLowerCase() || "";

            return (
              prevCategory === quarterCategory.toLowerCase() &&
              prevBuilding === buildingNumber.toLowerCase() &&
              prevQuarter === quarterNumber.toLowerCase()
            );
          });

        if (duplicateInFile) {
          errors.push({
            row: rowIndex,
            rowNumber: rowNumber,
            message: `Duplicate combination in upload file`,
            details: `This exact combination (${quarterCategory} / ${buildingNumber} / ${quarterNumber}) appears multiple times in the file`,
            type: "duplicate_in_file",
            severity: "error",
          });
          continue;
        }

        // --------------------------------------------------------------------
        // STEP 4: Validate numeric fields (optional)
        // --------------------------------------------------------------------
        const numericErrors = validateNumericFields(row, rowIndex, rowNumber);
        if (numericErrors.length > 0) {
          errors.push(...numericErrors);
          continue;
        }

        // --------------------------------------------------------------------
        // STEP 5: Validate quarters status if provided (optional)
        // --------------------------------------------------------------------
        if (row.quarters_status && row.quarters_status.trim() !== "") {
          const validStatuses = quartersStatusOptions.map((opt) =>
            opt.value?.toLowerCase(),
          );
          if (!validStatuses.includes(row.quarters_status.toLowerCase())) {
            errors.push({
              row: rowIndex,
              rowNumber: rowNumber,
              message: `Invalid QUARTERS STATUS: ${row.quarters_status}`,
              details: `Valid statuses are: ${quartersStatusOptions.map((opt) => opt.value).join(", ")}`,
              type: "invalid_status",
              severity: "error",
            });
            continue;
          }
        }

        // --------------------------------------------------------------------
        // STEP 6: Validate isServantQuarters if provided (optional)
        // --------------------------------------------------------------------
        if (row.isServantQuarters && row.isServantQuarters.trim() !== "") {
          const validYesNoValues = yesno.map((opt) => opt.value?.toLowerCase());
          if (!validYesNoValues.includes(row.isServantQuarters.toLowerCase())) {
            errors.push({
              row: rowIndex,
              rowNumber: rowNumber,
              message: `Invalid IS SERVANT QUARTERS: ${row.isServantQuarters}`,
              details: `Valid values are: ${yesno.map((opt) => opt.value).join(", ")}`,
              type: "invalid_servant_quarters",
              severity: "error",
            });
            continue;
          }
        }

        // --------------------------------------------------------------------
        // STEP 7: ALL VALIDATIONS PASSED - Add to valid records
        // --------------------------------------------------------------------
        validRecords.push({
          ...row,
          _isNew: true,
          _operation: "new",
          _validated: true,
          _validationDetails: {
            quarterCategory,
            buildingNumber,
            quarterNumber,
            validatedAt: new Date().toISOString(),
          },
        });
      }

      console.log("Validation complete - Valid records:", validRecords);
      console.log("Validation complete - Errors:", errors);

      return {
        hasErrors: errors.length > 0,
        errors,
        validRecords,
        totalRecords: uploadedData.length,
        operationType: "new",
      };
    } catch (error) {
      console.error("Validation error:", error);
      return {
        hasErrors: true,
        errors: [
          {
            row: 0,
            rowNumber: 0,
            message: `Validation failed: ${error.message}`,
            type: "validation_error",
            severity: "error",
          },
        ],
        validRecords: [],
        totalRecords: uploadedData.length,
        operationType: "new",
      };
    }
  };

  /**
   * @function showValidationErrors
   * @async
   * @description Displays validation errors in a user-friendly format
   *
   * @param {Object} validationResult - Validation result object
   * @param {Array} uploadedData - Original uploaded data
   *
   * @returns {Promise<void>}
   *
   * @algorithm
   * 1. Format error messages by type and severity
   * 2. Show error dialog with categorized errors
   * 3. Offer option to upload only valid records
   */
  const showValidationErrors = async (validationResult, uploadedData) => {
    const errorCount = validationResult.errors.length;

    // Build HTML content for error dialog
    let htmlContent = `
    <div style="text-align: left;">
      <h4 style="color: #d32f2f; margin-bottom: 15px;">
        ${
          quartersType === "Existing"
            ? "Existing Quarters"
            : "New Quarters Validation"
        }
      </h4>
    `;

    // Group errors by type for better organization
    const errorsByType = validationResult.errors.reduce((acc, error) => {
      const type = error.type || "other";
      if (!acc[type]) {
        acc[type] = [];
      }
      acc[type].push(error);
      return acc;
    }, {});

    // Show critical errors first
    const criticalErrors = [
      "duplicate_in_database",
      "invalid_category",
      "invalid_building",
    ];
    const otherErrorTypes = Object.keys(errorsByType).filter(
      (type) => !criticalErrors.includes(type),
    );

    // Display critical errors
    criticalErrors.forEach((criticalType) => {
      if (errorsByType[criticalType] && errorsByType[criticalType].length > 0) {
        const errorTypeLabel = criticalType
          .replace(/_/g, " ")
          .replace(/\b\w/g, (l) => l.toUpperCase());

        htmlContent += `
        <div style="margin-bottom: 15px;">
          <p style="color: #d32f2f; font-weight: bold; margin-bottom: 10px;">
            ❌ ${errorTypeLabel} ERRORS (${errorsByType[criticalType].length})
          </p>
          <div style="max-height: 150px; overflow-y: auto; background: #ffebee; padding: 10px; border-radius: 4px;">
      `;

        // Show first 5 errors of this type
        errorsByType[criticalType].slice(0, 5).forEach((error) => {
          htmlContent += `
          <div style="margin-bottom: 5px; font-size: 14px;">
            <strong>Row ${error.rowNumber}:</strong> ${error.message}
            ${
              error.details
                ? `<br><small style="color: #666;">${error.details}</small>`
                : ""
            }
          </div>
        `;
        });

        // Show count if more than 5 errors
        if (errorsByType[criticalType].length > 5) {
          htmlContent += `
          <div style="text-align: center; padding: 5px; color: #666; font-style: italic;">
            ... and ${errorsByType[criticalType].length - 5} more errors
          </div>
        `;
        }

        htmlContent += `</div></div>`;
      }
    });

    // Display other errors
    if (otherErrorTypes.length > 0) {
      htmlContent += `
      <div style="margin-bottom: 15px;">
        <p style="color: #ff9800; font-weight: bold; margin-bottom: 10px;">
          ⚠️ OTHER VALIDATION ISSUES (${otherErrorTypes.reduce(
            (sum, type) => sum + errorsByType[type].length,
            0,
          )})
        </p>
        <div style="max-height: 150px; overflow-y: auto; background: #fff3cd; padding: 10px; border-radius: 4px;">
    `;

      otherErrorTypes.forEach((type) => {
        const typeErrors = errorsByType[type];
        const typeLabel = type
          .replace(/_/g, " ")
          .replace(/\b\w/g, (l) => l.toUpperCase());

        htmlContent += `
        <div style="margin-bottom: 8px;">
          <p style="color: #666; font-weight: bold; margin-bottom: 3px;">
            ${typeLabel} (${typeErrors.length})
          </p>
          <div style="padding-left: 15px;">
      `;

        // Show first 3 errors of this type
        typeErrors.slice(0, 3).forEach((error) => {
          htmlContent += `
          <div style="margin-bottom: 3px; font-size: 13px;">
            <strong>Row ${error.rowNumber}:</strong> ${error.message}
            ${error.details ? `<br><small>${error.details}</small>` : ""}
          </div>
        `;
        });

        // Show count if more than 3 errors
        if (typeErrors.length > 3) {
          htmlContent += `
          <div style="font-style: italic; color: #666; font-size: 12px;">
            ... and ${typeErrors.length - 3} more
          </div>
        `;
        }

        htmlContent += `</div></div>`;
      });

      htmlContent += `</div></div>`;
    }

    // Show error dialog with options
    const result = await Swal.fire({
      icon: "error",
      title: "File Upload Failed",
      html: htmlContent,
      width: "550px",
      heightAuto: false, // 👈 important
      padding: "10px", // 👈 reduces height
      showConfirmButton: validationResult.validRecords.length > 0,
      showCancelButton: true,
      cancelButtonText: "Cancel Upload",
      confirmButtonColor: color,
      cancelButtonColor: "#d33",
    });

    // If user chooses to upload valid records only
    if (result.isConfirmed && validationResult.validRecords.length > 0) {
      updateTableWithData(
        validationResult.validRecords,
        validationResult.operationType,
      );
    }
  };

  /**
   * @function validateNumericFields
   * @description Validates all numeric fields in a row
   *
   * @param {Object} row - Data row object
   * @param {number} rowIndex - Row index in uploaded data
   * @param {number} rowNumber - Display row number (1-based)
   *
   * @returns {Array} Array of error objects
   */
  // const validateNumericFields = (row, rowIndex, rowNumber) => {
  //   const errors = [];

  //   // Define numeric fields to validate
  //   const numericFields = [];

  //   // Validate each numeric field
  //   numericFields.forEach((field) => {
  //     const value = row[field.key];

  //     // Skip empty values (optional fields)
  //     if (value !== undefined && value !== null && value !== "") {
  //       const strValue = value.toString().trim();

  //       // Check for valid number format
  //       const isValidNumber = /^-?\d*\.?\d+$/.test(strValue);

  //       if (!isValidNumber) {
  //         errors.push({
  //           row: rowIndex,
  //           rowNumber: rowNumber,
  //           message: `${field.name} must be a valid number`,
  //           details: `Value "${value}" is not a valid number.`,
  //           type: "invalid_numeric_format",
  //           field: field.key,
  //           severity: "error",
  //         });
  //         return;
  //       }

  //       // Check if it's actually a number
  //       const numValue = parseFloat(strValue);
  //       if (isNaN(numValue)) {
  //         errors.push({
  //           row: rowIndex,
  //           rowNumber: rowNumber,
  //           message: `${field.name} must be a valid number`,
  //           details: `Value "${value}" cannot be converted to a number.`,
  //           type: "not_a_number",
  //           field: field.key,
  //           severity: "error",
  //         });
  //         return;
  //       }

  //       // Check for negative numbers
  //       if (numValue < 0) {
  //         errors.push({
  //           row: rowIndex,
  //           rowNumber: rowNumber,
  //           message: `${field.name} cannot be negative`,
  //           details: `Value: ${value}`,
  //           type: "negative_number",
  //           field: field.key,
  //           severity: "error",
  //         });
  //         return;
  //       }

  //       // Check for decimal places (max 2)
  //       if (strValue.includes(".")) {
  //         const decimalParts = strValue.split(".");
  //         if (decimalParts[1].length > 2) {
  //           errors.push({
  //             row: rowIndex,
  //             rowNumber: rowNumber,
  //             message: `${field.name} should have maximum 2 decimal places`,
  //             details: `Value "${value}" has ${decimalParts[1].length} decimal places`,
  //             type: "too_many_decimals",
  //             field: field.key,
  //             severity: "error",
  //           });
  //           return;
  //         }
  //       }

  //       // Check for scientific notation
  //       if (strValue.includes("e") || strValue.includes("E")) {
  //         errors.push({
  //           row: rowIndex,
  //           rowNumber: rowNumber,
  //           message: `${field.name} cannot be in scientific notation`,
  //           details: `Use normal number format instead of "${value}"`,
  //           type: "scientific_notation",
  //           field: field.key,
  //           severity: "error",
  //         });
  //         return;
  //       }

  //       // Check for invalid characters
  //       const invalidChars = /[^0-9.-]/;
  //       if (invalidChars.test(strValue)) {
  //         errors.push({
  //           row: rowIndex,
  //           rowNumber: rowNumber,
  //           message: `${field.name} contains invalid characters`,
  //           details: `Only numbers (0-9), decimal point (.) and minus sign (-) allowed`,
  //           type: "invalid_characters",
  //           field: field.key,
  //           severity: "error",
  //         });
  //         return;
  //       }

  //       // Check for multiple decimal points
  //       const decimalCount = (strValue.match(/\./g) || []).length;
  //       if (decimalCount > 1) {
  //         errors.push({
  //           row: rowIndex,
  //           rowNumber: rowNumber,
  //           message: `${field.name} cannot have multiple decimal points`,
  //           details: `Value "${value}" has ${decimalCount} decimal points`,
  //           type: "multiple_decimals",
  //           field: field.key,
  //           severity: "error",
  //         });
  //         return;
  //       }

  //       // Check for leading/trailing decimal points
  //       if (strValue.startsWith(".") || strValue.endsWith(".")) {
  //         errors.push({
  //           row: rowIndex,
  //           rowNumber: rowNumber,
  //           message: `${field.name} has invalid decimal point position`,
  //           details: `Decimal point cannot be at the beginning or end`,
  //           type: "invalid_decimal_position",
  //           field: field.key,
  //           severity: "error",
  //         });
  //         return;
  //       }

  //       // Check for unreasonably large values
  //       if (numValue > 1000000000) {
  //         // 1 billion
  //         errors.push({
  //           row: rowIndex,
  //           rowNumber: rowNumber,
  //           message: `${field.name} value is too large`,
  //           details: `Value "${value}" exceeds reasonable limit`,
  //           type: "value_too_large",
  //           field: field.key,
  //           severity: "error",
  //         });
  //         return;
  //       }
  //     }
  //   });

  //   return errors;
  // };
  /**
   * @function validateNumericFields
   * @description Validates all numeric fields in a row
   *
   * @param {Object} row - Data row object
   * @param {number} rowIndex - Row index in uploaded data
   * @param {number} rowNumber - Display row number (1-based)
   *
   * @returns {Array} Array of error objects
   */
  const validateNumericFields = (row, rowIndex, rowNumber) => {
    const errors = [];

    // Define numeric fields to validate with their display names
    const numericFields = [
      { key: "garageCharges", name: "Garage Charges" },
      { key: "plinth_area", name: "Plinth Area" },
      { key: "license_fees", name: "License Fees" },
      { key: "service_charge", name: "Service Charge" },
      { key: "caution_deposit", name: "Caution Deposit" },
      { key: "swd_charge", name: "SWD Charge" },
    ];

    // Validate each numeric field
    numericFields.forEach((field) => {
      const value = row[field.key];

      // Skip empty values (optional fields)
      if (value === undefined || value === null || value === "") {
        return;
      }

      const strValue = value.toString().trim();

      // Check for valid number format (allowing decimal point)
      const isValidNumber = /^-?\d*\.?\d+$/.test(strValue);

      if (!isValidNumber) {
        errors.push({
          row: rowIndex,
          rowNumber: rowNumber,
          message: `${field.name} must be a valid number`,
          details: `Value "${value}" is not a valid number.`,
          type: "invalid_numeric_format",
          field: field.key,
          severity: "error",
        });
        return;
      }

      // Check if it's actually a number
      const numValue = parseFloat(strValue);
      if (isNaN(numValue)) {
        errors.push({
          row: rowIndex,
          rowNumber: rowNumber,
          message: `${field.name} must be a valid number`,
          details: `Value "${value}" cannot be converted to a number.`,
          type: "not_a_number",
          field: field.key,
          severity: "error",
        });
        return;
      }

      // Check for negative numbers
      if (numValue < 0) {
        errors.push({
          row: rowIndex,
          rowNumber: rowNumber,
          message: `${field.name} cannot be negative`,
          details: `Value: ${value}`,
          type: "negative_number",
          field: field.key,
          severity: "error",
        });
        return;
      }

      // Check for decimal places (max 2)
      if (strValue.includes(".")) {
        const decimalParts = strValue.split(".");
        if (decimalParts[1].length > 2) {
          errors.push({
            row: rowIndex,
            rowNumber: rowNumber,
            message: `${field.name} should have maximum 2 decimal places`,
            details: `Value "${value}" has ${decimalParts[1].length} decimal places`,
            type: "too_many_decimals",
            field: field.key,
            severity: "error",
          });
          return;
        }
      }

      // Check for scientific notation
      if (strValue.includes("e") || strValue.includes("E")) {
        errors.push({
          row: rowIndex,
          rowNumber: rowNumber,
          message: `${field.name} cannot be in scientific notation`,
          details: `Use normal number format instead of "${value}"`,
          type: "scientific_notation",
          field: field.key,
          severity: "error",
        });
        return;
      }

      // Check for invalid characters
      const invalidChars = /[^0-9.-]/;
      if (invalidChars.test(strValue)) {
        errors.push({
          row: rowIndex,
          rowNumber: rowNumber,
          message: `${field.name} contains invalid characters`,
          details: `Only numbers (0-9), decimal point (.) and minus sign (-) allowed`,
          type: "invalid_characters",
          field: field.key,
          severity: "error",
        });
        return;
      }

      // Check for multiple decimal points
      const decimalCount = (strValue.match(/\./g) || []).length;
      if (decimalCount > 1) {
        errors.push({
          row: rowIndex,
          rowNumber: rowNumber,
          message: `${field.name} cannot have multiple decimal points`,
          details: `Value "${value}" has ${decimalCount} decimal points`,
          type: "multiple_decimals",
          field: field.key,
          severity: "error",
        });
        return;
      }

      // Check for leading/trailing decimal points
      if (strValue.startsWith(".") || strValue.endsWith(".")) {
        errors.push({
          row: rowIndex,
          rowNumber: rowNumber,
          message: `${field.name} has invalid decimal point position`,
          details: `Decimal point cannot be at the beginning or end`,
          type: "invalid_decimal_position",
          field: field.key,
          severity: "error",
        });
        return;
      }

      // Check for unreasonably large values
      if (numValue > 1000000000) {
        // 1 billion
        errors.push({
          row: rowIndex,
          rowNumber: rowNumber,
          message: `${field.name} value is too large`,
          details: `Value "${value}" exceeds reasonable limit`,
          type: "value_too_large",
          field: field.key,
          severity: "error",
        });
        return;
      }
    });

    return errors;
  };
  /**
   * @function updateTableWithData
   * @description Updates table with validated data from Excel upload
   *
   * @param {Array} data - Validated data to add to table
   * @param {string} operationType - Type of operation ("new" or "modification_strict")
   */
  // const updateTableWithData = (data, operationType) => {
  //   if (quartersType === "New") {
  //     // For New quarters, add as new rows
  //     const newRows = data.map((row, index) => {
  //       // Log the row data to debug
  //       console.log("Uploaded row data:", row);

  //       const newRow = {
  //         ...row,
  //         id: `new_${Date.now()}_${index}`,
  //         // Ensure all fields have proper defaults
  //         display_name:
  //           row.display_name || `${row.building_number}-${row.quarters_number}`,
  //         street: row.street || "",
  //         floor: row.floor || "",
  //         plinth_area: row.plinth_area || "",
  //         license_fees: row.license_fees || "",
  //         service_charge: row.service_charge || "",
  //         caution_deposit: row.caution_deposit || "",
  //         swd_charge: row.swd_charge || "",
  //         quarters_status: row.quarters_status || "",
  //         // Handle isServantQuarters - if servantQuartersNo has value, default to "Yes"
  //         isServantQuarters:
  //           row.isServantQuarters ?? (row.servantQuartersNo ? "Yes" : "No"),
  //         servantQuartersNo: row.servantQuartersNo || "",
  //         address: row.address || "",
  //         effectiveFrom: formatDate(row.effectiveFrom) || "",
  //         garageCharges: row.garageCharges || "",
  //       };

  //       console.log("Processed new row:", newRow);
  //       return newRow;
  //     });

  //     setTableRows((prev) => [...prev, ...newRows]);

  //     Swal.fire({
  //       icon: "success",
  //       title: "New Quarters Added",
  //       html: `
  //       <div style="text-align: left;">
  //         <p><strong>Operation:</strong> New Quarters</p>
  //         <p><strong>Records Added:</strong> ${data.length}</p>
  //         <p><strong>Validation:</strong> ✓ All quarters checked against database</p>
  //         <p><strong>Status:</strong> No duplicates found in database</p>
  //       </div>
  //     `,
  //       timer: 2000,
  //       showConfirmButton: false,
  //     });
  //   } else if (quartersType === "Existing") {
  //     // For Existing quarters: Update existing rows ONLY
  //     const updatedRows = [...tableRows];
  //     let modifiedCount = 0;
  //     let skippedCount = 0;

  //     data.forEach((uploadedRow) => {
  //       const existingIndex = updatedRows.findIndex(
  //         (row) =>
  //           row.quarters_number?.toString().trim() ===
  //           uploadedRow.quarters_number?.toString().trim(),
  //       );

  //       if (existingIndex !== -1) {
  //         // Only update allowed fields
  //         const existingRow = updatedRows[existingIndex];

  //         const ALLOWED_FIELDS = [
  //           "plinth_area",
  //           "license_fees",
  //           "service_charge",
  //           "caution_deposit",
  //           "swd_charge",
  //           "quarters_status",
  //           "isServantQuarters", // ADD THIS
  //           "servantQuartersNo", // ADD THIS
  //           "address",
  //           "effectiveFrom",
  //           "garageCharges",
  //           "floor", // ADD THIS if not already there
  //           "street",
  //         ];
  //         console.log("allowed fields: ", ALLOWED_FIELDS);
  //         let wasModified = false;

  //         ALLOWED_FIELDS.forEach((field) => {
  //           const uploadedValue = uploadedRow[field];
  //           if (
  //             uploadedValue !== undefined &&
  //             uploadedValue !== existingRow[field]
  //           ) {
  //             updatedRows[existingIndex][field] = uploadedValue;
  //             wasModified = true;
  //           }
  //         });

  //         if (wasModified) {
  //           modifiedCount++;
  //           updatedRows[existingIndex]._lastModified = new Date().toISOString();
  //           updatedRows[existingIndex]._modifiedByUpload = true;
  //         } else {
  //           skippedCount++;
  //         }
  //       } else {
  //         skippedCount++;
  //       }
  //     });

  //     setTableRows(updatedRows);
  //     console.log("updalted fields: ", updatedRows);
  //     Swal.fire({
  //       icon: "success",
  //       title: "File Updated",
  //       timer: 3000,
  //       showConfirmButton: false,
  //     });
  //   }
  // };

  const updateTableWithData = (data, operationType) => {
    const formatDateToDDMMYYYY = (dateValue) => {
      if (!dateValue) return "";

      try {
        // If it's already in DD-MM-YYYY format, return as is
        if (/^\d{2}-\d{2}-\d{4}$/.test(dateValue)) {
          return dateValue;
        }

        // Handle Excel serial number date
        if (typeof dateValue === "number") {
          // Excel serial date (days since 1900-01-01)
          const excelEpoch = new Date(1899, 11, 30); // Excel's epoch
          const date = new Date(
            excelEpoch.getTime() + dateValue * 24 * 60 * 60 * 1000,
          );

          const day = String(date.getDate()).padStart(2, "0");
          const month = String(date.getMonth() + 1).padStart(2, "0");
          const year = date.getFullYear();
          return `${day}-${month}-${year}`;
        }

        // Handle string dates in various formats
        let parsedDate;

        // Check for YYYY-MM-DD format (from API or input)
        if (/^\d{4}-\d{2}-\d{2}/.test(dateValue)) {
          parsedDate = new Date(dateValue);
        }
        // Check for MM/DD/YYYY or DD/MM/YYYY format
        else if (dateValue.includes("/")) {
          const parts = dateValue.split("/");
          if (parts.length === 3) {
            // Assume DD/MM/YYYY if day > 12, otherwise assume MM/DD/YYYY
            if (parseInt(parts[0]) > 12) {
              // Likely DD/MM/YYYY
              parsedDate = new Date(`${parts[2]}-${parts[1]}-${parts[0]}`);
            } else {
              // Could be MM/DD/YYYY
              parsedDate = new Date(`${parts[2]}-${parts[0]}-${parts[1]}`);
            }
          }
        }
        // Default parse
        else {
          parsedDate = new Date(dateValue);
        }

        // Check if date is valid
        if (parsedDate && !isNaN(parsedDate)) {
          const day = String(parsedDate.getDate()).padStart(2, "0");
          const month = String(parsedDate.getMonth() + 1).padStart(2, "0");
          const year = parsedDate.getFullYear();
          return `${day}-${month}-${year}`;
        }

        return dateValue.toString(); // Return as is if can't parse
      } catch (error) {
        console.warn("Date formatting error:", error);
        return dateValue?.toString() || "";
      }
    };

    if (quartersType === "New") {
      // For New quarters, add as new rows
      const newRows = data.map((row, index) => {
        // Log the row data to debug
        console.log("Processing uploaded row for New quarters:", row);

        // Handle isServantQuarters - ensure it's set correctly
        let isServantQuartersValue = "No"; // Default to "No"

        // Check various possible field names for servant quarters
        if (
          row.isServantQuarters !== undefined &&
          row.isServantQuarters !== null &&
          row.isServantQuarters !== ""
        ) {
          // Convert to string and capitalize first letter for consistency
          const val = row.isServantQuarters.toString().trim().toLowerCase();
          if (val === "yes" || val === "true" || val === "y" || val === "1") {
            isServantQuartersValue = "Yes";
          } else if (
            val === "no" ||
            val === "false" ||
            val === "n" ||
            val === "0"
          ) {
            isServantQuartersValue = "No";
          }
        } else if (
          row.servantQuartersNo &&
          row.servantQuartersNo.toString().trim() !== ""
        ) {
          // If servantQuartersNo has value but isServantQuarters not set, default to "Yes"
          isServantQuartersValue = "Yes";
        }

        // Get campus value - prioritize from row, then from user's campus
        const campusValue = row.campus || userCampusCode || "";

        // Find campus ID if needed (for API submission later)
        let campusId = null;
        if (campusValue) {
          const campusObj = campusOptions.find(
            (item) =>
              item.campusCode === campusValue ||
              item.label === campusValue ||
              item.value === campusValue,
          );
          if (campusObj) {
            campusId = campusObj.value;
          }
        }

        const newRow = {
          // Core required fields
          quarters_category: row.quarters_category || "",
          building_number: row.building_number || "",
          quarters_number: row.quarters_number || "",

          // Display fields
          display_name:
            row.display_name ||
            `${row.building_number || ""}-${row.quarters_number || ""}`,

          // Location fields
          campus: campusValue,
          campusCode: campusValue,
          campusId: campusId,
          street: row.street || "",
          floor: row.floor || "",
          address: row.address || "",

          // Numeric fields - ensure they're strings for table display
          plinth_area: row.plinth_area?.toString() || "",
          license_fees: row.license_fees?.toString() || "",
          service_charge: row.service_charge?.toString() || "",
          caution_deposit: row.caution_deposit?.toString() || "",
          swd_charge: row.swd_charge?.toString() || "",
          garageCharges: row.garageCharges?.toString() || "",

          // Status fields
          quarters_status: row.quarters_status || "",

          // Servant quarters fields
          isServantQuarters: isServantQuartersValue,
          servantQuartersNo: row.servantQuartersNo?.toString() || "",
          effectiveFrom: formatDateToDDMMYYYY(row.effectiveFrom) || "",

          // Metadata
          id: `new_${Date.now()}_${index}_${Math.random().toString(36).substr(2, 5)}`,
          _validated: true,
          _validatedAt: new Date().toISOString(),
          _validatedAgainstDB: true,
          _validationDetails: row._validationDetails || null,
          _isNew: true,
          _operation: "new",
        };

        console.log("Processed new row for table:", newRow);
        return newRow;
      });

      // Update table rows - IMPORTANT: Use functional update to ensure latest state
      setTableRows((prevRows) => {
        const updatedRows = [...prevRows, ...newRows];
        console.log("Table rows after update:", updatedRows);
        return updatedRows;
      });

      // Show success message
      Swal.fire({
        icon: "success",
        title: "New Quarters Added",
        html: `
        <div style="text-align: left;">
          <p><strong>Operation:</strong> New Quarters</p>
          <p><strong>Records Added:</strong> ${data.length}</p>
          <p><strong>Validation:</strong> ✓ All quarters checked against database</p>
          <p><strong>Status:</strong> No duplicates found in database</p>
        </div>
      `,
        timer: 3000,
        showConfirmButton: false,
      });
    } else if (quartersType === "Existing") {
      // For Existing quarters: Update existing rows ONLY
      setTableRows((prevRows) => {
        const updatedRows = [...prevRows];
        let modifiedCount = 0;
        let skippedCount = 0;

        data.forEach((uploadedRow) => {
          const existingIndex = updatedRows.findIndex(
            (row) =>
              row.quarters_number?.toString().trim() ===
              uploadedRow.quarters_number?.toString().trim(),
          );

          if (existingIndex !== -1) {
            // Only update allowed fields
            const existingRow = updatedRows[existingIndex];

            const ALLOWED_FIELDS = [
              "plinth_area",
              "license_fees",
              "service_charge",
              "caution_deposit",
              "swd_charge",
              "quarters_status",
              "isServantQuarters",
              "servantQuartersNo",
              "address",
              "effectiveFrom",
              "garageCharges",
              "floor",
              "street",
              "campus",
            ];

            let wasModified = false;

            ALLOWED_FIELDS.forEach((field) => {
              const uploadedValue = uploadedRow[field]?.toString() || "";
              const existingValue = existingRow[field]?.toString() || "";

              if (uploadedValue !== "" && uploadedValue !== existingValue) {
                updatedRows[existingIndex][field] = uploadedValue;
                wasModified = true;
              }
            });

            if (wasModified) {
              modifiedCount++;
              updatedRows[existingIndex]._lastModified =
                new Date().toISOString();
              updatedRows[existingIndex]._modifiedByUpload = true;
            } else {
              skippedCount++;
            }
          } else {
            skippedCount++;
          }
        });

        console.log("Updated rows after Existing upload:", updatedRows);

        // Show success message after update
        setTimeout(() => {
          Swal.fire({
            icon: "success",
            title: "File Processed",
            html: `
            <div style="text-align: left;">
              <p><strong>Operation:</strong> Existing Quarters</p>
              <p><strong>Records Modified:</strong> ${modifiedCount}</p>
              <p><strong>Records Skipped:</strong> ${skippedCount}</p>
            </div>
          `,
            timer: 3000,
            showConfirmButton: false,
          });
        }, 100);

        return updatedRows;
      });
    }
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
  // ========================================================================
  // UI COMPONENTS AND CONSTANTS
  // ========================================================================

  /**
   * @constant {Object} sectionHeadingStyle
   * @description Style object for section headings
   * @type {Object}
   * @property {string} marginBottom - Bottom margin
   * @property {string} fontSize - Font size
   * @property {string} fontWeight - Font weight
   * @property {string} color - Text color
   */
  const sectionHeadingStyle = {
    marginBottom: "16px",
    fontSize: "18px",
    fontWeight: "600",
    color: "#374151",
  };

  /**
   * @constant {Array} tableColumns
   * @description Table column configuration based on quarters type
   * @memoized Recalculates only when quartersType changes
   *
   * @structure Each column object contains:
   * - id: string - Column identifier (matches data property)
   * - label: string - Column header text
   * - type: string - Data type (text, number)
   * - readOnly: boolean - Whether column is editable
   * - required: boolean - Whether field is required
   * - dropdownSource: string - Source for dropdown values (optional)
   * - validation: Object - Validation rules (optional)
   * - allowAlphaNumeric: boolean - Allow alphanumeric input (optional)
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
          type: "text",
          // dropdownSource: "campus",
          validation: { required: false },
          readOnly: true,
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
   * Handles back navigation
   *
   * @returns {void}
   */
  const handleBack = () => {
    window.history.back();
  };
  const QMS_DELETE = `${HostName}/nocstatusdelete`;
  /**
   * Handles deletion of the current task
   *
   * @async
   * @returns {Promise<void>}
   */
  const handleDeleteTask = async () => {
    try {
      const jwtToken = Cookies.get("HRToken");
      const session_id = Cookies.get("session_id");
      const taskIdToDelete = location.state?.taskId || taskId;

      if (!jwtToken || !session_id || !taskIdToDelete) {
        throw new Error("Missing required information for deletion");
      }

      // Prepare delete payload
      const payloadToEncrypt = {
        token: "HRFGVJISOVp1fncC",
        P_id: session_id,
        process_id: 7, // Quarters master process ID
        task_id: taskIdToDelete,
      };

      const encryptedPayload = await encryptPayloadForGo(payloadToEncrypt);

      // Call delete API
      const response = await fetch(
        QMS_DELETE, //  delete endpoint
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
        throw new Error(`HTTP Error: ${response.status}`);
      }

      const responseData = await response.json();
      const encryptedData = responseData.Data;
      const decryptedData = await decryptData(encryptedData);

      // Check if deletion was successful
      const isSuccess =
        decryptedData?.status === 200 ||
        decryptedData?.Status === 200 ||
        decryptedData?.success === true ||
        decryptedData?.message?.toLowerCase().includes("success");

      Swal.close();

      if (isSuccess) {
        await Swal.fire({
          icon: "success",
          title: "Task Deleted",
          text: "The task has been deleted successfully",
          timer: 1500,
          showConfirmButton: false,
        });

        // Navigate back to dashboard or inbox
        navigate("/HR-INB-001", { replace: true });
      } else {
        throw new Error(decryptedData?.message || "Deletion failed");
      }
    } catch (error) {
      Swal.close();
      console.error("Delete error:", error);

      Swal.fire({
        icon: "error",
        title: "Delete Failed",
        text: error.message || "Failed to delete the task. Please try again.",
        timer: 2000,
        showConfirmButton: false,
      }).then(() => {
        // Navigate back even if deletion failed
        navigate(-1);
      });
    }
  };

  /**
   * @component SectionHeader
   * @description Reusable section header component with icon and title
   *
   * @prop {React.Component} icon - Icon component
   * @prop {string} title - Section title
   * @prop {string} color - Theme color
   * @prop {string} gradient - Gradient style (unused)
   * @prop {string} subtitle - Section subtitle (optional)
   *
   * @returns {JSX.Element} Styled section header
   */
  const SectionHeader = ({ icon: Icon, title, color, gradient, subtitle }) => (
    <Box sx={{ mt: 0, mb: 3 }}>
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          gap: 2,
          mb: 1,
        }}
      >
        {/* Icon container */}
        <Box
          sx={{
            p: 1,
            borderRadius: 3,
            background: color,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: `0 6px 20px ${alpha(color, 0.25)}`,
          }}
        >
          <Icon size={22} sx={{ color: "#fff" }} />
        </Box>

        {/* Title container */}
        <Box>
          <Typography
            variant={"h5"}
            fontWeight={800}
            sx={{
              color: "#0f172a",
              background: color,
              backgroundClip: "text",
              WebkitTextFillColor: "transparent",
              lineHeight: 1.1,
            }}
          >
            {title}
          </Typography>

          {/* Optional subtitle */}
          {subtitle && (
            <Typography
              variant={"body2"}
              sx={{ color: "#64748b", fontWeight: 500, lineHeight: 1.2 }}
            >
              {subtitle}
            </Typography>
          )}
        </Box>
      </Box>

      {/* Decorative line */}
      <Box
        sx={{
          height: 3,
          borderRadius: 2,
          background: color,
          opacity: 0.3,
        }}
      />
    </Box>
  );
  const fieldBoxSx = {
    flex: {
      xs: "0 0 100%", // mobile → 1 per row
      sm: "0 0 50%", // tablet → 2 per row
      md: "0 0 20%", // desktop → 5 per row
    },
    minWidth: 200,
    py: 1,
  };

  // ========================================================================
  // MAIN RENDER
  // ========================================================================

  return (
    <>
      {/* Main container with animated gradient background */}
      <Container maxWidth="xl">
        {/* Process Header Section */}
        <HeaderSection
          processId="7" // Quarters master process ID
          iconConfig={headerIconConfig} // Icon visibility configuration
          showEfileButton={false} // Hide e-file button
        />
        <RemarksAndActions
          remarks={remarks}
          onRemarksChange={setRemarks}
          priority={priority}
          onPriorityChange={setPriority}
          onSave={handleSave}
          onSubmit={handleSubmitData}
          onDelete={handleDeleteTask}
          onCancel={handleBack}
          loading={loading}
          isSavedSuccessfully={false}
          initiator={true}
          draft={false}
          additionalDetails={true}
        />
        <CommentsHistory
          taskId={record?.task_id || initialTaskId} //
          processId={record?.process_id || "7"}
          sessionId={sessionId}
          headerColor={commentsHeaderColor}
        />
        {/* Quarters Type Selection Card */}
        <DependentSectionCard
          color={color} // Theme color
          sx={{
            "&:hover": {
              transform: "translateY(0px)", // Disable hover effect
            },
          }}
        >
          <div>
            <Grid
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "1fr", // Mobile → single column
                sm: "repeat(2, 1fr)", // Small screens → 2 columns
                md: "repeat(3, 1fr)", // Medium → 3 columns
                lg: "repeat(6, 1fr)", // Large → 6 columns (5 fields + button)
              },
              gap: 1,
              alignItems: "center",
            }}
          >
            {/* Quarters Type Dropdown */}

            <Dropdown
              label="Quarters Type"
              options={quatersTypeList.map((item) => ({
                label: item.quarterstype,
                value: item.quarterstype,
                id: item.id,
              }))}
              value={
                quartersType
                  ? {
                      label: quartersType,
                      value: quartersType,
                      id: quatersTypeList.find(
                        (item) => item.quarterstype === quartersType,
                      )?.id,
                    }
                  : null
              }
              onChange={(selected) => {
                if (selected) {
                  setQuartersType(selected.value);
                } else {
                  // Clear all related selections when type is cleared
                  setQuartersType("");
                  setSelectedQuarterCategory(null);
                  setSelectedBuildingNumbers([]);
                  setSelectedQuartersNumber([]);
                  setTableRows([]);
                }
              }}
              multiple={false}
              placeholder="Select Quarters Type"
              loading={loadingQuartersType}
              
            />

            {/* Conditional fields for Existing quarters type */}
            {quartersType === "Existing" && (
              <>
                <Dropdown
                  options={campusOptions}
                  value={(() => {
                    if (!form.campus && !form.campusCode) return null;

                    // Try multiple matching strategies
                    const found = campusOptions.find(
                      (item) =>
                        String(item.value) === String(form.campus) ||
                        String(item.campusCode) === String(form.campus) ||
                        String(item.label) === String(form.campus) ||
                        String(item.value) === String(form.campusCode) ||
                        String(item.campusCode) === String(form.campusCode) ||
                        String(item.label) === String(form.campusCode),
                    );

                    return found || null;
                  })()}
                  onChange={(selected) => {
                    handleDropdownChange("campus", selected);
                  }}
                  label="Campus"
                  loading={loading}
                  name="campus"
                  
                />
                {/* Quarters Category Dropdown */}

                <Dropdown
                  label="Quarters Category"
                  options={quarterCategoryList}
                  value={selectedQuarterCategory}
                  onChange={(selected) => {
                    setSelectedQuarterCategory(selected || null);
                  }}
                  multiple={false}
                  placeholder="Quarters Category"
                 
                />

                {/* Building Name Multi-Select */}

                <MultiSelect
                  label="Building Name"
                  options={buildingNumbers}
                  value={selectedBuildingNumbers}
                  onChange={(newValues) => {
                    setSelectedBuildingNumbers(newValues || []);
                  }}
                  isDisabled={!isBuildingEnabled} // Disabled until category selected
                  placeholder="Select Building"
                  
                />

                {/* Quarters Number Multi-Select */}

                <MultiSelect
                  label="Quarters Number"
                  options={quartersNumber}
                  value={selectedQuartersNumber}
                  onChange={(newValues) => {
                    setSelectedQuartersNumber(newValues || []);
                  }}
                  isDisabled={!isQuartersEnabled} // Disabled until building selected
                  placeholder="Select Quarters"
                 
                />

                {/* View Button - Loads data into table */}
                <Box
                  sx={{ width: "100%", display: "flex", alignItems: "center" }}
                >
                  <ViewButton
                    color={color}
                    onClick={handleAddButtonClick}
                    sx={{ width: "100%", height: "52px" }}
                  >
                    View
                  </ViewButton>
                </Box>

                {/* <ViewButton color={color} onClick={handleAddButtonClick}>
                  View
                </ViewButton> */}
              </>
            )}
          </Grid>
          </div>
          
        </DependentSectionCard>

        {/* Add/Edit Form Section (Conditional) */}
        {quartersType && (
          <AnimatedSlide
            direction="up"
            in={isFormOpen}
            unmountOnExit
            timeout={500}
          >
            <DependentSectionCard headerColor={color}>
              {/* Form Header */}
              <SectionHeader
                icon={AddIcon}
                title={isEditing ? "Edit Quarter" : "Add New Quarter"}
                color={color}
                subtitle={
                  isEditing
                    ? "Modify quarter details"
                    : "Enter details for the new quarter"
                }
              />

              {/* Form Fields Grid */}

              <Grid container spacing={3}>
                {/* Quarters Category Field */}
                <Grid item xs={12} sm={6} md={3}>
                  <Dropdown
                    options={campusOptions}
                    value={
                      form.campus
                        ? campusOptions.find(
                            (item) => item.value === form.campus,
                          ) || null
                        : null
                    }
                    onChange={(selected) =>
                      handleDropdownChange("campus", selected)
                    }
                    label="Campus"
                    loading={loading}
                    name="campus"
                    sx={{
                      "& .MuiOutlinedInput-root": {
                        height: "52px",
                        width: "290px",
                      },
                    }}
                  />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <TextField
                    label="Quarters Category"
                    name="quarters_category"
                    value={form.quarters_category}
                    onChange={handleFormChange}
                    fullWidth
                    required
                    disabled={isEditing} // Disabled in edit mode (key field)
                  />
                </Grid>

                {/* Building Number Field */}
                <Grid item xs={12} sm={6} md={3}>
                  <TextField
                    label="Building Number"
                    name="building_number"
                    value={form.building_number}
                    onChange={handleFormChange}
                    fullWidth
                    required
                    disabled={isEditing} // Disabled in edit mode (key field)
                  />
                </Grid>

                {/* Quarters Number Field */}
                <Grid item xs={12} sm={6} md={3}>
                  <TextField
                    label="Quarters Number"
                    name="quarters_number"
                    value={form.quarters_number}
                    onChange={handleFormChange}
                    fullWidth
                    required
                    disabled={isEditing} // Disabled in edit mode (key field)
                  />
                </Grid>

                {/* Display Name Field */}
                <Grid item xs={12} sm={6} md={3}>
                  <TextField
                    label="Display Name"
                    name="display_name"
                    value={form.display_name}
                    onChange={handleFormChange}
                    fullWidth
                    disabled={isEditing} // Disabled in edit mode for Existing quarters
                  />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Dropdown
                    label="Is Servant Quarters"
                    options={yesno} // Pass the yesNo array directly
                    value={
                      form.isServantQuarters
                        ? yesno.find(
                            (item) => item.value === form.isServantQuarters,
                          ) || null
                        : null
                    }
                    onChange={(selected) => {
                      setForm({
                        ...form,
                        isServantQuarters: selected ? selected.value : "",
                      });
                    }}
                    multiple={false}
                    placeholder="Select Value"
                    loading={loading} // Use correct loading state
                    sx={{
                      "& .MuiOutlinedInput-root": {
                        height: "52px",
                        width: "290px",
                      },
                    }}
                  />
                </Grid>

                {form.isServantQuarters === "Yes" && (
                  <>
                    <Grid item xs={12} sm={6} md={3}>
                      <TextField
                        label="Servant Quarters No"
                        name="servantQuartersNo"
                        value={form.servantQuartersNo}
                        onChange={handleFormChange}
                        fullWidth
                      />
                    </Grid>
                  </>
                )}

                {/* Floor Dropdown */}
                <Grid item xs={12} sm={6} md={3}>
                  <Dropdown
                    label="Floor"
                    options={floorList}
                    value={
                      form.floor
                        ? floorList.find(
                            (item) => item.floor_name === form.floor,
                          ) || null
                        : null
                    }
                    onChange={(selected) => {
                      setForm({
                        ...form,
                        floor: selected ? selected.floor_name : "",
                      });
                    }}
                    multiple={false}
                    placeholder="Select Floor"
                    loading={loadingFloor}
                    sx={{
                      "& .MuiOutlinedInput-root": {
                        height: "52px",
                        width: "290px",
                      },
                    }}
                  />
                </Grid>

                {/* Street Field */}
                <Grid item xs={12} sm={6} md={3}>
                  <TextField
                    label="Address"
                    name="address"
                    value={form.address}
                    onChange={handleFormChange}
                    fullWidth
                  />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <TextField
                    label="Street"
                    name="street"
                    value={form.street}
                    onChange={handleFormChange}
                    fullWidth
                  />
                </Grid>

                {/* Plinth Area Field */}
                <Grid item xs={12} sm={6} md={3}>
                  <TextField
                    label="Plinth Area (sqft)"
                    name="plinth_area"
                    value={form.plinth_area}
                    onChange={handleFormChange}
                    fullWidth
                    error={
                      !!validateNumericField("plinth_area", form.plinth_area)
                    }
                    helperText={validateNumericField(
                      "plinth_area",
                      form.plinth_area,
                    )}
                  />
                </Grid>

                {/* License Fees Field */}
                <Grid item xs={12} sm={6} md={3}>
                  <TextField
                    label="License Fees (₹)"
                    name="license_fees"
                    value={form.license_fees}
                    onChange={handleFormChange}
                    fullWidth
                    error={
                      !!validateNumericField("license_fees", form.license_fees)
                    }
                    helperText={validateNumericField(
                      "license_fees",
                      form.license_fees,
                    )}
                  />
                </Grid>

                {/* Service Charge Field */}
                <Grid item xs={12} sm={6} md={3}>
                  <TextField
                    label="Service Charge (₹)"
                    name="service_charge"
                    value={form.service_charge}
                    onChange={handleFormChange}
                    fullWidth
                    error={
                      !!validateNumericField(
                        "service_charge",
                        form.service_charge,
                      )
                    }
                    helperText={validateNumericField(
                      "service_charge",
                      form.service_charge,
                    )}
                  />
                </Grid>

                {/* Caution Deposit Field */}
                <Grid item xs={12} sm={6} md={3}>
                  <TextField
                    label="Caution Deposit (₹)"
                    name="caution_deposit"
                    value={form.caution_deposit}
                    onChange={handleFormChange}
                    fullWidth
                    error={
                      !!validateNumericField(
                        "caution_deposit",
                        form.caution_deposit,
                      )
                    }
                    helperText={validateNumericField(
                      "caution_deposit",
                      form.caution_deposit,
                    )}
                  />
                </Grid>

                {/* SWD Charge Field */}
                <Grid item xs={12} sm={6} md={3}>
                  <TextField
                    label="SWD Charge (₹)"
                    name="swd_charge"
                    value={form.swd_charge}
                    onChange={handleFormChange}
                    fullWidth
                    error={
                      !!validateNumericField("swd_charge", form.swd_charge)
                    }
                    helperText={validateNumericField(
                      "swd_charge",
                      form.swd_charge,
                    )}
                  />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <TextField
                    label="Garage Charges (₹)"
                    name="garageCharges"
                    value={form.garageCharges}
                    onChange={handleFormChange}
                    fullWidth
                    error={
                      !!validateNumericField(
                        "garageCharges",
                        form.garageCharges,
                      )
                    }
                    helperText={validateNumericField(
                      "garageCharges",
                      form.garageCharges,
                    )}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <DatePickerField
                    label="Effective From"
                    name="effectiveFrom"
                    value={form.effectiveFrom}
                    onChange={handleDateChange}
                  />
                </Grid>
                {/* Quarters Status Dropdown */}
                <Grid item xs={12} sm={6} md={3}>
                  <Dropdown
                    options={quartersStatusOptions}
                    value={
                      form.quarters_status
                        ? {
                            label: form.quarters_status,
                            value: form.quarters_status,
                          }
                        : null
                    }
                    onChange={(selected) =>
                      handleDropdownChange("quarters_status", selected)
                    }
                    label="Quarters Status"
                    placeholder="Select Status"
                    loading={loadingStatus}
                    name="quarters_status"
                    sx={{
                      "& .MuiOutlinedInput-root": {
                        height: "52px",
                        borderRadius: "6px",
                        width: "290px",
                      },
                    }}
                  />
                </Grid>
              </Grid>

              {/* Form Action Buttons */}
              <Box
                sx={{
                  mt: 4,
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: 2,
                }}
              >
                <CancelButton
                  onClick={handleFormCancel}
                  color={color}
                  variant="outlined"
                >
                  Cancel
                </CancelButton>
                <SaveButton onClick={handleFormSave} color={color}>
                  {isEditing ? "Update Quarter" : "Add Quarter"}
                </SaveButton>
              </Box>
            </DependentSectionCard>
          </AnimatedSlide>
        )}

        {/* Table Section (Conditional) */}
        {quartersType && (
          <>
            <DependentSectionCard
              color={color}
              sx={{
                "&:hover": {
                  transform: "translateY(0px)",
                },
              }}
            >
              {/* Collapsible table section */}
              <Collapse in={openQd}>
                <CommonDataTable
                  columns={tableColumns} // Dynamic columns based on quarters type
                  data={tableRows} // Table data
                  formFields={[]} // No inline form fields
                  onAddClick={() => setIsFormOpen(true)} // Open add form
                  onSubmit={handleSubmit} // Handle inline edits
                  onDelete={handleDeleteRow} // Handle row deletion
                  color={color} // Theme color
                  onEditClick={handleEditClick} // Handle edit button click
                  enableActions={true} // Enable row actions
                  searchable // Enable table search
                  showAddButton={quartersType === "New"} // Show add button for New quarters only
                  showExportButton={true} // Enable Excel export
                  showUploadButton={true} // Enable Excel upload
                  onUpload={handleExcelUpload} // Handle file upload
                  uploadButtonLabel="Upload Excel Template"
                  exportButtonLabel="Download Excel Template"
                  excelFileName="QMS_Estate_Master"
                  fetchDropdownValues={fetchAllDropdownValues} // Fetch dropdown values for inline editing
                />
              </Collapse>
            </DependentSectionCard>
          </>
        )}
      </Container>
    </>
  );
};

/**
 * @exports QmsMaster
 * @default
 * @description Default export of the Quarters Master component
 */
export default QmsMasterAdditionalDetails;
