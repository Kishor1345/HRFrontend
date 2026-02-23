/**
 * @fileoverview QMS Criteria Master Approval Interface (Simplified Version)
 * @module QmsCriteriaMasterApproval
 * 
 * @description
 * This component provides a streamlined approval interface for QMS (Quality Management System) Criteria Master tasks.
 * It's designed for approvers to review criteria details, provide official remarks, and take approval actions
 * (approve/reject) on workflow tasks. This version focuses specifically on approval workflow functionality.
 * 
 * Key Features:
 * - Displays criteria details in a non-editable table format for review
 * - Provides approval workflow with approve/reject actions and remarks
 * - Shows process roadmap for current task stage
 * - Includes send-back-to-me functionality for workflow management
 * - Handles return user selection for rejection scenarios
 * - Integrates comments and approval history tracking
 * - Supports draft saving and final submission
 * - Uses dedicated API endpoints for cleaner code structure
 * 
 * Component Flow:
 * 1. Initializes with task ID from location state
 * 2. Fetches criteria details and task information
 * 3. Fetches return users for rejection workflow
 * 4. Renders approval interface with process roadmap
 * 5. Displays criteria details in readonly table format
 * 6. Provides approval actions (approve/reject) with remarks
 * 7. Shows comment and approval history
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
 * @since 17-12-2025
 */

import React, { useEffect, useState, useMemo, useCallback } from "react";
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
import CommonDataTable from "../../../components/ui/TableWithExcel";
import ApproverSection from "../../../components/Process/ApproverSectionNoPreview";
import Roadmap from "../../../components/Process/RoadMap";
import CommentsHistory from "../../../components/Process/CommentsSection";
import {
    decryptData,
    encryptPayloadForGo,
} from "src/components/Encryption/EncryptionKey";
import Cookies from "js-cookie";
import { CRITERIA_DATA_FETCH, CRITERIA_INSERT_API, GET_ROLE_API, CRITERIA_DATA_FETCH_APPROVAL } from "./HR-CRM-003";

/**
 * QmsCriteriaMasterApproval Component (Approval Interface)
 * 
 * @returns {JSX.Element} QMS Criteria Master approval interface
 */
