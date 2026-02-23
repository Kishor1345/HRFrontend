/**
 * @fileoverview QMS Criteria Master Additional Details Management Component
 * @module QmsCriteriaMasterAdditionalDetails
 * 
 * @description
 * This component provides an advanced interface for managing QMS (Quality Management System) Criteria Master
 * additional details within workflow tasks. It allows users to edit, add, and delete criteria entries
 * with associated Great Pay (GP) and Level configurations, specifically designed for task processing
 * from the inbox with additional details requirements.
 * 
 * Key Features:
 * - Edit and manage criteria entries with GP and Level mappings
 * - Add/delete rows dynamically in an editable table format
 * - Fetch and display existing criteria data for specific tasks
 * - Support for draft saving and final submission from inbox
 * - Integration with comments and approval history
 * - Multi-select functionality for GP and Level fields
 * - Delete functionality for tasks and individual rows
 * - Form validation and error handling
 * - Back navigation and task cancellation support
 * 
 * Component Flow:
 * 1. Fetches criteria details for the specific task on mount
 * 2. Loads GP and Level dropdown data from APIs
 * 3. Renders editable table for criteria management
 * 4. Provides remarks and priority management section
 * 5. Displays comments and approval history
 * 6. Supports save, submit, delete, and cancel operations
 * 
 * Security:
 * - Uses JWT token and session ID from browser cookies
 * - All API payloads are encrypted/decrypted before transmission
 * - Task-specific access control through session validation
 * - Role-based access control for operations
 * 
 * @author
 * Dinesh Ram G
 * 
 * @version 1.0.0
 * @since 16-12-2025
 */

import React, { useEffect, useState, useMemo } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
    Box,
    Container,
    IconButton,
    Collapse,
} from "@mui/material";
import { ExpandMore as ExpandMoreIcon } from "@mui/icons-material";
import { gradientFlow } from "src/components/ui/InfoCards";
import DependentSectionCard from "../../../components/ui/TopColorCard";
import HeaderSection from "../../../components/Process/HeaderSection";
import Swal from "sweetalert2";
import CommonDataTable from "../../../components/ui/TableDataWithEditDelete";
import CommentsHistory from "../../../components/Process/CommentsSection";
import RemarksAndActions from "src/components/Process/RemarksSections_Additional";

import {
    decryptData,
    encryptPayloadForGo,
} from "src/components/Encryption/EncryptionKey";
import Cookies from "js-cookie";
import { CRITERIA_DATA_FETCH_APPROVAL, CRITERIA_INSERT_API, GREATPAY_LEVEL_API, QMS_DELETE } from "./HR-CRM-003";

/**
 * QmsCriteriaMasterAdditionalDetails Component
 * 
 * @returns {JSX.Element} QMS Criteria Master additional details management interface
 */
