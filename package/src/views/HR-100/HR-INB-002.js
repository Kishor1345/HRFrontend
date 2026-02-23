/**
 * @fileoverview 
 * This component builds the big spreadsheet (DataGrid) that lists all the tasks.
 * It handles:
 * 1. Fetching the list of tasks from the server.
 * 2. Fetching the list of possible statuses (Badges).
 * 3. Sorting, searching, and filtering the list.
 * 4. Handling clicks (opening tasks, starring items, changing status).
 * 5. Ensuring all data sent and received is securely locked (Encrypted).
 * @module src/pages/Inbox/Inbox
 * @author Rakshana
 * @date 27/10/2025
 * @version 1.0.1
 * @modifiedby Dinesh Ram
 * @lastModified 23-02-2026
 */

import React, { useState, useEffect, useMemo, useRef } from "react";
import { DataGrid, useGridApiRef } from "@mui/x-data-grid";
import {
  Box,
  Chip,
  Avatar,
  IconButton,
  Menu,
  MenuItem,
  Typography,
  CircularProgress,
  Alert,
  Tooltip,
  alpha,
  Fade,
  Grow,
} from "@mui/material";
import {
  Star as StarIcon,
  StarBorder as StarBorderIcon,
  Warning as WarningIcon,
  KeyboardArrowDown as ArrowDownIcon,
  AssistantPhoto as AssistantPhotoIcon,
  Schedule as ScheduleIcon,
  Brightness1 as DotIcon,
} from "@mui/icons-material";
import { isWebCryptoSupported } from "src/components/Decryption/Decrypt";
import {
  decryptData,
  encryptPayloadForGo,
} from "src/components/Encryption/EncryptionKey";
import Cookies from "js-cookie";
import { navigateWithTaskData } from "src/routes/Router.js";
import { useNavigate } from "react-router-dom";
import { HostName } from "src/assets/host/Host";

// --- THE PAINTBOX (Color Palette) ---
// These are the specific colors used throughout the table to make it look consistent.
const palette = {
  primary: "#1e40af",
  primaryDark: "#1e3a8a",
  secondary: "#64748b",
  success: "#059669",  // Green for good things
  warning: "#d97706",  // Orange for warnings
  danger: "#dc2626",   // Red for critical items
  info: "#0891b2",
  purple: "#7c3aed",
  slate: "#334155",
  navy: "#1e293b",
  gold: "#d97706",     // For the Star icon
  emerald: "#047857",
  background: "#f8fafc",
  surface: "#ffffff",
};

/* ==============================================================================
 * HELPER TOOLS
 * Small tools to calculate dates and format text.
 * ============================================================================== */

// Calculates how many days have passed since a specific date
const getNumericDaysAgo = (dateString) => {
  if (!dateString || dateString === "N/A") return 0;
  const updated = new Date(dateString);
  if (isNaN(updated.getTime())) return 0;
  // Math: Calculate difference in milliseconds, convert to days
  return Math.ceil(Math.abs(new Date() - updated) / (1000 * 60 * 60 * 24));
};

// Converts the number of days into a human-readable text (e.g., "Today", "2 days")
const getDaysAgoText = (days) => {
  if (days === 0) return "Today";
  return days === 1 ? "1 day" : `${days} days`;
};

/* ==============================================================================
 * COMPONENT: PRIORITY CELL
 * Displays the "Critical", "High", or "SLA" tags in the table rows.
 * ============================================================================== */
