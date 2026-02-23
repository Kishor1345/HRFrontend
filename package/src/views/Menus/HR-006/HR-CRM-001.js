/**
 * @fileoverview QMS Criteria Master Management Component
 * @module QmsCriteriaMaster
 * 
 * @description
 * This component provides a comprehensive interface for managing QMS (Quality Management System) Criteria Master data.
 * It allows users to create, edit, and delete criteria records with associated Great Pay (GP) and Level configurations.
 * The component supports both form submission and inbox task processing workflows.
 * 
 * Key Features:
 * - Create and edit criteria entries with GP and Level mappings
 * - Add/delete rows dynamically in a table format
 * - Fetch existing criteria data for editing
 * - Support for draft saving and final submission
 * - Integration with inbox system for task processing
 * - Multi-select functionality for GP and Level fields
 * - Delete functionality for tasks and individual rows
 * - Form validation and error handling
 * 
 * Component Flow:
 * 1. Fetch GP and Level dropdown data on component mount
 * 2. Load existing criteria data based on route path
 * 3. Render editable table for criteria management
 * 4. Handle form submissions for new/edit operations
 * 5. Support draft saving and final submission
 * 6. Provide delete functionality for tasks and rows
 * 
 * Security:
 * - Uses JWT token and session ID from browser cookies
 * - All API payloads are encrypted/decrypted before transmission
 * - Session validation for data access
 * - Role-based access control
 * 
 * @author
 * Dinesh Ram G
 * 
 * @version 1.0.0
 * @since 15-01-2025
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
import RemarksAndActions from "../../../components/Process/RemarksSectionNoPreview";
import RemarksAndActionsWithDelete from "../../../components/Process/RemarksSectionNoPreview";
import Swal from "sweetalert2";
import CommonDataTable from "../../../components/ui/TableDataWithEditDelete";
import { GREATPAY_LEVEL_API, CRITERIA_DATA_FETCH, CRITERIA_EXISTING_DATA_FETCH, CRITERIA_INSERT_API, QMS_DELETE } from "./HR-CRM-003";
import {
    decryptData,
    encryptPayloadForGo,
} from "src/components/Encryption/EncryptionKey";
import Cookies from "js-cookie";

/**
 * QmsCriteriaMaster Component
 * 
 * @returns {JSX.Element} QMS Criteria Master management interface
 */