const QmsCriteriaMasterAdditionalDetails = () => {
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

    /** @type {[boolean, Function]} Collapse state for Criteria Details section */
    const [openQd, setOpenQd] = useState(true);

    /** @type {[string, Function]} Remarks/notes for the form submission */
    const [remarks, setRemarks] = useState("");

    /** @type {[string, Function]} Priority level for the task */
    const [priority, setPriority] = useState();

    /** @type {[boolean, Function]} Loading state for operations */
    const [loading, setLoading] = useState(false);

    /** @type {[string, Function]} Name of the current process */
    const [processName, setProcessName] = useState("");

    /** @type {[string, Function]} Reference ID for the task */
    const [refId, setRefId] = useState("");

    /** @type {Object} Location object containing current route information */
    const location = useLocation();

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

    /** @type {Object} State passed from previous navigation */
    const { taskId: initialTaskId } = location.state || {};

    /** @type {[Object, Function]} Task information object */
    const [taskInfo, setTaskInfo] = useState({
        taskId: initialTaskId || "",
        processId: "",
        taskStatusId: null,
        priority: "17",
        activitySeqNo: 0,
    });

    /* ------------------------------------------------------------------
     * Dropdown Data State Management
     * ------------------------------------------------------------------ */

    /** @type {[Array<Object>, Function]} Great Pay (GP) dropdown options */
    const [greatPay, setGreatPay] = useState([{
        id: "",
        value: "",
        label: ""
    }]);

    /** @type {[Array<Object>, Function]} Level dropdown options */
    const [level, setlevel] = useState([{
        id: "",
        value: "",
        label: ""
    }]);

    /* ------------------------------------------------------------------
     * Route and Data State Management
     * ------------------------------------------------------------------ */

    /** @type {string} Current route path */
    const path = location.pathname;

    /** @type {[Array<Object>, Function]} List of criteria details */
    const [criteriaDetails, setCriteriaDetails] = useState([]);

    /** @type {[string, Function]} Error message state */
    const [error, setError] = useState(null);

    /** @type {string} Primary color for UI theming (purple) */
    const color = "#9c27b0";

    /* ------------------------------------------------------------------
     * API Functions
     * ------------------------------------------------------------------ */

    /**
     * Fetches criteria details for the current task
     * 
     * @async
     * @returns {Promise<void>}
     */
    const fetchCriteriaDetails = async () => {
        const rawPayload = {
            token: "HRFGVJISOVp1fncC",
            P_id: sessionId,
            task_id: location.state.taskId,
        }
        const encryptedPayload = await encryptPayloadForGo(rawPayload);

        const response = await fetch(CRITERIA_DATA_FETCH_APPROVAL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${jwtToken}`,
            },
            body: JSON.stringify({ Data: encryptedPayload }),
        });

        const encryptedResponse = await response.json();
        const decryptedObj = await decryptData(encryptedResponse.Data);
        const responseList = decryptedObj.data.records;

        // Set criteria data if available
        if (responseList && responseList.length > 0) {
            setCriteriaDetails(responseList[0].criteria);
            setPriority(responseList[0].priority.toString() || "");
            setRefId(responseList[0].reference_no || "");
        }

        // Extract and set task information
        const activitySeqNo = parseInt(responseList[0].activity_seq_no) || 0;
        const currentActivity = activitySeqNo;

        setTaskInfo((prev) => ({
            ...prev,
            taskId: responseList[0].task_id,
            processId: responseList[0].process_id || "",
            taskStatusId: responseList[0].task_status_id || null,
            priority: responseList[0].priority?.toString() || "17",
            activitySeqNo: responseList[0].activity_seq_no,
            currentActivity: currentActivity,
        }));
        setLoading(false);
    };

    /**
     * Fetches Great Pay or Level dropdown data based on CPC ID
     * 
     * @async
     * @param {string} cpcId - The CPC ID to fetch data for ("6" for GP, "7" for Level)
     * @returns {Promise<void>}
     */
    const fetchGreatPayLevel = async (cpcId) => {
        const rawPayload = {
            token: "HRFGVJISOVp1fncC",
            P_id: sessionId,
            cpc: cpcId
        }
        const encryptedPayload = await encryptPayloadForGo(rawPayload);

        const response = await fetch(GREATPAY_LEVEL_API, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${jwtToken}`,
            },
            body: JSON.stringify({ Data: encryptedPayload }),
        });

        const encryptedResponse = await response.json();
        const decryptedObj = await decryptData(encryptedResponse.Data);
        const responseList = decryptedObj.data.records;

        // Set data based on CPC ID
        if (cpcId === "6") {
            setGreatPay(
                responseList.map(item => ({
                    id: item.id,
                    value: String(item.id),
                    label: item.name
                }))
            );
        }
        else if (cpcId === "7") {
            setlevel(
                responseList.map(item => ({
                    id: item.id,
                    value: String(item.id),
                    label: item.name
                }))
            )
        }
        setLoading(false);
    };

    /* ------------------------------------------------------------------
     * UI Styling Constants
     * ------------------------------------------------------------------ */

    /** @type {Object} Style object for section headings */
    const sectionHeadingStyle = {
        marginBottom: "16px",
        fontSize: "18px",
        fontWeight: "600",
        color: "#374151",
    };

    /* ------------------------------------------------------------------
     * Table Configuration
     * ------------------------------------------------------------------ */

    /** @type {Array<Object>} Column configuration for criteria data table */
    const tableColumns = [
        { id: "criteria_id", label: "Criteria" },
        { id: "description", label: "Description" },
        { id: "greatpay", label: "GP" },
        { id: "level", label: "Level" },
    ];

    /** @type {Array<Object>} Form field configuration for edit/add operations */
    const formFields = [
        { id: "criteria_id", label: "Criteria", type: "text" },
        { id: "description", label: "Description", type: "text" },
        {
            id: "greatpay",
            label: "GP",
            type: "multiSelectWithoutCheckbox",
            options: greatPay,
        },
        {
            id: "level",
            label: "Level",
            type: "multiSelectWithoutCheckbox",
            options: level,
        },
    ];

    /* ------------------------------------------------------------------
     * Event Handlers
     * ------------------------------------------------------------------ */

    /**
     * Handles form submission for new or edited criteria entries
     * 
     * @param {Object} values - The form values to submit
     * @param {string|null} editIndex - The index being edited, or null for new entry
     * @returns {void}
     */
    const handleSubmit = (values, editIndex) => {
        // Convert array values to comma-separated strings for multi-select fields
        const cleanedValues = { ...values };

        Object.keys(cleanedValues).forEach(key => {
            const val = cleanedValues[key];

            if (Array.isArray(val)) {
                cleanedValues[key] = val.join(", ");
            }
        });

        // Remove search helper fields from the values
        Object.keys(cleanedValues).forEach(key => {
            if (key.endsWith("_search")) {
                delete cleanedValues[key];
            }
        });

        // Update existing entry or add new entry
        if (editIndex !== null) {
            const updated = [...criteriaDetails];
            updated[editIndex] = cleanedValues;
            setCriteriaDetails(updated);
        } else {
            setCriteriaDetails([...criteriaDetails, cleanedValues]);
        }
    };

    /**
     * Handles deletion of a criteria row
     * 
     * @param {number} index - The index of the row to delete
     * @returns {void}
     */
    const handleDeleteRow = (index) => {
        setCriteriaDetails(prev => prev.filter((_, i) => i !== index));
    };

    /**
     * Handles deletion of the entire task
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
                } catch { }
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

    /* ------------------------------------------------------------------
     * Effect Hooks
     * ------------------------------------------------------------------ */

    /**
     * Effect hook to fetch data on component mount
     */
    useEffect(() => {
        fetchCriteriaDetails();
        fetchGreatPayLevel("6");
        fetchGreatPayLevel('7');
    }, []);

    /* ------------------------------------------------------------------
     * Payload Creation Functions
     * ------------------------------------------------------------------ */

    /**
     * Creates the appropriate payload object for save/submit operations
     * 
     * @param {number} taskStatusId - The task status ID (22 for draft, 4 for submit)
     * @returns {Object|null} The raw payload object for API request
     */
    const payloadForSave = (taskStatusId) => {
        // Draft save payload (taskStatusId = 22)
        if (taskStatusId === 22) {
            const rawPayload = {
                task_id: location.state.taskId,
                reference_no: refId,
                typeofsubmit: "draft",
                process_id: 6,
                criteria_data: criteriaDetails.map((item) => ({
                    criteria_id: item.criteria_id,
                    description: item.description,
                    cpc_ids: [
                        ...(item.greatpay
                            ? item.greatpay
                                .split(",")
                                .map(id => Number(id.trim()))
                                .filter(Number.isFinite)
                            : []),

                        ...(item.level
                            ? item.level
                                .split(",")
                                .map(id => Number(id.trim()))
                                .filter(Number.isFinite)
                            : [])
                    ]
                })),
                status: 1,
                assign_to: employeeId,
                assigned_role: null,
                task_status_id: taskStatusId,
                activity_seq_no: taskInfo.activitySeqNo,
                p_current_activity_seq_no: taskInfo.currentActivity,
                p_is_task_return: 0,
                p_is_task_approved: 0,
                email_flag: 1,
                template_id: null,
                reject_flag: 0,
                reject_role: null,
                status_flag: 1,
                badge: 1,
                priority: Number(priority),
                starred: 0,
                user_id: employeeId,
                remarks: remarks,
                user_role: role,
                updated_by: employeeId,
                token: "HRFGVJISOVp1fncC",
                P_id: sessionId
            };
            return rawPayload;
        }

        // Final submit payload (taskStatusId = 4)
        if (taskStatusId === 4) {
            const rawPayload = {
                task_id: location.state.taskId,
                reference_no: refId,
                typeofsubmit: "submit",
                process_id: 6,
                criteria_data: criteriaDetails.map((item) => ({
                    criteria_id: item.criteria_id,
                    description: item.description,
                    cpc_ids: [
                        ...(item.greatpay
                            ? item.greatpay
                                .split(",")
                                .map(id => Number(id.trim()))
                                .filter(Number.isFinite)
                            : []),

                        ...(item.level
                            ? item.level
                                .split(",")
                                .map(id => Number(id.trim()))
                                .filter(Number.isFinite)
                            : [])
                    ]
                })),
                status: 1,
                assign_to: employeeId,
                assigned_role: null,
                task_status_id: 10, // Note: Different status ID for additional details submission
                activity_seq_no: taskInfo.activitySeqNo,
                p_current_activity_seq_no: taskInfo.currentActivity,
                p_is_task_return: 0,
                p_is_task_approved: 1,
                email_flag: 1,
                template_id: null,
                reject_flag: 0,
                reject_role: null,
                status_flag: 1,
                badge: 1,
                priority: Number(priority),
                starred: 0,
                user_id: employeeId,
                remarks: remarks,
                user_role: role,
                updated_by: employeeId,
                token: "HRFGVJISOVp1fncC",
                P_id: sessionId
            }
            return rawPayload;
        }
    };

    /* ------------------------------------------------------------------
     * Action Handlers
     * ------------------------------------------------------------------ */

    /**
     * Saves the form as draft or submits it based on task status ID
     * 
     * @async
     * @param {number} taskStatusId - Task status ID (22 for draft, 4 for submit)
     * @returns {Promise<Object>} API response object
     */
    const saveAsDraftAndSubmit = async (taskStatusId) => {
        // Validation for criteria details
        if (criteriaDetails.length === 0) {
            Swal.fire({
                title: "Required Fields Missing",
                text: "Criteria Details is required...",
                icon: "warning",
            });
            return;
        }

        const rawPayload = payloadForSave(taskStatusId);

        // Validation for remarks on final submission
        if (remarks === "" && taskStatusId === 4) {
            Swal.fire({
                title: "Required Fields Missing",
                text: "Remark is required...",
                icon: "warning",
            });
            return;
        }

        try {
            const encryptedPayload = await encryptPayloadForGo(rawPayload);

            const response = await fetch(CRITERIA_INSERT_API, {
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
            const setMesage = decryptedApiResponse.message;

            // Show success message based on action type
            Swal.fire({
                title: taskStatusId === 22 ? "Draft Saved!" : "Submitted!",
                text: setMesage,
                icon: "success",
                timer: 3000,
                showConfirmButton: false,
            });

            // Navigate to inbox after successful submit
            if (taskStatusId === 4) {
                navigate("/HR-INB-001");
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

    /* ------------------------------------------------------------------
     * Main Component Render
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
                {/* Header section with process-specific icons and title */}
                <HeaderSection
                    processId='6'
                    onProcessNameLoaded={(name) => setProcessName(name)}
                    title={`${processName} Additional Details`}
                    iconConfig={headerIconConfig}
                    showEfileButton={false}
                />

                {/* Remarks and Actions section with save, submit, delete, and cancel buttons */}
                <RemarksAndActions
                    remarks={remarks}
                    onRemarksChange={setRemarks}
                    priority={priority}
                    onPriorityChange={setPriority}
                    onSave={() => saveAsDraftAndSubmit(22)}
                    onSubmit={() => saveAsDraftAndSubmit(4)}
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

                {/* Criteria Details Section Card */}
                <DependentSectionCard color={color} sx={{
                    "&:hover": {
                        transform: "translateY(0px)"
                    },
                }}>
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
                        <h3 style={sectionHeadingStyle}>Criteria Details</h3>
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
                        {/* Editable criteria data table */}
                        <CommonDataTable
                            columns={tableColumns}
                            data={criteriaDetails}
                            formFields={formFields}
                            onSubmit={handleSubmit}
                            onDelete={handleDeleteRow}
                            color="#9c27b0"
                            enableActions
                            searchable
                            showAddButton
                        />
                    </Collapse>
                </DependentSectionCard>
            </Container>
        </>
    );
};

export default QmsCriteriaMasterAdditionalDetails;