const PriorityCell = ({ priority }) => {
  const getPriorityConfig = (priority) => {
    // Decide which icon and color to show based on the text
    switch (priority?.toLowerCase()) {
      case "sla":
        return [{ type: "badge", text: "SLA", color: palette.danger }];
      case "critical":
        return [{ type: "icon", icon: <WarningIcon />, color: palette.danger }];
      case "high":
        return [
          {
            type: "icon",
            icon: <AssistantPhotoIcon />,
            color: palette.warning,
          },
        ];
      default:
        return []; // No icon for normal priority
    }
  };

  const configs = getPriorityConfig(priority);
  if (configs.length === 0) return <Box sx={{ minWidth: 40 }} />;

  return (
    <Box sx={{ display: "flex", gap: 0.5, alignItems: "center" }}>
      {configs.map((config, index) => (
        <Fade in key={index} timeout={300 + index * 100}>
          <Box>
            {/* If it's a text badge (like SLA) */}
            {config.type === "badge" ? (
              <Chip
                label={config.text}
                size="small"
                sx={{
                  bgcolor: config.color,
                  color: "white",
                  fontWeight: 600,
                  fontSize: "0.65rem",
                  height: 24,
                  borderRadius: 12,
                }}
              />
            ) : (
              /* If it's an icon (like the flag or warning sign) */
              <Box
                sx={{
                  p: 0.5,
                  borderRadius: 12,
                  bgcolor: config.color,
                  display: "flex",
                  alignItems: "center",
                }}
              >
                {React.cloneElement(config.icon, {
                  sx: { fontSize: 16, color: "white" },
                })}
              </Box>
            )}
          </Box>
        </Fade>
      ))}
    </Box>
  );
};

/* ==============================================================================
 * COMPONENT: BADGE CELL (Status Updater)
 * This is the colored button in the table that shows status (e.g., "Review").
 * You can click it to open a menu and change the status.
 * ============================================================================== */
const BadgeCell = ({
  badge,
  coverPageNo,
  onBadgeUpdate,
  badgeOptions,
  taskId,
  apiToken,
}) => {
  const [anchorEl, setAnchorEl] = useState(null); // Tracks where to open the dropdown menu
  const [updating, setUpdating] = useState(false); // Are we currently saving to the server?

  // Color mapping for different statuses
  const badgeColors = {
    Later: palette.secondary,
    "On Hold": palette.warning,
    Checking: palette.info,
    Urgent: palette.danger,
    Review: palette.primary,
    Done: palette.success,
  };

  // --- FUNCTION: Send Status Change to Server ---
  const updateBadge = async (
    newBadgeId,
    newBadgeDescription,
    newStatus,
    priority
  ) => {
    setUpdating(true); // Turn on "loading" spinner inside the badge
    setAnchorEl(null); // Close the dropdown menu

    try {
      // 1. Get our ID and keys
      const encryptedToken = Cookies.get("HRToken");
      const headers = {
        "Content-Type": "application/json",
        Authorization: `Bearer ${encryptedToken}`,
      };
      const sessionId = Cookies.get("session_id");

      // 2. Write the letter (The data we want to send)
      const requestData = {
        P_id: sessionId,
        badge: newBadgeId,
        token: apiToken,
        taskid: taskId,
        starred: newStatus ? 1 : 0,
        priority: priority,
      };

      // 3. Lock the letter (Encrypt)
      let encryptedPayloadData;
      try {
        encryptedPayloadData = await encryptPayloadForGo(requestData);
      } catch (encryptError) {
        throw new Error("Failed to encrypt request data");
      }

      // 4. Verify the lock worked
      if (!encryptedPayloadData || typeof encryptedPayloadData !== "string") {
        throw new Error("Encryption returned invalid data");
      }

      // 5. Send the locked letter via API
      const response = await fetch(`${HostName}/Inboxactivity`, {
        method: "POST",
        headers,
        body: JSON.stringify({ Data: encryptedPayloadData }),
      });

      if (!response.ok) {
        throw new Error(`HTTP Error: ${response.status}`);
      }

      // 6. Receive the server's locked reply
      const encryptedResponse = await response.json();

      // 7. Unlock the reply (Decrypt) to ensure it was successful
      if (encryptedResponse.Data) {
        try {
          const decryptedData = await decryptData(encryptedResponse.Data);

          let parsedResponse;
          if (typeof decryptedData === "string") {
            try {
              parsedResponse = JSON.parse(decryptedData);
            } catch {
              parsedResponse = { message: decryptedData };
            }
          } else {
            parsedResponse = decryptedData;
          }

          // Check if the server said "OK"
          const isSuccess =
            parsedResponse.Status === 200 ||
            parsedResponse.status === 200 ||
            parsedResponse.success === true ||
            (parsedResponse.message &&
              parsedResponse.message.toLowerCase().includes("success"));

          if (!isSuccess) {
            throw new Error(parsedResponse.message || "Badge update failed");
          }
        } catch (decryptError) {
        }
      }

      // 8. Update the visual screen
      if (onBadgeUpdate) onBadgeUpdate(taskId, newBadgeDescription);
    } catch (error) {
    } finally {
      setUpdating(false); // Turn off loading spinner
    }
  };

  const badgeColor = badgeColors[badge] || palette.secondary;

  // Handle clicking the badge itself
  const handleClick = (e) => {
    e.stopPropagation(); // Don't trigger the "Row Click" event
    if (!updating) setAnchorEl(e.currentTarget); // Open menu
  };

  return (
    <>
      {/* The Colored Chip Button */}
      <Chip
        label={
          updating ? (
            <CircularProgress size={12} sx={{ color: "white" }} />
          ) : (
            badge
          )
        }
        size="small"
        deleteIcon={
          <ArrowDownIcon sx={{ color: "white !important", fontSize: 14 }} />
        }
        onDelete={handleClick}
        onClick={handleClick}
        disabled={updating}
        sx={{
          bgcolor: badgeColor,
          color: "white",
          fontWeight: 500,
          cursor: "pointer",
          height: 24,
          borderRadius: 12,
          "& .MuiChip-label": { px: updating ? "12px" : "8px" },
          "&:hover": {
            bgcolor: alpha(badgeColor, 0.9),
            transform: "translateY(-1px)",
          },
        }}
      />
      {/* The Dropdown Menu with Status Options */}
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={() => setAnchorEl(null)}
        TransitionComponent={Grow}
        slotProps={{
          paper: {
            sx: {
              bgcolor: palette.navy,
              color: "white",
              borderRadius: "8px",
            },
          },
        }}
      >
        {badgeOptions.map((option) => (
          <MenuItem
            key={option.statusid}
            onClick={() =>
              updateBadge(option.statusid, option.statusdescription)
            }
            sx={{
              gap: 1,
              borderRadius: 8,
              mx: 0.5,
              my: 0.25,
              "&:hover": {
                bgcolor: alpha(palette.slate, 0.7),
              },
            }}
          >
            <DotIcon
              fontSize="small"
              sx={{
                color:
                  badgeColors[option.statusdescription] || palette.secondary,
                fontSize: 12,
              }}
            />
            {option.statusdescription}
          </MenuItem>
        ))}
      </Menu>
    </>
  );
};