const QmsCriteriaMaster = () => {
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
    const [priority, setPriority] = useState("17");

    /** @type {[Object, Function]} Response data from draft saves */
    const [responseDataFetch, setResponseDataFetch] = useState({
        responseTaskId: null,
        responseRefNo: null,
    });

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
     * Route and UI Constants
     * ------------------------------------------------------------------ */

    /** @type {string} Current route path */
    const path = location.pathname;

    /** @type {string} Primary color for UI theming (purple) */
    const color = "#9c27b0";

    /* ------------------------------------------------------------------
     * API Functions
     * ------------------------------------------------------------------ */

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
    };

    /**
     * Fetches criteria details based on current route path
     * 
     * @async
     * @returns {Promise<void>}
     */
    const fetchCriteriaDetails = async () => {
        let url;
        let rawPayload;

        // Determine API endpoint and payload based on route
        if (path === "/HR-CRM-004") {
            rawPayload = {
                token: "HRFGVJISOVp1fncC",
                P_id: sessionId,
                task_id: location.state.taskId || null,
            }
            url = CRITERIA_DATA_FETCH;
        } else {
            rawPayload = {
                token: "HRFGVJISOVp1fncC",
                P_id: sessionId,
            }
            url = CRITERIA_EXISTING_DATA_FETCH;
        }

        const encryptedPayload = await encryptPayloadForGo(rawPayload);

        const response = await fetch(url, {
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

            // Set priority for inbox tasks
            if (path === "/HR-CRM-004") {
                setPriority(responseList[0].priority.toString() || "");
            }
        }

        // Handle process ongoing warnings
        if (decryptedObj.process !== "" && path === "/HR-CRM-004") {
            Swal.fire({
                title: "Process Ongoing!",
                text: decryptedObj.process,
                icon: "warning",
                showConfirmButton: true,
                showCancelButton: true,
                confirmButtonText: "Yes",
                cancelButtonText: "No",
                allowOutsideClick: false,
                allowEscapeKey: false
            }).then((result) => {
                if (result.dismiss === Swal.DismissReason.cancel) {
                    // Delete task if user chooses to cancel
                    handleDelete();
                    setCriteriaDetails([]);
                }
            });
        }
        else if (responseList[0].process !== "" && path !== "/HR-CRM-004") {
            Swal.fire({
                title: "Process Ongoing!",
                text: responseList[0].process,
                icon: "warning",
                showConfirmButton: true,
                allowOutsideClick: false,
                allowEscapeKey: false
            }).then((result) => {
                if (result.isConfirmed) {
                    navigate("/HR-DAS-001");
                }
            });
        }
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
     * Data State Management
     * ------------------------------------------------------------------ */

    /** @type {[Array<Object>, Function]} List of criteria details */
    const [criteriaDetails, setCriteriaDetails] = useState([]);

    /* ------------------------------------------------------------------
     * Table Configuration
     * ------------------------------------------------------------------ */

    /** @type {Array<Object>} Column configuration for criteria data table */
    const tableColumns = [
        { id: "criteria_id", label: "Criteria" },
        { id: "description", label: "Description" },
        { id: "greatpay", label: "GP (₹)" },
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
            options: level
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

    /* ------------------------------------------------------------------
     * Effect Hooks
     * ------------------------------------------------------------------ */

    /**
     * Effect hook to fetch dropdown data and criteria details on component mount
     */
    useEffect(() => {
        // Fetch GP and Level dropdown data
        fetchGreatPayLevel("6");
        fetchGreatPayLevel('7');

        // Fetch criteria details for non-inbox routes
        if (path !== "/HR-CRM-004") {
            fetchCriteriaDetails();
        }
    }, []);

    /**
     * Effect hook to fetch criteria details for inbox routes
     */
    useEffect(() => {
        if (path === "/HR-CRM-004") {
            fetchCriteriaDetails();
        }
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
                task_id: path === "/HR-CRM-004" ? location.state.taskId : taskStatusId === 22 ? responseDataFetch.responseTaskId : null,
                reference_no: path === "/HR-CRM-004" ? location.state.taskData.ReferenceNo : taskStatusId === 22 ? responseDataFetch.responseRefNo : null,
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
                activity_seq_no: 1,
                p_current_activity_seq_no: 1,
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
                user_id: employeeId.toString(),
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
                task_id: path === "/HR-CRM-004" ? location.state.taskId : null,
                reference_no: path === "/HR-CRM-004" ? location.state.taskData.ReferenceNo : null,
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
                task_status_id: taskStatusId,
                activity_seq_no: 1,
                p_current_activity_seq_no: 1,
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
                user_id: employeeId.toString(),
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

            // Store response data for draft saves
            if (taskStatusId === 22) {
                setResponseDataFetch({
                    responseTaskId: decryptedApiResponse.response_task_id,
                    responseRefNo: decryptedApiResponse.response_reference_no
                })
            }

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

    /**
     * Handles deletion of the current task
     * 
     * @async
     * @returns {Promise<void>}
     */
    const handleDelete = async () => {
        try {
            const rawPayload = {
                token: "HRFGVJISOVp1fncC",
                P_id: sessionId,
                process_id: 6,
                task_id: location.state.taskId,
            };

            const encryptedPayload = await encryptPayloadForGo(rawPayload);

            // Call delete API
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
                let errorMsg = `Failed to delete the request. Server status: ${response.status}`;
                try {
                    const errorJson = JSON.parse(errorText);
                    errorMsg = errorJson.message || errorJson.error || errorText;
                } catch { }
                throw new Error(errorMsg);
            }
        } catch (err) {
            Swal.fire({
                title: "Error",
                text: err.message || "Failed to delete the task. Please try again.",
                icon: "error",
            });
        } finally {
            setIsDeleting(false);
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
                {/* Header section with process-specific icons */}
                <HeaderSection
                    processId='6'
                    iconConfig={headerIconConfig}
                    showEfileButton={false}
                />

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

                {/* Conditional rendering of Remarks section based on path */}
                {/* For regular form path - show standard remarks section */}
                {path !== "/HR-CRM-004" ?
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
                    </DependentSectionCard> :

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
                                processId={6}
                                onDeleteSuccess={() => {
                                    navigate("/HR-INB-001");
                                }}
                                isSavedSuccessfully={false}
                                initiator={true}
                                draft={true}
                                additionalDetails={false}
                            />
                        </Box>
                    </DependentSectionCard>
                }
            </Container>
        </>
    );
};

export default QmsCriteriaMaster;