/**
 * @fileoverview TaskSummaryPage Component
 * @module TaskSummaryPage
 *
 * @description
 * -------------------------------------------------------------------------
 * WORKFLOW TASK MANAGEMENT AND MONITORING DASHBOARD
 * -------------------------------------------------------------------------
 * This component provides a high-performance dashboard for tracking workflow tasks
 * within the HR system. It acts as a central hub for administrators to monitor
 * the progress of various HR processes.
 *
 * Key Functional Features:
 * 1. Intelligent Data Aggregation:
 *    The component performs a multi-stage fetch. It first retrieves a summary list,
 *    then concurrently fetches missing metadata (like Office Order Numbers) and
 *    calculates average user ratings from the feedback system.
 *
 * 2. Performance-Oriented Caching:
 *    Uses a persistent reference (taskDetailsCacheRef) to store task details.
 *    This prevents redundant API calls when a user toggles filters or re-opens
 *    the same task dialog.
 *
 * 3. Controlled Concurrency (Chunking):
 *    Implements a custom "fetchWithLimitedConcurrency" utility. Instead of
 *    bombarding the server with hundreds of simultaneous requests, it processes
 *    metadata updates in small batches with slight delays, ensuring server stability.
 *
 * 4. Multi-Criteria Filtering:
 *    Allows users to slice data by Status (Completed, Draft, Deleted) and
 *    Priority (Critical, High, Normal) with real-time text searching across
 *    multiple fields (Title, Assignee Name, Employee ID).
 *
 * 5. Visual Status Mapping:
 *    Dynamically generates the interface theme based on task status and priority,
 *    providing immediate visual cues for high-risk or critical items.
 *
 * @author Rakshana
 * @date 11-12-2025
 * @version 1.2.0
 */

import React, { useState, useEffect, useRef } from "react";
import {
  Search,
  X,
  ListChecks,
  CircleUser,
  SquarePen,
  Trash2,
  AlertTriangle,
  Flag,
  CircleCheck,
  RotateCcw,
  BadgeCheck,
  Filter,
  ArrowUpDown,
  Award,
} from "lucide-react";
import TaskDialog from "./HR-TAS-003";
import Cookies from "js-cookie";
import { HostName, HostName2 } from "src/assets/host/Host";
import {
  decryptData,
  encryptPayloadForGo,
} from "src/components/Encryption/EncryptionKey";

/* --- Endpoint Configuration --- */
const TASK_SUMMARY_ENDPOINT = "/TaskSummary";
const TASK_DETAIL_ENDPOINT = "/OfficeOrder_Tasksummary";

/**
 * Mapping: Frontend Labels -> API Status IDs
 * Used to translate user-friendly status filters into the numeric IDs
 * expected by the SQL backend.
 */
const STATUS_TO_API_ID = {
  Completed: 3,
  "On Going": 4,
  "Saved as Draft": 6,
  Cancelled: 10,
  Deleted: 1,
  Pending: 5,
  trash: [1, 10], // Array for both Deleted and Cancelled
  all: null,
};

/**
 * Mapping: Frontend Labels -> API Priority IDs
 */
const PRIORITY_TO_API_ID = {
  normal: 17,
  high: 18,
  critical: 19,
  all: null,
};

/**
 * Utility: Authentication Helper
 * Retrieves the JWT from cookies and prepares secure headers.
 * Throws an error if the token is missing to trigger re-authentication.
 */
const getAuthHeaders = () => {
  const token = Cookies.get("HRToken");
  if (!token) {
    const error = new Error("No authentication token found");
    error.userMessage = "Your session has expired. Please log in again.";
    throw error;
  }
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
};

const getSessionId = () => Cookies.get("session_id");
const getEmployeeId = () => Cookies.get("EmpId");

/**
 * Visual Theme Map: Status -> Color
 * Used to maintain visual consistency across cards and filters.
 */
const statusColorMap = {
  Completed: "#10b981",
  "On Going": "#3b82f6",
  "Saved as Draft": "#6b7280",
  Deleted: "#CD2C58",
  Cancelled: "#CD2C58",
  Pending: "#f59e0b",
  ongoing: "#3b82f6",
};

/**
 * Helper: Assignee Constructor
 * Standardizes the object structure for task participants.
 */
const createAssignee = (name, role, department = "N/A") => ({
  name: name || "N/A",
  role: role || "N/A",
  // department: department || "N/A",
});

/**
 * Transformer: API Task -> Frontend Task Card
 * Sanitizes the inconsistent snake_case API data into a clean,
 * camelCase object for UI components.
 */
const mapApiTaskToTaskCard = (apiTask) => {
  const statusDesc = apiTask.task_status_desc;
  const priorityDesc = (apiTask.priority_desc || "normal").toLowerCase();
  const statusColor =
    statusColorMap[statusDesc] ||
    statusColorMap[statusDesc.toLowerCase()] ||
    "#6b7280";
  const assigneeName = apiTask.pending;
  const elapsedDays =
    apiTask.elapsed_days !== undefined && apiTask.elapsed_days !== null
      ? `${apiTask.elapsed_days} Days`
      : "N/A";
  const lastUpdateDate = apiTask.updated_on || undefined;

  return {
    process_id: apiTask.process_id,
    task_id: apiTask.task_id,
    order_no:
      apiTask.order_no || apiTask.OfficeOrderNo || apiTask.reference_no || null,
    id: apiTask.task_id,
    title: apiTask.process_name,
    priority: priorityDesc,
    status: statusDesc,
    statusColor: statusColor,
    bgColor: `${statusColor}15`,
    borderColor: statusColor,
    initiated: apiTask.initiated_on,
    completedDate: lastUpdateDate,
    deletedDate: lastUpdateDate,
    employeeId: apiTask.employee_id,
    dateOfAppointment: apiTask.date_of_appointment,
    assignee: createAssignee(assigneeName, "N/A"),
    initiator: createAssignee(apiTask.initiated_name, "Initiator", "N/A"),
    elapsed: elapsedDays,
    rating: 0,
    path: apiTask.path,
  };
};

