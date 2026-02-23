/**
 * @fileoverview ReviewAndSubmit Component
 * @module ReviewAndSubmit
 * 
 * @description
 * -------------------------------------------------------------------------
 * FINAL VERIFICATION AND WORKFLOW SUBMISSION INTERFACE
 * -------------------------------------------------------------------------
 * This component serves as the final checkpoint in the Service Audit (SAD) process.
 * It provides a comprehensive summary of every change made by the user across 
 * all modules before they are officially submitted for HR approval.
 * 
 * Key Functional Features:
 * 1. Visual Audit Trail: 
 *    Fetches and displays a "diff" of changes, grouping them into Modified Fields, 
 *    Deleted Records, and Inactive Status changes.
 * 
 * 2. Logical Data Grouping: 
 *    Processes raw audit records from the backend and sorts them into a specific 
 *    order (Personal > Education > Experience, etc.) to match the user's journey.
 * 
 * 3. Specialized Dependent Tracking: 
 *    Includes specific logic for the Dependents module to distinguish between 
 *    a record being deleted versus a dependent simply becoming inactive.
 * 
 * 4. Conditional Business Logic (PBM Flag): 
 *    During submission, the component detects if the "Pay Band" was modified. 
 *    If so, it sets a specific flag (PBM) in the payload to alert the 
 *    approval engine to perform higher-level financial verification.
 * 
 * 5. Secure Transmission: 
 *    All review data is decrypted upon receipt, and the final submission 
 *    payload is encrypted using the Go-compatible security utility.
 * 
 * @author Rakshana
 * @date 02/01/2025
 * @version 1.1.0
 */

import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Box,
  Typography,
  CardContent,
  Chip,
  Tabs,
  Tab,
  Alert,
  Skeleton,
  Button,
  Divider,
  Paper,
  Stack,
  Grid,
  Avatar,
  Collapse
} from "@mui/material";
import {
  InfoOutlined,
  CheckCircleOutline,
  Save,
  EditNote,
  DeleteOutline,
  EditOutlined,
  ExpandMore,
  ExpandLess,
  WarningAmber,
  DescriptionOutlined
} from "@mui/icons-material";
import Cookies from "js-cookie";
import { encryptPayloadForGo, decryptData } from "src/components/Encryption/EncryptionKey";
import { HostName } from "src/assets/host/Host";


/**
 * Configuration: Module UI Presentation
 * Maps internal database module names to human-readable labels, theme colors, and icons.
 */
const MODULE_DISPLAY_CONFIG = {
  PERSONAL_DETAILS: { label: "Personal Details", color: "#1976d2", icon: <EditNote /> },
  EDUCATION_DETAILS: { label: "Education", color: "#ed6c02", icon: <EditNote /> },
  EXPERIENCE_DETAILS: { label: "Experience", color: "#d32f2f", icon: <EditNote /> },
  DEPENDENT_DETAILS: { label: "Dependents", color: "#0288d1", icon: <EditNote /> },
  NOMINEE_DETAILS: { label: "Nominees", color: "#7b1fa2", icon: <EditNote /> },
  ADDRESS_DETAILS: { label: "Address", color: "#f57c00", icon: <EditNote /> },
  LANGUAGE_DETAILS: { label: "Languages", color: "#388e3c", icon: <EditNote /> },
  DOCUMENT_DETAILS: { label: "Documents", color: "#5d4037", icon: <EditNote /> }
};

/**
 * Configuration: Sorting Order
 * Defines the logical sequence in which module tabs should appear in the review screen.
 */
const MODULE_SORT_ORDER = [
  "PERSONAL_DETAILS",
  "EDUCATION_DETAILS",
  "EXPERIENCE_DETAILS",
  "DEPENDENT_DETAILS",
  "NOMINEE_DETAILS",
  "ADDRESS_DETAILS",
  "LANGUAGE_DETAILS",
  "DOCUMENT_DETAILS"
];

/**
 * Field Label Mapping
 * Translates snake_case database column names into user-friendly display labels.
 */