const QmsCriteriaMasterApproval = () => {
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


    /** @type {Object} Location object containing current route information */
    const location = useLocation();

    /** @type {[Array<Object>, Function]} List of users available for return operations */
    const [returnUserOptions, setReturnUserOptions] = useState([]);

    /** @type {Object} Configuration for header section icons */
    const headerIconConfig = useMemo(() => ({
        guidelines: true,    // Show guidelines icon
        video: true,         // Show video icon
        heldoc: true,        // Show heldoc icon
        flowchart: true,     // Show flowchart icon
    }), []);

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
    const [priority, setPriority] = useState("17");

    /** @type {Object} State passed from previous navigation */
    const { taskId: initialTaskId } = location.state || {};

    /** @type {[string, Function]} Name of the current process */
    const [processName, setProcessName] = useState("");

    /** @type {[boolean, Function]} Flag indicating if signing authority is enabled */
    const [isSigningAuthorityEnabled, setIsSigningAuthorityEnabled] = useState(true);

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
        reference_no: ""
    });

    /* ------------------------------------------------------------------
     * Route Constants
     * ------------------------------------------------------------------ */

    /** @type {string} Current route path */
    const path = location.pathname;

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
     * Approval Action Constants
     * ------------------------------------------------------------------ */

    /** @type {boolean} Flag indicating if approve action is selected */
    const isApprove = approvalAction === "approve";

    /** @type {boolean} Flag indicating if reject action is selected */
    const isReject = approvalAction === "reject";

    /** @type {string} Primary color for UI theming (purple) */
    const color = "#9c27b0";

    /* ------------------------------------------------------------------
     * Data State Management
     * ------------------------------------------------------------------ */

    /** @type {[Array<Object>, Function]} List of criteria details */
    const [criteriaDetails, setCriteriaDetails] = useState([]);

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

        // Set criteria data and task information if available
        if (responseList && responseList.length > 0) {
            setCriteriaDetails(responseList[0].criteria);
            setPriority(responseList[0].priority.toString() || "");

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
                reference_no: responseList[0].reference_no || null
            }));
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
     * Table Configuration
     * ------------------------------------------------------------------ */

    /** @type {Array<Object>} Column configuration for criteria data table */
    const tableColumns = [
        { id: "criteria_id", label: "Criteria" },
        { id: "description", label: "Description" },
        { id: "greatpayname", label: "GP" },
        { id: "levelname", label: "Level" },
    ];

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
            const rawPayload = {
                token: "HRFGVJISOVp1fncC",
                P_id: sessionId,
                ProcessId: 6,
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
     * Effect hook to fetch criteria details on component mount
     */
    useEffect(() => {
        fetchCriteriaDetails();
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
       * Effect hook to monitor changes to isSigningAuthorityEnabled state
       */
    useEffect(() => {
    }, [isSigningAuthorityEnabled]);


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
                reference_no: taskInfo.reference_no,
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
                p_is_task_return: isReject ? 1 : 0,
                p_is_task_approved: isApprove ? 1 : 0,
                email_flag: 1,
                template_id: null,
                reject_flag: 0,
                reject_role: null,
                status_flag: 1,
                badge: 0,
                priority: Number(priority),
                starred: 0,
                user_id: employeeId.toString(),
                remarks: approverRemarks,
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
                reference_no: taskInfo.reference_no,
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
                activity_seq_no: taskInfo.activitySeqNo,
                p_current_activity_seq_no: taskInfo.currentActivity,
                p_is_task_return: isReject ? 1 : 0,
                p_is_task_approved: isApprove ? 1 : 0,
                email_flag: 1,
                template_id: null,
                reject_flag: 1,
                reject_role: null,
                status_flag: 1,
                badge: 1,
                priority: Number(priority),
                starred: 0,
                user_id: employeeId.toString(),
                remarks: approverRemarks,
                user_role: role,
                updated_by: employeeId,
                token: "HRFGVJISOVp1fncC",
                P_id: sessionId,
                p_requested_user: employeeId,
                p_return_to_role: isReject
                    ? (returnUserOptions.find((opt) => opt.value === returnToUser)
                        ?.label.replace(/^\S+\s-\s/, "") || "")
                    : "",
                p_return_to_user: isReject ? returnToUser : "",
                p_send_back_to_me: sendBackToMe,
                p_send_back_to_user: sendBackToMe ? employeeId : "",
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

        // Validation for approver remarks on final submission
        if (approverRemarks === "" && taskStatusId === 4) {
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
            setSendBackToMe(false);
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
                    iconConfig={headerIconConfig}
                    onProcessNameLoaded={(name) => setProcessName(name)}
                    title={`${processName} Approval`}
                    showEfileButton={false}
                />

                {/* Process roadmap showing current workflow stage */}

                <Roadmap
                    payload={{
                        token: "HRFGVJISOVp1fncC",
                        ProcessId: taskInfo.processId,
                        Current_Activity: taskInfo.currentActivity,
                        signingAuthority: role,
                        Conditions: null,
                    }}
                />


                {/* Approver section with action buttons and remarks */}
                <ApproverSection
                    approvalAction={approvalAction}
                    handleApprovalActionChange={handleApprovalActionChange}
                    returnToUser={returnToUser}
                    setReturnToUser={setReturnToUser}
                    returnUserOptions={returnUserOptions}
                    approverRemarks={approverRemarks}
                    setApproverRemarks={(value) => {
                        setApproverRemarks(value);
                    }}
                    handleSave={() => saveAsDraftAndSubmit(22)}
                    handleSubmit={() => saveAsDraftAndSubmit(4)}
                    sendBackToMe={sendBackToMe}
                    setSendBackToMe={setSendBackToMe}
                    priority={priority}
                    setPriority={setPriority}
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
                        {/* Readonly criteria details data table */}
                        <CommonDataTable
                            columns={tableColumns}
                            data={criteriaDetails}
                            searchable={true}
                            exportExcel={false}
                            headerColor={color}
                        />
                    </Collapse>
                </DependentSectionCard>
            </Container>
        </>
    );
};

export default QmsCriteriaMasterApproval;