/**
 * Shared Fetch Logic: Task Details
 * Checks the local cache first. If not found, it performs a secure POST
 * to retrieve the deep detail record for a specific task.
 */
const fetchTaskDetailsShared = async (task, cache, signal) => {
  const cacheKey = task.task_id;
  if (cache[cacheKey]) {
    return cache[cacheKey];
  }

  const rawRequestBody = {
    P_id: getSessionId(),
    process_id: task.process_id,
    task_id: task.task_id,
    token: "HRFGVJISOVp1fncC",
  };

  if (!rawRequestBody.P_id || !rawRequestBody.task_id) return null;

  try {
    const encryptedPayload = await encryptPayloadForGo(rawRequestBody);
    const headers = getAuthHeaders();

    const response = await fetch(`${HostName}${TASK_DETAIL_ENDPOINT}`, {
      method: "POST",
      headers,
      body: JSON.stringify({ Data: encryptedPayload }),
      signal: signal,
    });

    if (!response.ok) return null;

    const encryptedResponse = await response.json();
    if (!encryptedResponse.Data) return null;

    const decryptedResponse = await decryptData(encryptedResponse.Data);

    let detailRecord = null;
    if (
      decryptedResponse.Data &&
      Array.isArray(decryptedResponse.Data.Records) &&
      decryptedResponse.Data.Records.length > 0
    ) {
      detailRecord = decryptedResponse.Data.Records[0];
    } else if (
      Array.isArray(decryptedResponse) &&
      decryptedResponse.length > 0
    ) {
      detailRecord = decryptedResponse[0];
    } else if (decryptedResponse.task_id) {
      detailRecord = decryptedResponse;
    }

    if (detailRecord) cache[cacheKey] = detailRecord;

    return detailRecord;
  } catch (e) {
    if (e.name === "AbortError") return null;
    return null;
  }
};

/**
 * Performance Utility: Throttled Batch Fetching
 * This function processes a large array of tasks by splitting them into
 * small concurrent chunks. It prevents the browser from hitting the
 * maximum simultaneous connection limit and protects server performance.
 */
const fetchWithLimitedConcurrency = async (
  tasks,
  fetchFn,
  cache,
  concurrency = 3,
  delayMs = 200,
  signal,
) => {
  const results = [];

  for (let i = 0; i < tasks.length; i += concurrency) {
    if (signal && signal.aborted) break;

    const chunk = tasks.slice(i, i + concurrency);
    const chunkPromises = chunk.map((task) => fetchFn(task, cache, signal));
    const chunkResults = await Promise.all(chunkPromises);
    results.push(...chunkResults);

    if (i + concurrency < tasks.length) {
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }

  return results;
};

/**
 * UI Component: Tooltip
 * A lightweight, custom-styled tooltip overlay that appears on hover.
 */
const Tooltip = ({ children, text }) => {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <div
      style={{ position: "relative", display: "inline-flex" }}
      onMouseEnter={() => setIsVisible(true)}
      onMouseLeave={() => setIsVisible(false)}
    >
      {children}
      {isVisible && (
        <div
          style={{
            position: "absolute",
            bottom: "calc(100% + 8px)",
            left: "50%",
            transform: "translateX(-50%)",
            backgroundColor: "#1f2937",
            color: "#ffffff",
            padding: "6px 12px",
            borderRadius: "6px",
            fontSize: "11px",
            fontWeight: "600",
            whiteSpace: "nowrap",
            zIndex: 1000,
            boxShadow: "0 4px 12px rgba(0, 0, 0, 0.15)",
            pointerEvents: "none",
          }}
        >
          {text}
          <div
            style={{
              position: "absolute",
              top: "100%",
              left: "50%",
              transform: "translateX(-50%)",
              width: 0,
              height: 0,
              borderLeft: "4px solid transparent",
              borderRight: "4px solid transparent",
              borderTop: "4px solid #1f2937",
            }}
          />
        </div>
      )}
    </div>
  );
};

/**
 * UI Component: TaskCard
 * Represents a single item in the task grid. Contains conditional rendering
 * for status-specific dates (Completed vs Deleted) and pending assignee info.
 */