const FIELD_LABEL_MAPPING = {
  first_name: "First Name",
  last_name: "Last Name",
  middle_name: "Middle Name",
  mobile_no: "Mobile Number",
  spouse_name: "Spouse Name",
  dob: "Date of Birth",
  degree: "Degree",
  degree_or_exam: "Degree/Exam",
  institution: "Institution",
  organization_name: "Organization",
  designation: "Designation",
  address1: "Address Line 1",
  address2: "Address Line 2",
  nominee_name: "Nominee Name",
  specialization: "Specialization",
  reg_no: "Registration No.",
  month_year_of_passing: "Year of Passing",
  obtained_marks: "Marks Obtained",
  percentage_of_marks: "Percentage",
  class: "Class/Grade",
  mode: "Mode of Study",
  country: "Country",
  state: "State",
  university_name: "University",
  name_of_board: "Board Name",
  document_name: "Document Name",
  document_type: "Document Type",
  name: "Name",
  relationship: "Relationship",
  age: "Age",
  gender: "Gender",
  blood_group: "Blood Group",
  marital_status: "Marital Status",
  employment_status: "Employment Status",
  is_active: "Is Active"
};

/* ==============================================================================
 * MAIN COMPONENT: ReviewAndSubmit
 * ============================================================================== */
const ReviewAndSubmit = ({ taskId, employeeId, onCancel, onSubmit, isVisible, empGroup }) => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [groupedRecords, setGroupedRecords] = useState({});
  const [availableModules, setAvailableModules] = useState([]);
  const [activeTab, setActiveTab] = useState(0);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [expanded, setExpanded] = useState({});
  useEffect(() => {
    if (taskId && isVisible) {
      fetchAndGroupModifications();
    }
  }, [taskId, isVisible]);

  /**
   * Logic: Data Retrieval
   * Fetches the raw list of modifications from the SAD audit table.
   * Processes encrypted responses and initializes the record grouping.
   */
  const fetchAndGroupModifications = async () => {
    setLoading(true);
    setError(null);
    setSuccess(null);
    try {
      const jwtToken = Cookies.get("HRToken");
      const session_id = Cookies.get("session_id");

      if (!jwtToken || !session_id) throw new Error("Authentication missing");

      const payload = {
        token: "HRFGVJISOVp1fncC",
        P_id: session_id,
        task_id: taskId,
      };

      const encryptedPayload = await encryptPayloadForGo(payload);

      const response = await fetch(`${HostName}/sad_modifiedfields`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ Data: encryptedPayload })
      });

      if (!response.ok) throw new Error(`API Error: ${response.statusText}`);

      const respJson = await response.json();

      let finalData = respJson;
      if (respJson.Data && typeof respJson.Data === 'string') {
        try {
          const decrypted = await decryptData(respJson.Data);
          finalData = typeof decrypted === "string" ? JSON.parse(decrypted) : decrypted;
        } catch (e) {
        }
      }

      const status = finalData.status || finalData.Status;
      const message = finalData.message || finalData.Message;

      if ((status === 200 || message === "Success") && finalData.data?.records) {
        processRecords(finalData.data.records);
      } else {
        setGroupedRecords({});
        setAvailableModules([]);
      }

    } catch (err) {
      setError("Unable to load modification details.");
    } finally {
      setLoading(false);
    }
  };

  /**
   * Logic: Record Categorization
   * Iterates through raw audit entries and sorts them into "modified", "deleted", or "inactive" lists.
   * This allows the UI to render different visual styles (Edit Cards vs Expandable Strikethrough Lists).
   */
  const processRecords = (records) => {
    if (!Array.isArray(records)) return;

    const grouped = records.reduce((acc, record) => {
      const rawModuleName = record.module_name;
      const modName = rawModuleName ? rawModuleName.trim() : "UNKNOWN_MODULE";

      if (!acc[modName]) {
        acc[modName] = { modified: [], deleted: [], inactive: [] };
      }

      const json = record.is_deleted_json;
      if (json && json.is_deleted === 1) {
        acc[modName].deleted.push(record);
      }
      else if (
        modName === "DEPENDENTS_DETAILS" &&
        (
          (json && json.is_active === 0) ||
          (record.modified_field === "is_active" &&
            (record.current_value === "0" || record.current_value === 0))
        )
      ) {
        acc[modName].inactive.push(record);
      }
      else {
        acc[modName].modified.push(record);
      }

      return acc;
    }, {});

    setGroupedRecords(grouped);
    const modulesFound = Object.keys(grouped);
    const sortedModules = modulesFound.sort((a, b) => {
      const indexA = MODULE_SORT_ORDER.indexOf(a);
      const indexB = MODULE_SORT_ORDER.indexOf(b);
      if (indexA !== -1 && indexB !== -1) return indexA - indexB;
      if (indexA !== -1) return -1;
      if (indexB !== -1) return 1;
      return a.localeCompare(b);
    });

    setAvailableModules(sortedModules);
    if (sortedModules.length > 0) setActiveTab(0);
  };

  /**
   * Helper: Label Translator
   * Returns a friendly name for a technical database field.
   */
  const getReadableLabel = (key) => {
    if (!key) return "Unknown Field";
    if (FIELD_LABEL_MAPPING[key]) return FIELD_LABEL_MAPPING[key];
    return String(key).replace(/_/g, " ").replace(/\b\w/g, l => l.toUpperCase());
  };

  const getModuleConfig = (moduleName) => {
    return MODULE_DISPLAY_CONFIG[moduleName] || {
      label: moduleName.replace(/_/g, " "),
      color: "#607d8b",
      icon: <WarningAmber />
    };
  };

  /**
   * Helper: Record Identifier
   * Determines the most descriptive property to use as a title for a deleted record.
   */
  const getDeletedRecordTitle = (json) => {
    if (!json) return "Deleted Record";
    const val = json.degree_or_exam || json.institution || json.organization_name ||
      json.nominee_name || json.first_name || json.address1 ||
      json.language_name || json.document_name;
    return val ? String(val) : `Record ID: ${json.id || 'Unknown'}`;
  };

  /**
   * Helper: Dependent Labeling
   * Formats a title for inactive dependents using their name and relationship.
   */
  const getInactiveDependentTitle = (record) => {
    const json = record.is_deleted_json;

    if (json && json.name && json.name.trim() !== "") {
      const name = json.name.trim();
      const relation = json.relationship ? ` (${json.relationship.trim()})` : "";
      return `${name}${relation}`;
    }

    return "Dependent Record";
  };

  const toggleExpansion = (prefix, index) => {
    const key = `${prefix}-${index}`;
    setExpanded(prev => ({ ...prev, [key]: !prev[key] }));
  };

  /**
   * Component: Detail Grid Renderer
   * Iterates through metadata JSON and renders key-value pairs while filtering 
   * out internal system IDs and timestamps.
   */
  const renderDetailsGrid = (json) => {
    if (!json) return <Typography variant="body2">No details available.</Typography>;

    const systemKeys = [
      "id", "task_id", "sad_id", "is_deleted", "is_active", "status",
      "created_by", "created_on", "updated_by", "updated_on",
      "initiated_by", "initiated_on"
    ];

    const displayableEntries = Object.entries(json).filter(([key, value]) => {
      return !systemKeys.includes(key) && value !== null && value !== "" && value !== undefined;
    });

    if (displayableEntries.length === 0) {
      return <Typography variant="body2" color="text.secondary">No viewable details.</Typography>;
    }

    return (
      <Grid container spacing={2}>
        {displayableEntries.map(([key, value]) => (
          <Grid item xs={12} sm={6} md={3} key={key}>
            <Box sx={{
              p: 1.5,
              bgcolor: "#f9fafb",
              borderRadius: 2,
              border: "1px solid #eee",
              height: "100%"
            }}>
              <Typography variant="caption" color="text.secondary" fontWeight={600} display="block" sx={{ mb: 0.5, textTransform: "uppercase", fontSize: "0.7rem" }}>
                {getReadableLabel(key)}
              </Typography>
              <Typography variant="body2" color="#333" fontWeight={500} sx={{ wordBreak: "break-word" }}>
                {String(value)}
              </Typography>
            </Box>
          </Grid>
        ))}
      </Grid>
    );
  };

  /**
   * Action Handler: FINAL SUBMISSION
   * Validates the session, constructs the final workflow payload, and 
   * submits the entire audit to the core system.
   * 
   * Critical Logic: 
   * If 'name_of_pay_band' was modified, the PBM flag is set to '1'. This 
   * triggers high-priority financial verification in the backend workflow.
   */
  const handleFinalSubmit = async () => {
    if (!taskId) {
      setError("Task ID is missing. Cannot submit.");
      return;
    }

    setSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      const jwtToken = Cookies.get("HRToken");
      const session_id = Cookies.get("session_id");
      const updatedby = Cookies.get("EmpId");
      const personalDetailsMods = groupedRecords["PERSONAL_DETAILS"]?.modified || [];
      const isPayBandModified = personalDetailsMods.some(
        (record) => record.modified_field === "name_of_pay_band"
      );
      const pbmValue = isPayBandModified ? "1" : "0";

      const pureEmployeeId = employeeId ? employeeId.split('-')[0].trim() : "";

      const payload = {
        P_id: session_id,
        token: "HRFGVJISOVp1fncC",
        action_type: "submit",
        process_id: 2,
        task_id: taskId,
        employee_id: pureEmployeeId,
        updated_by: updatedby,
        task_status_id: 4,
        initiated_by: updatedby,
        comments: "Submitted for approval",
        activity_seq_no: 1,
        is_task_approved: 1,
        is_task_return: 0,
        EmployeeGroup: empGroup || "",
        PBM: pbmValue
      };

      const encryptedPayload = await encryptPayloadForGo(payload);
      const response = await fetch(`${HostName}/SadBasicDetails`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ Data: encryptedPayload })
      });

      if (!response.ok) throw new Error(`Submit failed: ${response.status}`);
      const respJson = await response.json();

      let finalResponse = respJson;
      if (respJson.Data && typeof respJson.Data === 'string') {
        try {
          const decrypted = await decryptData(respJson.Data);
          finalResponse = typeof decrypted === "string" ? JSON.parse(decrypted) : decrypted;
        } catch (e) {
        }
      }

      const isSuccess =
        finalResponse.status === 200 ||
        finalResponse.Status === 200 ||
        (finalResponse.Message && typeof finalResponse.Message === 'string' && finalResponse.Message.toLowerCase().includes("success")) ||
        (finalResponse.message && typeof finalResponse.message === 'string' && finalResponse.message.toLowerCase().includes("success"));

      if (isSuccess) {
        setSuccess("Changes submitted successfully! Redirecting to Inbox...");
        if (onSubmit) onSubmit(finalResponse);
        setTimeout(() => {
          navigate("/HR-INB-001");
        }, 1500);

      } else {
        throw new Error(finalResponse.message || finalResponse.Message || "Submission failed");
      }

    } catch (err) {
      setError(err.message || "Failed to submit changes.");
    } finally {
      setSubmitting(false);
    }
  };
  if (loading) {
    return (
      <Box sx={{ p: 4 }}>
        <Skeleton variant="rounded" height={60} sx={{ mb: 3 }} />
        <Skeleton variant="rounded" height={300} />
      </Box>
    );
  }

  if (error) return <Alert severity="error" sx={{ m: 4 }}>{error}</Alert>;
  if (!taskId) return <Alert severity="warning" sx={{ m: 4 }}>Save changes to generate Task ID.</Alert>;

  if (availableModules.length === 0) {
    return (
      <Box sx={{ textAlign: "center", p: 8, bgcolor: "#f9fafb", borderRadius: 4, m: 4 }}>
        <CheckCircleOutline sx={{ fontSize: 80, color: "success.main", mb: 3 }} />
        <Typography variant="h5">No Pending Modifications</Typography>
      </Box>
    );
  }

  const currentModuleKey = availableModules[activeTab];
  const currentRecords = groupedRecords[currentModuleKey] || { modified: [], deleted: [], inactive: [] };
  const currentConfig = getModuleConfig(currentModuleKey);

  const totalChanges = Object.values(groupedRecords).reduce((sum, mod) =>
    sum + mod.modified.length + mod.deleted.length + (mod.inactive?.length || 0), 0
  );

  /* ==============================================================================
   * RENDER UI
   * ============================================================================== */
  return (
    <Box sx={{ p: { xs: 2, md: 4 }, bgcolor: "#f5f7fa", minHeight: "100vh" }}>
      {success && <Alert severity="success" sx={{ mb: 4 }}>{success}</Alert>}

      {/* Primary Section: Navigation Tabs for Modules */}
      <Paper elevation={2} sx={{ mb: 4, borderRadius: 3, overflow: "hidden" }}>
        <Tabs
          value={activeTab}
          onChange={(e, val) => setActiveTab(val)}
          variant="scrollable"
          scrollButtons="auto"
          sx={{ bgcolor: "#fff" }}
        >
          {availableModules.map((modKey, index) => {
            const config = getModuleConfig(modKey);
            const modCount = groupedRecords[modKey]?.modified.length || 0;
            const delCount = groupedRecords[modKey]?.deleted.length || 0;
            const inactCount = groupedRecords[modKey]?.inactive?.length || 0;

            return (
              <Tab
                key={modKey}
                icon={config.icon}
                iconPosition="start"
                label={
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                    <Typography variant="subtitle1" fontWeight={600}>{config.label}</Typography>
                    <Stack direction="row" spacing={0.5}>
                      {modCount > 0 && (
                        <Chip label={modCount} size="small" sx={{ bgcolor: activeTab === index ? config.color : "#e0e0e0", color: activeTab === index ? "#fff" : "#000", height: 20, minWidth: 20 }} />
                      )}
                      {delCount > 0 && (
                        <Chip label={delCount} size="small" icon={<DeleteOutline sx={{ fontSize: "12px !important" }} />} sx={{ bgcolor: "#ffebee", color: "#d32f2f", height: 20 }} />
                      )}
                      {inactCount > 0 && modKey === "DEPENDENTS_DETAILS" && (
                        <Chip label={inactCount} size="small" icon={<WarningAmber sx={{ fontSize: "12px !important" }} />} sx={{ bgcolor: "#fff8e1", color: "#f57c00", height: 20 }} />
                      )}
                    </Stack>
                  </Box>
                }
                sx={{ textTransform: "none", minHeight: 64, color: activeTab === index ? config.color : "text.secondary", "&.Mui-selected": { color: config.color } }}
              />
            );
          })}
        </Tabs>
      </Paper>

      {/* Content Section: Modification Grid */}
      {currentRecords.modified.length > 0 && (
        <Paper elevation={4} sx={{ borderRadius: 4, overflow: "hidden", mb: 4, borderTop: `6px solid ${currentConfig.color}` }}>
          <Box sx={{ p: 3, bgcolor: `${currentConfig.color}12`, display: "flex", alignItems: "center", gap: 2 }}>
            <Avatar sx={{ bgcolor: currentConfig.color }}> <EditOutlined /> </Avatar>
            <Typography variant="h6" fontWeight={700} color={currentConfig.color}>
              Modified Fields ({
                currentRecords.modified.filter(r =>
                  !(currentModuleKey === "DEPENDENTS_DETAILS" && r.modified_field === "is_active")
                ).length
              })
            </Typography>
          </Box>
          <CardContent sx={{ p: 4 }}>
            <Grid container spacing={3}>
              {currentRecords.modified
                .filter(rec => !(currentModuleKey === "DEPENDENTS_DETAILS" && rec.modified_field === "is_active"))
                .map((rec, index) => (
                  <Grid item xs={12} sm={6} md={4} key={index}>
                    <Paper elevation={2} sx={{ p: 2, border: `1px solid ${currentConfig.color}40`, borderRadius: 2 }}>
                      <Typography variant="subtitle2" color="text.secondary" fontWeight={600} gutterBottom>
                        {getReadableLabel(rec.modified_field)}
                      </Typography>
                      <Box sx={{ p: 1.5, bgcolor: `${currentConfig.color}08`, borderRadius: 1 }}>
                        <Typography variant="body1" fontWeight={700} color={currentConfig.color}>
                          {rec.current_value || "—"}
                        </Typography>
                      </Box>
                    </Paper>
                  </Grid>
                ))}
            </Grid>
          </CardContent>
        </Paper>
      )}

      {/* Content Section: Deleted Records Accordion */}
      {currentRecords.deleted.length > 0 && (
        <Paper elevation={4} sx={{ borderRadius: 4, overflow: "hidden", mb: 4, borderTop: "6px solid #d32f2f" }}>
          <Box sx={{ p: 3, bgcolor: "#ffebee", display: "flex", alignItems: "center", gap: 2 }}>
            <Avatar sx={{ bgcolor: "#d32f2f" }}> <DeleteOutline /> </Avatar>
            <Typography variant="h6" fontWeight={700} color="#d32f2f">
              Deleted Records ({currentRecords.deleted.length})
            </Typography>
          </Box>

          <CardContent sx={{ p: 3 }}>
            <Stack spacing={2}>
              {currentRecords.deleted.map((rec, index) => {
                const expandKey = `deleted-${currentModuleKey}-${index}`;
                const title = getDeletedRecordTitle(rec.is_deleted_json);
                const isOpen = expanded[expandKey];

                return (
                  <Paper key={index} variant="outlined" sx={{ borderColor: isOpen ? "#d32f2f" : "#ef9a9a", overflow: "hidden" }}>
                    <Box
                      onClick={() => toggleExpansion(`deleted-${currentModuleKey}`, index)}
                      sx={{
                        p: 2,
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        cursor: "pointer",
                        bgcolor: isOpen ? "#fff3f3" : "#fff",
                        transition: "background-color 0.2s"
                      }}
                    >
                      <Stack direction="row" alignItems="center" spacing={2}>
                        <DescriptionOutlined sx={{ color: "#d32f2f", opacity: 0.7 }} />
                        <Typography variant="subtitle1" fontWeight={600} color="#d32f2f">
                          {title}
                        </Typography>
                      </Stack>
                      {isOpen ? <ExpandLess sx={{ color: "#d32f2f" }} /> : <ExpandMore sx={{ color: "#d32f2f" }} />}
                    </Box>
                    <Collapse in={isOpen}>
                      <Divider />
                      <Box sx={{ p: 3, bgcolor: "#fff" }}>
                        {renderDetailsGrid(rec.is_deleted_json)}
                      </Box>
                    </Collapse>
                  </Paper>
                );
              })}
            </Stack>
          </CardContent>
        </Paper>
      )}

      {/* Content Section: Inactive Dependents Accordion */}
      {currentModuleKey === "DEPENDENTS_DETAILS" && currentRecords.inactive?.length > 0 && (
        <Paper elevation={4} sx={{ borderRadius: 4, overflow: "hidden", mb: 4, borderTop: "6px solid #f57c00" }}>
          <Box sx={{ p: 3, bgcolor: "#fff8e1", display: "flex", alignItems: "center", gap: 2 }}>
            <Avatar sx={{ bgcolor: "#f57c00" }}>
              <WarningAmber />
            </Avatar>
            <Typography variant="h6" fontWeight={700} color="#f57c00">
              Inactive Dependents ({currentRecords.inactive.length})
            </Typography>
          </Box>

          <CardContent sx={{ p: 3 }}>
            <Stack spacing={2}>
              {currentRecords.inactive.map((rec, index) => {
                const expandKey = `inactive-${currentModuleKey}-${index}`;
                const json = rec.is_deleted_json || {};
                const title = getInactiveDependentTitle(rec);
                const isOpen = expanded[expandKey];

                return (
                  <Paper key={index} variant="outlined" sx={{ borderColor: isOpen ? "#f57c00" : "#ffcc80", overflow: "hidden" }}>
                    <Box
                      onClick={() => toggleExpansion(`inactive-${currentModuleKey}`, index)}
                      sx={{
                        p: 2,
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        cursor: "pointer",
                        bgcolor: isOpen ? "#fffaf0" : "#fff",
                        transition: "background-color 0.2s"
                      }}
                    >
                      <Stack direction="row" alignItems="center" spacing={2}>
                        <WarningAmber sx={{ color: "#f57c00", opacity: 0.8 }} />
                        <Typography variant="subtitle1" fontWeight={600} color="#f57c00">
                          {title}
                        </Typography>
                      </Stack>
                      {isOpen ? <ExpandLess sx={{ color: "#f57c00" }} /> : <ExpandMore sx={{ color: "#f57c00" }} />}
                    </Box>
                    <Collapse in={isOpen}>
                      <Divider />
                      <Box sx={{ p: 3, bgcolor: "#fff" }}>
                        {renderDetailsGrid(json)}
                      </Box>
                    </Collapse>
                  </Paper>
                );
              })}
            </Stack>
          </CardContent>
        </Paper>
      )}

      {/* Footer Section: Summary and Action Buttons */}
      <Paper elevation={3} sx={{ p: 3, borderRadius: 3 }}>
        <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems="center" spacing={2}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <InfoOutlined color="action" />
            <Typography variant="body2" color="text.secondary">
              Total {totalChanges} changes across {availableModules.length} sections.
            </Typography>
          </Box>
          <Stack direction="row" spacing={2}>
            {onCancel && (
              <Button variant="outlined" color="inherit" onClick={onCancel} disabled={submitting}>
                Back
              </Button>
            )}
            <Button variant="contained" color="success" onClick={handleFinalSubmit} disabled={submitting} startIcon={<Save />}>
              {submitting ? "Submitting..." : "Final Submit"}
            </Button>
          </Stack>
        </Stack>
      </Paper>
    </Box>
  );
};

export default ReviewAndSubmit;