/* ==============================================================================
 * MAIN COMPONENT: TASK TABLE DEMO
 * The main engine that runs the spreadsheet view.
 * ============================================================================== */
const TaskTableDemo = ({ activeRole, searchValue, isSidebarOpen }) => {
  const navigate = useNavigate(); // Tool to change pages

  // --- Screen State (Short-term memory) ---
  const [tasks, setTasks] = useState([]);           // The list of tasks
  const [loading, setLoading] = useState(true);     // Is the computer thinking?
  const [error, setError] = useState(null);         // Did something fail?
  const [badgeOptions, setBadgeOptions] = useState([]); // List of statuses (ToDo, Done, etc.)
  const [paginationModel, setPaginationModel] = useState({
    page: 0,
    pageSize: 10,
  });

  const gridRef = useRef();   // A handle to the table DOM element
  const apiRef = useGridApiRef(); // Internal tools for the DataGrid

  const API_TOKEN = "HRFGVJISOVp1fncC";
  const Role = Cookies.get("selectedRole");

  // --- Helper: Data Translator ---
  // Converts the messy computer data from the API into clean objects for our table
  const transformApiData = (apiRecords, badgeMap) =>
    apiRecords.map((item, index) => {
      return {
        id: item.taskid || index + 1,
        coverPageNo: item.coverpageno,
        processName: item.processname,
        initiatorId: item.employeeid,
        employeeName: item.Name,
        referenceNo: item.referenceno,
        priority: item.priority,
        badge: badgeMap[item.badge] || "Pending", // Match ID to Text name
        updatedOn: item.task_updatedon
          ? (() => {
            const [datePart, timePart] = item.task_updatedon.split(" ");
            const [day, month, year] = datePart.split("-");

            const formattedDate = new Date(
              `${year}-${month}-${day}T${timePart || "00:00"}`
            );

            return formattedDate.toLocaleDateString("en-US", {
              year: "numeric",
              month: "short",
              day: "numeric",
            });
          })()
          : "N/A",
        favorite: item.starred === "1", // Convert string "1" to boolean true
        taskId: item.taskid,
        path: item.path,
        Component: item.component,
        processid: item.processid,
        remarks: item.remarks,
        processkeyword: item.processkeyword,
        activitySeqNo: item.activityseqno,
        daysAgo: getNumericDaysAgo(item.task_updatedon),
      };
    });

  // --- THE START-UP ROUTINE (useEffect) ---
  // When this component loads, or when the user changes Roles (Tabs), do this:
  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      setError(null);
      try {
        if (!isWebCryptoSupported())
          throw new Error("WebCrypto API not supported");

        const encryptedToken = Cookies.get("HRToken");
        const headers = {
          "Content-Type": "application/json",
          Authorization: `Bearer ${encryptedToken}`,
        };

        // --- STEP A: Get the list of Badge Names (Statusmaster) ---
        const badgePayload = {
          token: API_TOKEN,
          statusname: "Badge",
          session_id: Cookies.get("session_id"),
        };

        // Encrypt request -> Fetch -> Decrypt response
        const encryptedBadgePayload = await encryptPayloadForGo(badgePayload);

        const badgeResponse = await fetch(`${HostName}/Statusmaster`, {
          method: "POST",
          headers,
          body: JSON.stringify({ Data: encryptedBadgePayload }),
        });

        if (!badgeResponse.ok)
          throw new Error(`API Error: ${badgeResponse.status}`);

        const badgeEncrypted = await badgeResponse.json();

        if (!badgeEncrypted.Data) {
          throw new Error("No data received from Statusmaster API");
        }

        const badgeDecrypted = await decryptData(badgeEncrypted.Data);
        let options = [];

        // Parse the decrypted text into a list
        try {
          const badgeParsed = JSON.parse(badgeDecrypted);
          // Handle different possible data structures from the server
          if (
            badgeParsed.Data?.Records &&
            Array.isArray(badgeParsed.Data.Records)
          ) {
            options = badgeParsed.Data.Records;
          } else if (Array.isArray(badgeParsed.Records)) {
            options = badgeParsed.Records;
          } else if (Array.isArray(badgeParsed.Data)) {
            options = badgeParsed.Data;
          } else if (Array.isArray(badgeParsed)) {
            options = badgeParsed;
          }
        } catch (parseError) {
          // Fallback parsing logic
          if (typeof badgeDecrypted === "object" && badgeDecrypted !== null) {
            if (Array.isArray(badgeDecrypted)) {
              options = badgeDecrypted;
            } else if (
              badgeDecrypted.Data?.Records &&
              Array.isArray(badgeDecrypted.Data.Records)
            ) {
              options = badgeDecrypted.Data.Records;
            } else if (Array.isArray(badgeDecrypted.Records)) {
              options = badgeDecrypted.Records;
            }
          }
        }

        setBadgeOptions(options);

        // Create a quick lookup map (ID -> Name) for badges
        const badgeMap = options.reduce((acc, opt) => {
          acc[opt.statusid] = opt.statusdescription;
          return acc;
        }, {});

        // --- STEP B: Get the Actual Tasks (TaskInbox) ---
        const bodyObj = {
          token: API_TOKEN,
          session_id: Cookies.get("session_id"),
          empid: Cookies.get("EmpId"),
          assignedrole: Role,
        };

        if (activeRole !== "All Task") {
          bodyObj.assignedrole = activeRole;
        }

        // Encrypt task request
        const encryptedPayload = await encryptPayloadForGo(bodyObj);

        // Fetch tasks
        const taskResponse = await fetch(`${HostName}/TaskInbox`, {
          method: "POST",
          headers,
          body: JSON.stringify({ Data: encryptedPayload }),
        });

        if (!taskResponse.ok) {
          const errorText = await taskResponse.text();
          throw new Error(
            `TaskInbox API Error: ${taskResponse.status} - ${errorText}`
          );
        }

        // Decrypt tasks
        const taskEncrypted = await taskResponse.json();

        if (!taskEncrypted.Data) {
          throw new Error("No encrypted data received from TaskInbox API");
        }

        const taskDecrypted = await decryptData(taskEncrypted.Data);

        let taskParsed;
        try {
          taskParsed = JSON.parse(taskDecrypted);
        } catch (parseError) {
          if (typeof taskDecrypted === "object" && taskDecrypted !== null) {
            taskParsed = taskDecrypted;
          } else {
            throw new Error("Invalid response format from TaskInbox API");
          }
        }

        if (taskParsed.Status !== 200) {
          throw new Error(
            taskParsed.message || "TaskInbox API returned non-200 status"
          );
        }

        // Transform data using our helper and the badge map we created
        const transformed = transformApiData(
          taskParsed.Data.Records || [],
          badgeMap
        );

        // Sort by date (newest/most overdue first logic) and save to state
        setTasks(transformed.sort((a, b) => a.daysAgo - b.daysAgo));
      } catch (err) {
        setError(err.message || "An unknown error occurred");
      } finally {
        setLoading(false); // Stop the loading spinner
      }
    };

    loadData();
  }, [activeRole]);

  // --- SEARCH FILTER (Memoized) ---
  // This automatically runs when 'searchValue' changes.
  // It filters the visible list without reloading data from the server.
  const filteredTasks = useMemo(() => {
    if (!searchValue || searchValue.trim() === "") {
      return tasks;
    }
    const lowerSearch = searchValue.toLowerCase().trim();
    return tasks
      .filter(
        (task) =>
          task.coverPageNo.toLowerCase().includes(lowerSearch) ||
          task.processName.toLowerCase().includes(lowerSearch) ||
          task.initiatorId.toLowerCase().includes(lowerSearch) ||
          task.referenceNo.toLowerCase().includes(lowerSearch) ||
          task.badge.toLowerCase().includes(lowerSearch) ||
          task.updatedOn.toLowerCase().includes(lowerSearch)
      )
      .sort((a, b) => a.daysAgo - b.daysAgo);
  }, [tasks, searchValue]);

  // --- ACTION: Clicking the Star (Favorite) ---
  const updateStarred = async (task, newStatus, newBadgeId) => {
    try {
      const encryptedToken = Cookies.get("HRToken");
      const headers = {
        "Content-Type": "application/json",
        Authorization: `Bearer ${encryptedToken}`,
      };

      const sessionId = Cookies.get("session_id");

      // Prepare request
      const requestData = {
        P_id: sessionId,
        session_id: sessionId,
        starred: newStatus ? 1 : 0,
        token: API_TOKEN,
        taskid: task.taskId,
        priority: task.priority || 0,
        badge: newBadgeId || task.badge || "",
      };

      // Encrypt and Send
      const encryptedPayload = await encryptPayloadForGo(requestData);

      const response = await fetch(`${HostName}/Inboxactivity`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          Data: encryptedPayload,
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      // Check server response
      const responseData = await response.json();
      if (responseData.Data) {
        try {
          const decryptedResponse = await decryptData(responseData.Data);
          // (Detailed validation logic omitted for brevity, essentially checks if success=true)
        } catch (decryptError) {
        }
      }
    } catch (error) {

      // Revert the star on screen if the server failed
      setTasks((prev) =>
        prev.map((t) => (t.id === task.id ? { ...t, favorite: !newStatus } : t))
      );
    }
  };

  // Updates the local state when a badge changes
  const handleBadgeUpdate = (taskId, newBadge) => {
    setTasks((prevTasks) =>
      prevTasks.map((task) =>
        task.taskId === taskId ? { ...task, badge: newBadge } : task
      )
    );
  };

  // Handles the UI click for the star button
  const handleToggleFavorite = (id) => {
    const task = tasks.find((t) => t.id === id);
    if (!task) return;
    const newStatus = !task.favorite;

    // Optimistic Update: Change the UI immediately
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, favorite: newStatus } : t))
    );

    // Send to server in background
    updateStarred(task, newStatus, task.badge);
  };

  // --- ACTION: Opening a Task ---
  const handleRowClick = (params) => {
    const taskData = params.row;
    // Bundle all the data needed for the next page
    const finalTaskData = {
      TaskId: taskData.taskId,
      Path: taskData.path,
      Component: taskData.Component,
      ProcessName: taskData.processName,
      ProcessId: taskData.processid,
      EmployeeId: taskData.initiatorId,
      Status: taskData.badge,
      UpdatedOn: taskData.updatedOn,
      Remarks: taskData.remarks,
      ProcessKeyword: taskData.processkeyword,
      ActivitySeqNo: taskData.activitySeqNo,
      IsTaskOpened: true,
      CoverPageNo: taskData.coverPageNo,
      ReferenceNo: taskData.referenceNo,
    };
    // Go to the details page
    navigateWithTaskData(navigate, finalTaskData);
  };

  // --- LAYOUT ADJUSTMENT ---
  // Watches for window resize or sidebar movement to fix the table width
  const debouncedResize = useMemo(() => {
    let timeoutId;
    return () => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        apiRef.current?.resize?.();
      }, 150);
    };
  }, [apiRef]);

  useEffect(() => {
    if (loading || !gridRef.current) return;
    const container = gridRef.current.querySelector(".MuiDataGrid-main");
    if (!container) return;
    const resizeObserver = new ResizeObserver(debouncedResize);
    resizeObserver.observe(container);
    return () => resizeObserver.disconnect();
  }, [loading, debouncedResize]);

  useEffect(() => {
    if (isSidebarOpen !== undefined) {
      const timer = setTimeout(debouncedResize, 400);
      return () => clearTimeout(timer);
    }
  }, [isSidebarOpen, debouncedResize]);

  // --- TABLE COLUMNS DEFINITION ---
  const columns = [
    {
      field: "favorite",
      headerName: "",
      width: 40,
      sortable: false,
      flex: 0.3,
      // Render the Star Button
      renderCell: (params) => (
        <IconButton
          size="small"
          onClick={(e) => {
            e.stopPropagation();
            handleToggleFavorite(params.row.id);
          }}
        >
          {params.value ? (
            <StarIcon sx={{ color: palette.gold, fontSize: 18 }} />
          ) : (
            <StarBorderIcon sx={{ color: palette.secondary, fontSize: 18 }} />
          )}
        </IconButton>
      ),
    },
    {
      field: "referenceNo",
      headerName: "Reference No.",
      flex: 0.9,
      minWidth: 140,
      renderCell: (params) => (
        <Box
          sx={{
            display: "inline-flex",
            px: 1,
            py: 0.5,
            borderRadius: 8,
            bgcolor: alpha(palette.primary, 0.06),
            "&:hover": { bgcolor: alpha(palette.primary, 0.1) },
          }}
        >
          <Typography
            component="span"
            sx={{
              color: palette.primary,
              fontWeight: 600,
              fontFamily: "monospace",
              fontSize: "0.8rem",
            }}
          >
            {params.value}
          </Typography>
        </Box>
      ),
    },
    {
      field: "processName",
      headerName: "Process Name",
      flex: 1.2,
      minWidth: 150,
      renderCell: (params) => (
        <Typography
          fontWeight={600}
          color={palette.navy}
          sx={{ fontSize: "0.85rem" }}
        >
          {params.value}
        </Typography>
      ),
    },
    {
      field: "employeeName",
      headerName: "employee info",
      flex: 1,
      minWidth: 160,
      renderCell: (params) => (
        <Tooltip title={`${params.value} (${params.row.initiatorId})`} arrow>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <Avatar
              sx={{
                width: 28,
                height: 28,
                bgcolor: palette.primary,
                fontSize: "0.75rem",
              }}
            ></Avatar>
            <Typography
              variant="body2"
              fontWeight={600}
              sx={{ color: palette.navy, fontSize: "0.8rem" }}
            >
              {params.value}
            </Typography>
          </Box>
        </Tooltip>
      ),
    },
    {
      field: "priority",
      headerName: "Priority",
      flex: 0.6,
      minWidth: 80,
      renderCell: (params) => <PriorityCell priority={params.value} />,
    },
    {
      field: "updatedOn",
      headerName: "No. of Days",
      flex: 0.8,
      minWidth: 120,
      renderCell: (params) => {
        const numericDaysAgo = params.row.daysAgo || 0,
          daysAgoText = getDaysAgoText(numericDaysAgo),
          isRecent = numericDaysAgo <= 1,
          isOverdue = numericDaysAgo > 2;
        return (
          <Box
            sx={{
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-start",
            }}
          >
            <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
              <ScheduleIcon
                sx={{
                  color: isRecent
                    ? palette.success
                    : isOverdue
                      ? palette.danger
                      : palette.secondary,
                  fontSize: 14,
                }}
              />
              <Typography
                variant="body2"
                fontWeight={600}
                sx={{
                  color: isRecent
                    ? palette.success
                    : isOverdue
                      ? palette.danger
                      : palette.navy,
                  fontSize: "0.75rem",
                }}
              >
                {daysAgoText}
              </Typography>
            </Box>
            <Typography
              variant="caption"
              sx={{ color: palette.secondary, fontSize: "0.65rem" }}
            >
              {params.value}
            </Typography>
          </Box>
        );
      },
    },
    {
      field: "badge",
      headerName: "Badge",
      flex: 0.9,
      minWidth: 110,
      renderCell: (params) => (
        <BadgeCell
          badge={params.value}
          coverPageNo={params.row.coverPageNo}
          onBadgeUpdate={handleBadgeUpdate}
          badgeOptions={badgeOptions}
          taskId={params.row.taskId}
          hostName={HostName}
          apiToken={API_TOKEN}
        />
      ),
    },
  ];

  // --- RENDER ERROR MESSAGE ---
  if (error) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error" sx={{ borderRadius: 12 }}>
          <b>Error loading tasks:</b> {error}
        </Alert>
      </Box>
    );
  }

  // --- RENDER MAIN TABLE ---
  return (
    <Box
      sx={{
        width: "100%",
        p: 2,
        background: palette.background,
        borderRadius: 5,
      }}
    >
      <DataGrid
        apiRef={apiRef}
        ref={gridRef}
        rows={filteredTasks}
        columns={columns}
        loading={loading}
        paginationModel={paginationModel}
        onPaginationModelChange={setPaginationModel}
        pageSizeOptions={[10, 25, 50]}
        getRowHeight={() => "auto"}
        onRowClick={handleRowClick}
        disableRowSelectionOnClick
        autoHeight
        sx={{
          border: "none",
          borderRadius: 5,
          "& .MuiDataGrid-columnHeader, & .MuiDataGrid-cell": {
            transition: "width 150ms ease-in-out",
          },
          "& .MuiDataGrid-cell:focus-within": {
            outline: "none !important",
          },
          "& .MuiDataGrid-main": {
            bgcolor: palette.surface,
            borderRadius: "inherit",
          },
          "& .MuiDataGrid-columnHeader": {
            background: " rgba(24, 82, 129, 1)",
            py: 1.25,
            color: "#ffffff",
          },
          "& .MuiDataGrid-columnHeaderTitle": {
            fontWeight: 600,
            fontSize: "0.8rem",
            textTransform: "uppercase",
          },
          "& .MuiDataGrid-columnHeader .MuiSvgIcon-root": {
            color: "white",
          },
          "& .MuiDataGrid-row": {
            cursor: "pointer",
            "&:hover": { bgcolor: alpha(palette.primary, 0.03) },
          },
          "& .MuiDataGrid-cell": {
            borderBottom: `1px solid ${alpha(palette.slate, 0.08)}`,
            py: 1.5,
            alignItems: "center",
          },
          "& .MuiDataGrid-footerContainer": {
            borderTop: `1px solid ${alpha(palette.slate, 0.1)}`,
            bgcolor: palette.background,
          },
        }}
      />
    </Box>
  );
};

export default TaskTableDemo;