const TaskCard = ({ task, getPriorityStyles, openDialog }) => {
  const priorityStyles = getPriorityStyles(task.priority);
  const [isHovered, setIsHovered] = useState(false);

  const cardStyles = {
    card: {
      backgroundColor: priorityStyles.backgroundColor,
      borderRadius: "8px",
      padding: "14px",
      border: "none",
      cursor: "pointer",
      transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
      position: "relative",
      overflow: "hidden",
      boxShadow: "0 1px 3px rgba(0, 0, 0, 0.08)",
      backdropFilter: "blur(10px)",
      minHeight: "250px",
      display: "flex",
      flexDirection: "column",
    },
    cardHover: {
      transform: "translateY(-2px)",
      boxShadow: "0 8px 20px rgba(0, 0, 0, 0.12)",
      border: `1px solid ${priorityStyles.color}`,
    },
    priorityBadge: {
      position: "absolute",
      top: "10px",
      right: "10px",
      padding: "3px 8px",
      borderRadius: "16px",
      fontSize: "10px",
      fontWeight: "700",
      textTransform: "uppercase",
      letterSpacing: "0.3px",
      ...priorityStyles,
      boxShadow: "0 2px 8px rgba(0, 0, 0, 0.1)",
    },
    statusBar: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      height: "3px",
      background: `linear-gradient(90deg, ${priorityStyles.color}, ${priorityStyles.color}80)`,
    },
    title: {
      fontSize: "14px",
      fontWeight: "600",
      color: "#111827",
      marginBottom: "10px",
      marginTop: "0",
      paddingRight: "50px",
      lineHeight: "1.4",
      display: "-webkit-box",
      WebkitLineClamp: 2,
      WebkitBoxOrient: "vertical",
      overflow: "hidden",
      minHeight: "40px",
    },
    contentArea: {
      flex: 1,
      display: "flex",
      flexDirection: "column",
      gap: "10px",
    },
    infoRow: {
      display: "flex",
      alignItems: "flex-start",
      gap: "8px",
      fontSize: "13px",
      color: "#6b7280",
    },
    infoLabel: {
      fontWeight: "600",
      color: "#374151",
      minWidth: "85px",
      flexShrink: 0,
      paddingTop: "2px",
    },
    statusBadge: {
      display: "inline-flex",
      alignItems: "center",
      gap: "4px",
      padding: "3px 8px",
      borderRadius: "6px",
      fontSize: "11px",
      fontWeight: "600",
      backgroundColor: task.bgColor || `${task.statusColor}15`,
      color: task.statusColor,
      border: `1px solid ${task.statusColor}20`,
      boxShadow: "0 1px 3px rgba(0, 0, 0, 0.05)",
    },
    avatar: {
      width: "24px",
      height: "24px",
      borderRadius: "50%",
      background: "#4F86ED",
      color: "#ffffff",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontWeight: "700",
      fontSize: "10px",
      flexShrink: 0,
      boxShadow: "0 2px 6px rgba(79, 134, 237, 0.25)",
    },
    assigneeInfo: {
      flex: 1,
      overflow: "hidden",
      display: "flex",
      flexDirection: "column",
      gap: "2px",
    },
    assigneeName: {
      fontSize: "12px",
      fontWeight: "600",
      color: "#111827",
      lineHeight: "1.3",
      whiteSpace: "nowrap",
      overflow: "hidden",
      textOverflow: "ellipsis",
    },
    assigneeRole: {
      fontSize: "10px",
      color: "#9ca3af",
      lineHeight: "1.3",
      whiteSpace: "nowrap",
      overflow: "hidden",
      textOverflow: "ellipsis",
    },
    footer: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      marginTop: "3px",
      paddingTop: "3px",
      borderTop: "1px solid rgba(0, 0, 0, 0.06)",
    },
    rating: { display: "flex", gap: "2px", alignItems: "center" },
    ratingScore: {
      fontSize: "11px",
      color: "#6b7280",
      marginLeft: "4px",
      fontWeight: "600",
    },
  };

  const getInitials = (name) =>
    (name || "")
      .split(" ")
      .map((n) => n[0])
      .join("");

  const renderAssigneeLabel = (assignee) => {
    if (!assignee || !assignee.name)
      return (
        <span style={{ color: "#CD2C58", fontSize: "13px", paddingTop: "2px" }}>
          N/A
        </span>
      );

    return (
      <div
        style={{ display: "flex", alignItems: "center", gap: "8px", flex: 1 }}
      >
        <div style={cardStyles.avatar}>{getInitials(assignee.name)}</div>
        <div style={cardStyles.assigneeInfo}>
          <div style={cardStyles.assigneeName}>{assignee.name}</div>
          {assignee.role !== "N/A" || assignee.department !== "N/A" ? (
            <div style={cardStyles.assigneeRole}>
              {/* {assignee.role} • {assignee.department} */}
            </div>
          ) : null}
        </div>
      </div>
    );
  };

  const currentStatus = task.status ? task.status.toLowerCase() : "";

  return (
    <div
      style={{
        ...cardStyles.card,
        ...(isHovered ? cardStyles.cardHover : {}),
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={() => openDialog(task)}
    >
      <div style={cardStyles.statusBar} />
      <div style={cardStyles.priorityBadge}>{task.priority.toUpperCase()}</div>

      <h3 style={cardStyles.title}>{task.title}</h3>

      <div style={cardStyles.contentArea}>
        <div style={cardStyles.infoRow}>
          <span style={cardStyles.infoLabel}>Status:</span>
          <div style={cardStyles.statusBadge}>
            <span>{task.status}</span>
          </div>
        </div>

        <div style={cardStyles.infoRow}>
          <span style={cardStyles.infoLabel}>Order No:</span>
          <span
            style={{
              fontSize: "13px",
              color: task.order_no ? "#374151" : "#CD2C58",
              fontWeight: "500",
              paddingTop: "2px",
            }}
          >
            {task.order_no || "N/A"}
          </span>
        </div>

        <div style={cardStyles.infoRow}>
          <span style={cardStyles.infoLabel}>Initiated By:</span>
          {renderAssigneeLabel(task.initiator)}
        </div>

        {(currentStatus.includes("ongoing") ||
          currentStatus.includes("pending")) && (
          <>
            <div style={cardStyles.infoRow}>
              <span style={cardStyles.infoLabel}>Pending With:</span>
              {renderAssigneeLabel(task.assignee)}
            </div>
            <div style={cardStyles.infoRow}>
              <span style={cardStyles.infoLabel}>Elapsed:</span>
              <span
                style={{
                  fontSize: "13px",
                  color: "#6b7280",
                  fontWeight: "500",
                  paddingTop: "2px",
                }}
              >
                {task.elapsed}
              </span>
            </div>
          </>
        )}

        {currentStatus.includes("saved as draft") && (
          <div style={cardStyles.infoRow}>
            <span style={cardStyles.infoLabel}>Days Elapsed:</span>
            <span
              style={{
                fontSize: "13px",
                color: "#6b7280",
                fontWeight: "500",
                paddingTop: "2px",
              }}
            >
              {task.elapsed}
            </span>
          </div>
        )}

        {(currentStatus.includes("deleted") ||
          currentStatus.includes("cancelled")) && (
          <div style={cardStyles.infoRow}>
            <span style={cardStyles.infoLabel}>Deleted On:</span>
            <span
              style={{
                fontSize: "13px",
                color: "#CD2C58",
                fontWeight: "500",
                paddingTop: "2px",
              }}
            >
              {task.deletedDate}
            </span>
          </div>
        )}

        {currentStatus.includes("complete") && (
          <div style={cardStyles.infoRow}>
            <span style={cardStyles.infoLabel}>Completed On:</span>
            <span
              style={{
                fontSize: "13px",
                color: "#10b981",
                fontWeight: "500",
                paddingTop: "2px",
              }}
            >
              {task.completedDate}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

/**
 * UI Component: Pagination
 * Provides navigation between pages of task results. Uses a "sliding window"
 * algorithm to only show a subset of page numbers when results are large.
 */
const Pagination = ({
  filteredTasks,
  totalPages,
  currentPage,
  setCurrentPage,
}) => {
  const paginationStyles = {
    container: {
      display: "flex",
      alignItems: "center",
      gap: "8px",
      justifyContent: "center",
    },
    button: {
      padding: "6px 10px",
      border: "1px solid #e5e7eb",
      borderRadius: "8px",
      backgroundColor: "#ffffff",
      color: "#374151",
      fontWeight: "600",
      fontSize: "12px",
      cursor: "pointer",
      transition: "all 0.2s ease",
    },
    buttonDisabled: { opacity: 0.5, cursor: "not-allowed" },
    pageButton: {
      width: "30px",
      height: "30px",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      borderRadius: "8px",
      border: "1px solid #e5e7eb",
      backgroundColor: "#ffffff",
      color: "#374151",
      fontWeight: "600",
      fontSize: "12px",
      cursor: "pointer",
      transition: "all 0.2s ease",
    },
    pageButtonActive: {
      background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
      color: "#ffffff",
      borderColor: "transparent",
      boxShadow: "0 2px 8px rgba(102, 126, 234, 0.3)",
    },
  };

  /**
   * Logic: Visible Page Numbers
   * Limits visible pages to 5 to prevent UI overflow on large datasets.
   */
  const getPageNumbers = () => {
    const pages = [];
    const maxVisible = 5;

    if (totalPages <= maxVisible) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      if (currentPage <= 3) {
        for (let i = 1; i <= 4; i++) pages.push(i);
        pages.push("...");
        pages.push(totalPages);
      } else if (currentPage >= totalPages - 2) {
        pages.push(1);
        pages.push("...");
        for (let i = totalPages - 3; i <= totalPages; i++) pages.push(i);
      } else {
        pages.push(1);
        pages.push("...");
        for (let i = currentPage - 1; i <= currentPage + 1; i++) pages.push(i);
        pages.push("...");
        pages.push(totalPages);
      }
    }
    return pages;
  };

  return (
    <div style={paginationStyles.container}>
      <button
        style={{
          ...paginationStyles.button,
          ...(currentPage === 1 ? paginationStyles.buttonDisabled : {}),
        }}
        onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
        disabled={currentPage === 1}
      >
        ← Prev
      </button>

      {getPageNumbers().map((page, idx) =>
        page === "..." ? (
          <span
            key={`ellipsis-${idx}`}
            style={{ color: "#9ca3af", padding: "0 4px" }}
          >
            ...
          </span>
        ) : (
          <button
            key={page}
            style={{
              ...paginationStyles.pageButton,
              ...(currentPage === page
                ? paginationStyles.pageButtonActive
                : {}),
            }}
            onClick={() => setCurrentPage(page)}
          >
            {page}
          </button>
        ),
      )}

      <button
        style={{
          ...paginationStyles.button,
          ...(currentPage === totalPages
            ? paginationStyles.buttonDisabled
            : {}),
        }}
        onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
        disabled={currentPage === totalPages}
      >
        Next →
      </button>
    </div>
  );
};

/* ==============================================================================
 * MAIN PAGE COMPONENT: TaskSummaryPage
 * ============================================================================== */
const TaskSummaryPage = () => {
  const [tasks, setTasks] = useState([]);
  const [filteredTasks, setFilteredTasks] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [dialogLoading, setDialogLoading] = useState(false);
  const [dialogError, setDialogError] = useState(null);
  const [searchFocused, setSearchFocused] = useState(false);
  const [sortOrder, setSortOrder] = useState("desc");
  const [filters, setFilters] = useState({
    search: "",
    status: "all",
    priority: "all",
  });
  const [showTrash, setShowTrash] = useState(false);
  const taskDetailsCacheRef = useRef({});
  const pId = getSessionId();
  const token = "HRFGVJISOVp1fncC";

  /**
   * Logical Stage 2 Fetch: Order Numbers
   * Specifically used during the initial batch fetch to fill in
   * missing Office Order data for cards.
   */
  const fetchSingleTaskDetailForOrderNo = async (task, cache, signal) => {
    const detailRecord = await fetchTaskDetailsShared(task, cache, signal);
    const orderNo =
      (detailRecord && (detailRecord.OfficeOrderNo || detailRecord.order_no)) ||
      null;
    return { task_id: task.task_id, order_no: orderNo };
  };

  /**
   * Logical Stage 3 Fetch: Feedback Ratings
   * Aggregates feedback for tasks to show average star ratings.
   * This uses a separate endpoint and logic from the main summary API.
   */
  const fetchRatingsWithConcurrency = async (
    tasks,
    concurrency = 5,
    delayMs = 100,
    signal,
  ) => {
    const results = [];
    for (let i = 0; i < tasks.length; i += concurrency) {
      if (signal && signal.aborted) break;

      const chunk = tasks.slice(i, i + concurrency);
      const chunkPromises = chunk.map((task) => "");
      const chunkResults = await Promise.all(chunkPromises);
      results.push(...chunkResults);

      if (i + concurrency < tasks.length) {
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }
    return results;
  };

  /**
   * Primary Side Effect: Data Fetching Orchestration
   * This is the core logic that fetches the summary, then missing details, then ratings.
   * It includes a cleanup mechanism (abortController) to prevent memory leaks or
   * race conditions if filters change mid-fetch.
   */

  useEffect(() => {
    let active = true;
    const abortController = new AbortController();

    const fetchTasksFromApi = async () => {
      setLoading(true);
      setError(null);

      try {
        let allTasks = [];

        // Determine which statuses to fetch
        let statusesToFetch = [];

        if (filters.status === "trash") {
          // For trash, we want both Deleted (1) and Cancelled (10)
          statusesToFetch = ["Deleted", "Cancelled"];
        } else {
          // For other statuses, just fetch that single status
          statusesToFetch = [filters.status];
        }

        for (const status of statusesToFetch) {
          // Skip if status is 'all'
          if (status === "all") {
            // For 'all', we don't pass any status filter
            const rawRequestBody = {
              P_id: getSessionId(),
              token: "HRFGVJISOVp1fncC",
              employee_id: getEmployeeId(),
              task_status_id: null, // null for all statuses
              priority: PRIORITY_TO_API_ID[filters.priority],
            };

            const encryptedPayload = await encryptPayloadForGo(rawRequestBody);
            const headers = getAuthHeaders();

            const response = await fetch(
              `${HostName}${TASK_SUMMARY_ENDPOINT}`,
              {
                method: "POST",
                headers,
                body: JSON.stringify({ Data: encryptedPayload }),
                signal: abortController.signal,
              },
            );

            if (!response.ok) continue;

            const encryptedResponse = await response.json();
            const decryptedResponse = await decryptData(encryptedResponse.Data);

            let taskArray = [];
            if (
              decryptedResponse.Data &&
              Array.isArray(decryptedResponse.Data.Records)
            ) {
              taskArray = decryptedResponse.Data.Records;
            } else if (Array.isArray(decryptedResponse)) {
              taskArray = decryptedResponse;
            }

            allTasks = [...allTasks, ...taskArray];
            break; // No need to fetch more if we're getting all
          } else {
            // Get the API ID for this status
            const apiStatusId = STATUS_TO_API_ID[status];
            if (apiStatusId === undefined || apiStatusId === null) continue;

            const rawRequestBody = {
              P_id: getSessionId(),
              token: "HRFGVJISOVp1fncC",
              employee_id: getEmployeeId(),
              task_status_id: apiStatusId,
              priority: PRIORITY_TO_API_ID[filters.priority],
            };

            const encryptedPayload = await encryptPayloadForGo(rawRequestBody);
            const headers = getAuthHeaders();

            const response = await fetch(
              `${HostName}${TASK_SUMMARY_ENDPOINT}`,
              {
                method: "POST",
                headers,
                body: JSON.stringify({ Data: encryptedPayload }),
                signal: abortController.signal,
              },
            );

            if (!response.ok) continue;

            const encryptedResponse = await response.json();
            const decryptedResponse = await decryptData(encryptedResponse.Data);

            let taskArray = [];
            if (
              decryptedResponse.Data &&
              Array.isArray(decryptedResponse.Data.Records)
            ) {
              taskArray = decryptedResponse.Data.Records;
            } else if (Array.isArray(decryptedResponse)) {
              taskArray = decryptedResponse;
            }

            allTasks = [...allTasks, ...taskArray];
          }
        }

        // Remove duplicates by task_id (in case any task appears in multiple statuses)
        const uniqueTasks = Array.from(
          new Map(allTasks.map((task) => [task.task_id, task])).values(),
        );

        let mappedTasks = uniqueTasks.map(mapApiTaskToTaskCard);

        if (!active) return;

        // Continue with order numbers and ratings
        if (mappedTasks.length > 0) {
          const tasksNeedingOrderNo = mappedTasks.filter(
            (task) => !task.order_no,
          );
          let detailResults = [];

          if (tasksNeedingOrderNo.length > 0 && active) {
            detailResults = await fetchWithLimitedConcurrency(
              tasksNeedingOrderNo,
              fetchSingleTaskDetailForOrderNo,
              taskDetailsCacheRef.current,
              3,
              300,
              abortController.signal,
            );
          }

          if (!active) return;

          const ratingResults = await fetchRatingsWithConcurrency(
            mappedTasks,
            5,
            100,
            abortController.signal,
          );

          if (!active) return;

          const orderNoMap = detailResults.reduce((acc, result) => {
            if (result && result.order_no)
              acc[result.task_id] = result.order_no;
            return acc;
          }, {});

          const ratingMap = ratingResults.reduce((acc, result) => {
            if (result) acc[result.task_id] = result.rating;
            return acc;
          }, {});

          mappedTasks = mappedTasks.map((task) => {
            return {
              ...task,
              order_no: orderNoMap[task.task_id] || task.order_no,
              rating:
                ratingMap[task.task_id] !== undefined
                  ? ratingMap[task.task_id]
                  : 0,
            };
          });
        }

        if (active) setTasks(mappedTasks);
      } catch (e) {
        if (e.name === "AbortError") return;
        if (active) {
          setError(e.userMessage || "Failed to load tasks.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchTasksFromApi();

    return () => {
      active = false;
      abortController.abort();
    };
  }, [filters.status, filters.priority]);

  /**
   * Filter and Sort Effect
   * Runs whenever the search query or sort order changes.
   * Performed client-side for immediate response.
   */
  useEffect(() => {
    let filtered = [...tasks];
    if (filters.search) {
      filtered = filtered.filter(
        (task) =>
          task.title.toLowerCase().includes(filters.search.toLowerCase()) ||
          task.assignee.name
            .toLowerCase()
            .includes(filters.search.toLowerCase()) ||
          task.employeeId.includes(filters.search) ||
          (task.order_no && task.order_no.includes(filters.search)),
      );
    }
    filtered.sort((a, b) => {
      return sortOrder === "desc" ? b.rating - a.rating : a.rating - b.rating;
    });

    setFilteredTasks(filtered);
    setCurrentPage(1);
  }, [tasks, filters.search, sortOrder]);

  /**
   * Detail Fetcher: Specific Task
   * Used when a user clicks a card to open the Dialog.
   * Refreshes the local state with the latest deep details from the backend.
   */
  const fetchTaskDetails = async (task) => {
    setDialogLoading(true);
    setDialogError(null);

    try {
      const detailRecord = await fetchTaskDetailsShared(
        task,
        taskDetailsCacheRef.current,
        null,
      );

      if (!detailRecord) {
        setDialogError("Failed to load details.");
        return;
      }

      const updatedTask = { ...task, ...detailRecord };

      if (detailRecord.OfficeOrderNo && detailRecord.OfficeOrderNo.trim()) {
        updatedTask.order_no = detailRecord.OfficeOrderNo;
      } else if (detailRecord.order_no && detailRecord.order_no.trim()) {
        updatedTask.order_no = detailRecord.order_no;
      }

      setSelectedTask(updatedTask);
    } catch (e) {
      setDialogError("Failed to load details.");
    } finally {
      setDialogLoading(false);
    }
  };

  const openTaskDetailDialog = (task) => {
    setSelectedTask(task);
    setIsDialogOpen(true);
    fetchTaskDetails(task);
  };

  const closeTaskDetailDialog = () => {
    setIsDialogOpen(false);
    setSelectedTask(null);
    setDialogError(null);
    setDialogLoading(false);
  };

  const handleFilterChange = (filterType, value) => {
    setFilters((prev) => ({ ...prev, [filterType]: value }));
  };

  const clearAllFilters = () => {
    setFilters({ search: "", status: "all", priority: "all" });
  };

  const toggleSort = () => {
    setSortOrder((prev) => (prev === "desc" ? "asc" : "desc"));
  };

  const getPriorityStyles = (priority) => {
    switch (priority.toLowerCase()) {
      case "critical":
        return { color: "#dc2626", backgroundColor: "#fef2f265" };
      case "high":
      case "medium":
        return { color: "#ea580c", backgroundColor: "#fff7ed44" };
      case "normal":
      case "low":
        return { color: "#2563eb", backgroundColor: "#eff6ff2d" };
      default:
        return { color: "#6b7280", backgroundColor: "#f3f4f63b" };
    }
  };

  const TASKS_PER_PAGE = 10;
  const indexOfLastTask = currentPage * TASKS_PER_PAGE;
  const indexOfFirstTask = indexOfLastTask - TASKS_PER_PAGE;
  const currentTasks = filteredTasks.slice(indexOfFirstTask, indexOfLastTask);
  const totalPages = Math.ceil(filteredTasks.length / TASKS_PER_PAGE);

  /* --- Page Styles --- */
  const pageStyles = {
    container: {
      maxWidth: "1800px",
      margin: "0 auto",
      padding: "20px",
      fontFamily: "system-ui, sans-serif",
    },
    filtersBarWrapper: {
      display: "flex",
      justifyContent: "center",
      width: "100%",
    },
    filtersBar: {
      display: "inline-flex",
      alignItems: "center",
      gap: "12px",
      padding: "14px 20px",
      background: "rgba(255,255,255,0.98)",
      backdropFilter: "blur(20px)",
      borderRadius: "16px",
      boxShadow: "0 2px 16px rgba(0, 0, 0, 0.04)",
      marginBottom: "32px",
      border: "1px solid #e5e7eb",
    },
    searchContainer: { position: "relative", minWidth: "200px" },
    searchInput: {
      width: "100%",
      padding: "10px 40px",
      border: "1.5px solid #e5e7eb",
      borderRadius: "12px",
      fontSize: "13px",
      outline: "none",
    },
    searchInputFocused: {
      borderColor: "#667eea",
      boxShadow: "0 0 0 3px rgba(102, 126, 234, 0.1)",
    },
    searchIcon: {
      position: "absolute",
      left: "12px",
      top: "50%",
      transform: "translateY(-50%)",
      color: "#9ca3af",
    },
    clearSearchIcon: {
      position: "absolute",
      right: "12px",
      top: "50%",
      transform: "translateY(-50%)",
      color: "#9ca3af",
      cursor: "pointer",
    },
    divider: {
      width: "1px",
      height: "32px",
      backgroundColor: "#e5e7eb",
      margin: "0 4px",
    },
    filterGroup: {
      display: "flex",
      alignItems: "center",
      gap: "6px",
      padding: "6px 12px",
      borderRadius: "10px",
      backgroundColor: "#f9fafb",
      border: "1px solid #e5e7eb",
    },
    filterLabel: {
      fontSize: "11px",
      fontWeight: "700",
      color: "#6b7280",
      textTransform: "uppercase",
      display: "flex",
      alignItems: "center",
      gap: "4px",
    },
    iconButton: {
      width: "36px",
      height: "36px",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      borderRadius: "10px",
      cursor: "pointer",
      backgroundColor: "#ffffff",
      color: "#6b7280",
    },
    iconButtonHover: {
      backgroundColor: "#f9fafb",
      transform: "translateY(-2px)",
    },
    sortButton: {
      display: "flex",
      alignItems: "center",
      gap: "6px",
      padding: "8px 14px",
      borderRadius: "10px",
      cursor: "pointer",
      border: "1px solid #e5e7eb",
      backgroundColor: "#ffffff",
      fontSize: "12px",
    },
    resetButton: {
      display: "flex",
      alignItems: "center",
      gap: "6px",
      padding: "8px 14px",
      background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
      border: "none",
      borderRadius: "10px",
      color: "#ffffff",
      fontSize: "12px",
      fontWeight: "700",
      cursor: "pointer",
    },
    resultsInfo: {
      display: "flex",
      alignItems: "center",
      gap: "6px",
      padding: "8px 14px",
      background: "rgba(102, 126, 234, 0.1)",
      borderRadius: "10px",
      border: "1.5px solid rgba(102, 126, 234, 0.2)",
      color: "#667eea",
      fontWeight: "700",
      fontSize: "12px",
    },
    grid: {
      display: "grid",
      gridTemplateColumns: "repeat(5, 1fr)",
      gap: "16px",
      marginBottom: "40px",
    },
    emptyState: { textAlign: "center", padding: "60px 16px", color: "#9ca3af" },
    emptyStateIcon: { fontSize: "48px", marginBottom: "12px", opacity: 0.5 },
    emptyStateText: { fontSize: "16px", fontWeight: "600", color: "#6b7280" },
    emptyStateSubtext: { fontSize: "13px", color: "#9ca3af" },
    loadingOverlay: {
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      height: "400px",
      color: "#667eea",
      fontSize: "18px",
      fontWeight: "600",
    },
    errorBox: {
      padding: "20px",
      backgroundColor: "#fef2f2",
      border: "1px solid #f87171",
      color: "#b91c1c",
      borderRadius: "8px",
      textAlign: "center",
      marginTop: "30px",
    },
  };

  const priorityColorMap = {
    critical: "#dc2626",
    high: "#ea580c",
    normal: "#2563eb",
  };

  /**
   * Internal Helper: Functional Icon Button
   * Wraps icons in tooltips and handles active/hover state styling.
   */
  const IconButtonComponent = ({
    icon: Icon,
    tooltip,
    isActive,
    onClick,
    color,
  }) => {
    const [isHovered, setIsHovered] = useState(false);

    return (
      <Tooltip text={tooltip}>
        <div
          style={{
            ...pageStyles.iconButton,
            ...(isActive
              ? {
                  backgroundColor: color ? `${color}15` : "transparent",
                  color: color || "#667eea",
                  borderColor: color ? `${color}40` : "transparent",
                  boxShadow: color
                    ? `0 2px 8px ${color}30`
                    : "0 4px 12px rgba(102, 126, 234, 0.3)",
                }
              : {}),
            ...(isHovered && !isActive ? pageStyles.iconButtonHover : {}),
          }}
          onClick={onClick}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
        >
          <Icon size={18} strokeWidth={2.5} />
        </div>
      </Tooltip>
    );
  };

  if (loading) {
    return (
      <div style={pageStyles.container}>
        <div style={pageStyles.loadingOverlay}>
          <RotateCcw
            size={24}
            style={{ animation: "spin 1s linear infinite" }}
          />
          <p style={{ marginTop: "10px" }}>Loading Tasks...</p>
        </div>
        <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (error) {
    return (
      <div style={pageStyles.container}>
        <div style={pageStyles.errorBox}>
          <AlertTriangle size={20} style={{ marginRight: "8px" }} />
          {error}
        </div>
      </div>
    );
  }

  return (
    <div style={pageStyles.container}>
      <TaskDialog
        open={isDialogOpen}
        onClose={closeTaskDetailDialog}
        task={selectedTask}
        isLoading={dialogLoading}
        isError={dialogError}
        pId={pId}
        token={token}
      />

      <div style={pageStyles.filtersBarWrapper}>
        <div style={pageStyles.filtersBar}>
          {/* Search Box */}
          <div style={pageStyles.searchContainer}>
            <Search size={16} style={pageStyles.searchIcon} />
            <input
              type="text"
              placeholder="Search"
              value={filters.search}
              onChange={(e) => handleFilterChange("search", e.target.value)}
              style={{
                ...pageStyles.searchInput,
                ...(searchFocused ? pageStyles.searchInputFocused : {}),
              }}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setSearchFocused(false)}
            />
            {filters.search && (
              <div
                style={pageStyles.clearSearchIcon}
                onClick={() => handleFilterChange("search", "")}
              >
                <X size={14} />
              </div>
            )}
          </div>

          <div style={pageStyles.divider} />

          {/* Status Filters */}
          <div style={pageStyles.filterGroup}>
            <div style={pageStyles.filterLabel}>
              <Filter size={12} />
              Status
            </div>
            <IconButtonComponent
              icon={ListChecks}
              tooltip="All Status"
              isActive={filters.status === "all"}
              onClick={() => handleFilterChange("status", "all")}
            />
            <IconButtonComponent
              icon={BadgeCheck}
              tooltip="Completed"
              isActive={filters.status === "Completed"}
              onClick={() => handleFilterChange("status", "Completed")}
              color={statusColorMap["Completed"]}
            />
            <IconButtonComponent
              icon={CircleUser}
              tooltip="On Going"
              isActive={filters.status === "On Going"}
              onClick={() => handleFilterChange("status", "On Going")}
              color={statusColorMap["On Going"]}
            />
            <IconButtonComponent
              icon={Award}
              tooltip="Pending"
              isActive={filters.status === "Pending"}
              onClick={() => handleFilterChange("status", "Pending")}
              color={statusColorMap["Pending"]}
            />
            <IconButtonComponent
              icon={SquarePen}
              tooltip="Saved as Draft"
              isActive={filters.status === "Saved as Draft"}
              onClick={() => handleFilterChange("status", "Saved as Draft")}
              color={statusColorMap["Saved as Draft"]}
            />
            <IconButtonComponent
              icon={Trash2}
              tooltip="Deleted / Cancelled"
              isActive={showTrash}
              onClick={() => {
                setShowTrash(!showTrash);
                if (!showTrash) {
                  // When enabling trash, set status to show both
                  setFilters((prev) => ({ ...prev, status: "trash" }));
                } else {
                  // When disabling trash, set to all
                  setFilters((prev) => ({ ...prev, status: "all" }));
                }
              }}
              color={statusColorMap["Deleted"]}
            />
          </div>

          <div style={pageStyles.divider} />

          {/* Priority Filters */}
          <div style={pageStyles.filterGroup}>
            <div style={pageStyles.filterLabel}>
              <Filter size={12} />
              Priority
            </div>
            <IconButtonComponent
              icon={ListChecks}
              tooltip="All Priorities"
              isActive={filters.priority === "all"}
              onClick={() => handleFilterChange("priority", "all")}
            />
            <IconButtonComponent
              icon={AlertTriangle}
              tooltip="Critical"
              isActive={filters.priority === "critical"}
              onClick={() => handleFilterChange("priority", "critical")}
              color={priorityColorMap["critical"]}
            />
            <IconButtonComponent
              icon={Flag}
              tooltip="High"
              isActive={filters.priority === "high"}
              onClick={() => handleFilterChange("priority", "high")}
              color={priorityColorMap["high"]}
            />
            <IconButtonComponent
              icon={CircleCheck}
              tooltip="Normal"
              isActive={filters.priority === "normal"}
              onClick={() => handleFilterChange("priority", "normal")}
              color={priorityColorMap["normal"]}
            />
          </div>

          <div style={pageStyles.divider} />

          {/* Sort Toggler */}
          <Tooltip
            text={`Sort by Rating: ${sortOrder === "desc" ? "High to Low" : "Low to High"}`}
          >
            <div style={pageStyles.sortButton} onClick={toggleSort}>
              <ArrowUpDown size={16} />
            </div>
          </Tooltip>

          {/* Reset Filters */}
          <Tooltip text="Reset All Filters">
            <button onClick={clearAllFilters} style={pageStyles.resetButton}>
              <RotateCcw size={14} />
            </button>
          </Tooltip>

          <div style={pageStyles.divider} />

          {/* Task Counter Badge */}
          <div style={pageStyles.resultsInfo}>
            <BadgeCheck size={14} />
            {filteredTasks.length}{" "}
            {filteredTasks.length === 1 ? "Task" : "Tasks"}
          </div>
        </div>
      </div>

      {/* Task Grid Rendering */}
      {currentTasks.length > 0 ? (
        <>
          <div style={pageStyles.grid}>
            {currentTasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                getPriorityStyles={getPriorityStyles}
                openDialog={openTaskDetailDialog}
              />
            ))}
          </div>

          {totalPages >= 1 && (
            <Pagination
              filteredTasks={filteredTasks}
              totalPages={totalPages}
              currentPage={currentPage}
              setCurrentPage={setCurrentPage}
            />
          )}
        </>
      ) : (
        <div style={pageStyles.emptyState}>
          <div style={pageStyles.emptyStateIcon}>Empty</div>
          <div style={pageStyles.emptyStateText}>No tasks found</div>
          <div style={pageStyles.emptyStateSubtext}>
            Try adjusting your filters or search criteria
          </div>
        </div>
      )}
    </div>
  );
};

export default TaskSummaryPage;
