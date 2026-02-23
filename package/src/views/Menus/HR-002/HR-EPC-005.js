
/**
 * @fileoverview NomineeDetails Component
 * @module NomineeDetails
 * 
 * @description
 * -------------------------------------------------------------------------
 * NOMINEE AND BENEFICIARY MANAGEMENT
 * -------------------------------------------------------------------------
 * This component provides an interface for employees to manage their nominees 
 * across different statutory and benefit schemes (Gratuity, NPS, GTIS, GPF).
 * 
 * Key Features:
 * 1. Multi-Scheme Tab System: 
 *    Uses a tabbed interface to categorize nominees by benefit type, allowing
 *    distinct lists for different financial instruments.
 * 
 * 2. Local-State Batch Saving:
 *    Users can add or edit nominees across different tabs. Changes are kept in 
 *    the browser's memory until the final "Save" button is clicked, reducing
 *    unnecessary server hits.
 * 
 * 3. Intelligent Data Parsing:
 *    The component parses a complex backend object containing separate keys 
 *    for each scheme into a single unified list for the front-end data table.
 * 
 * 4. Audit and Modification Tracking:
 *    Identifies fields that have been changed by the user or rejected by HR.
 *    Modified fields are visually highlighted with a dashed border.
 * 
 * @author Rakshana
 * @date 02/01/2025
 * @version 1.1.0
 */

import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  Box,
  Container,
  Grid,
  Typography,
} from "@mui/material";
import Swal from "sweetalert2";
import { Save as SaveIcon, Cancel as CancelIcon } from "@mui/icons-material";
import { Award } from "lucide-react";

import AnimatedSlide from "src/components/ui/Transition";
import CommonDataTable from "src/components/ui/TableData";
import DependentSectionCard from "src/components/ui/TopColorCard";
import { CancelButton, SaveButton } from "src/components/ui/Button";
import Dropdown from "src/components/ui/Dropdown";
import TabsCardComponent from "src/components/ui/Tabs";
import DatePickerField from "src/components/ui/Date";

import {
  useModificationTracker,
  TrackedTextField,
  TrackedDropdown,
} from "src/components/Process/ModifiedFields";

import Cookies from "js-cookie";
import {
  decryptData,
  encryptPayloadForGo,
} from "src/components/Encryption/EncryptionKey";
import { HostName} from "src/assets/host/Host";

/**
 * Field Mapping: UI Keys -> API Keys
 * This object maps the React state property names to the database column names.
 * It is used to generate the "modified_columns" list required for the audit trail.
 */
const uiToApiFieldMap = {
  nomineeName: "nomineename",
  relation: "relationship",
  dob: "dob",
  sharePercentage: "sharepercentage",
  scheme: "nomineetype",
  p_row_id: "sad_id",
};

/**
 * Custom Hook: Responsive UI Helper
 * Detects window size to adjust component density and layout for mobile/desktop.
 */
const useResponsive = () => {
  const [windowSize, setWindowSize] = useState({
    width: typeof window !== "undefined" ? window.innerWidth : 1200,
    height: typeof window !== "undefined" ? window.innerHeight : 800,
  });

  useEffect(() => {
    const handleResize = () =>
      setWindowSize({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return {
    isMobile: windowSize.width <= 768,
    isDesktop: windowSize.width > 1024,
  };
};

const schemes = [
  { value: "gratuity", label: "Gratuity" },
  { value: "nps", label: "NPS" },
  { value: "gtis", label: "GTIS" },
  { value: "gpf", label: "GPF" },
];

/**
 * Helper: Formats a date string for the standard HTML input (YYYY-MM-DD).
 * Ensures consistency regardless of the format returned by the API.
 */
const convertDateToInput = (dateStr) => {
  if (!dateStr) return "";
  if (dateStr.match(/^\d{2}-\d{2}-\d{4}$/)) return dateStr;
  const parts = dateStr.split("-");
  if (parts.length === 3 && parts[0].length === 4) {
    return `${parts[2]}-${parts[1]}-${parts[0]}`;
  }
  return dateStr;
};

/**
 * Helper: Formats a date string for the API (DD-MM-YYYY).
 * Used when packaging data to be sent to the backend.
 */
const convertInputToDate = (dateStr) => {
  if (!dateStr) return "";
  const parts = dateStr.split("-");
  if (parts.length === 3) {
    return `${parts[2]}-${parts[1]}-${parts[0]}`;
  }
  return dateStr;
};

/**
 * Styling helper for disabled or read-only input fields.
 */
const getDisabledStyle = (isDisabled) => ({
  backgroundColor: isDisabled ? "#f1f5f9" : "transparent",
  "& .MuiInputBase-root": {
    backgroundColor: isDisabled ? "#f1f5f9" : "inherit",
  },
  "& .MuiInputBase-input.Mui-disabled": {
    WebkitTextFillColor: "#94a3b8",
    cursor: "not-allowed",
  },
});

/* ==============================================================================
 * MAIN COMPONENT: NomineeDetails
 * ============================================================================== */
const NomineeDetails = ({
  color = "#7b1fa2",
  employeeid,
  taskId,
  onTaskIdUpdate,
  onSectionSaveSuccess,
  serverModifiedData = [], 
}) => {
  const { isMobile } = useResponsive();
  const effectiveEmployeeId = employeeid || "";
  const [nomineeList, setNomineeList] = useState([]);
  const [pendingDeletions, setPendingDeletions] = useState(new Set());
  const [pendingAdditions, setPendingAdditions] = useState([]);
  const [isDataLoaded, setIsDataLoaded] = useState(false);
  const [internalServerData, setInternalServerData] = useState([]); 
  const [activeScheme, setActiveScheme] = useState("gratuity");
  const [showForm, setShowForm] = useState(false);
  const [editingIndex, setEditingIndex] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isPageDirty, setIsPageDirty] = useState(false);
  const [initialApiData, setInitialApiData] = useState({});
  const [apiSectionData, setApiSectionData] = useState({});
  const [errors, setErrors] = useState({});

  const originalEditDataRef = useRef(null);

  const defaultForm = {
    p_row_id: "",
    scheme: "",
    nomineeName: "",
    relation: "",
    dob: "",
    sharePercentage: "",
    is_deleted: false,
  };

  const [form, setForm] = useState(defaultForm);

  /**
   * Logical Baseline for change tracking.
   * Compares current input against the "original" state of the specific row.
   */
  const baselineData = editingIndex !== null
  ? (originalEditDataRef.current || defaultForm)
  : { ...defaultForm, scheme: activeScheme };
  
  const { modifiedFields: localModifiedFields } = useModificationTracker(baselineData, form);

  const apiFieldToUiField = useMemo(() =>
    Object.entries(uiToApiFieldMap).reduce((acc, [ui, api]) => {
      acc[api] = ui; return acc;
    }, {}), []
  );

  const effectiveServerData = serverModifiedData.length > 0 ? serverModifiedData : internalServerData;

  /**
   * Effect: Synchronization with Approver Modifications
   * If a manager rejected certain values, this effect applies those "suggested" 
   * values to the local state so the user can see what needs fixing.
   */
    useEffect(() => {
    if (!isDataLoaded || !effectiveServerData || effectiveServerData.length === 0) return;

    setNomineeList((prevList) => {
      const updatedList = prevList.map(item => ({ ...item }));
      let hasChanges = false;

      effectiveServerData.forEach((rec) => {
        if (rec.module_name !== "NOMINEE_DETAILS") return;
        let metadata = {};
        try {
          if (rec.is_deleted_json) {
            metadata = typeof rec.is_deleted_json === 'string' 
              ? JSON.parse(rec.is_deleted_json) 
              : rec.is_deleted_json;
          }
        } catch (e) {
        }
        let targetIndex = -1;
        if (metadata?.nomineetype) {
           const schemeName = metadata.nomineetype.toLowerCase();
           targetIndex = updatedList.findIndex(n => n.scheme === schemeName && !n.is_deleted);
        }
        if (targetIndex === -1) {
           targetIndex = updatedList.findIndex((item) => String(item.p_row_id) === String(rec.row_id));
        }
        
        if (targetIndex !== -1) {
          if (rec.modified_field) {
            const uiField = apiFieldToUiField[rec.modified_field];
            if (uiField && updatedList[targetIndex]) {
              let newVal = rec.current_value || "";
              if (uiField === "dob" && newVal) newVal = convertDateToInput(newVal);
              
              if (String(updatedList[targetIndex][uiField]) !== String(newVal)) {
                updatedList[targetIndex][uiField] = newVal;
                hasChanges = true;
              }
            }
          } 
          else if (rec.is_deleted_json && !rec.modified_field) {
             if (!updatedList[targetIndex].is_deleted) {
                updatedList[targetIndex].is_deleted = true;
                hasChanges = true;
             }
          }
        }
        else if (!rec.modified_field && rec.is_deleted_json) {
             const schemeName = (metadata.nomineetype || "gratuity").toLowerCase();
             const exists = updatedList.some(r => r.scheme === schemeName); 
             if (!exists) {
                const restoredRow = {
                  p_row_id: updatedList.length + 1,
                  scheme: schemeName,
                  nomineeName: metadata.nomineename || metadata.name || "Deleted Nominee",
                  relation: metadata.relationship || "",
                  dob: convertDateToInput(metadata.dob || ""),
                  sharePercentage: metadata.sharepercentage || metadata.share_percentage || "",
                  is_deleted: true,
                };
                updatedList.push(restoredRow);
                hasChanges = true;
             }
        }
      });

      return hasChanges ? updatedList : prevList;
    });
  }, [effectiveServerData, isDataLoaded, apiFieldToUiField]);

  /**
   * Logical Diffing: Table Cell Highlighting
   * Compares the current list against the database snapshot.
   * Returns a map of keys (e.g., '1-nomineeName') that should be highlighted Red.
   */
    const tableHighlights = useMemo(() => {
    const highlights = {};
    nomineeList.forEach((row, index) => {
      if (row.is_deleted) {
        highlights[`${index}-deleted`] = true;
      }
      Object.keys(row).forEach((uiKey) => {
        if (["is_deleted", "p_row_id"].includes(uiKey)) return;
        const cellKey = `${index}-${uiKey}`;
        const initialVal = initialApiData[cellKey];
        const currentVal = row[uiKey];
        if (String(initialVal ?? "").trim() !== String(currentVal ?? "").trim()) {
          highlights[cellKey] = true;
        }
      });
    });
    effectiveServerData.forEach(mod => {
      if (mod.module_name !== "NOMINEE_DETAILS" || !mod.modified_field) return;

      const uiKey = apiFieldToUiField[mod.modified_field];
      if (!uiKey) return;
      let metadata = {};
      try {
          metadata = typeof mod.is_deleted_json === 'string' 
          ? JSON.parse(mod.is_deleted_json) 
          : (mod.is_deleted_json || {});
      } catch (e) {}

      let targetIndex = -1;
      if (metadata.nomineetype) {
        const targetScheme = metadata.nomineetype.toLowerCase();
        targetIndex = nomineeList.findIndex(n => n.scheme === targetScheme && !n.is_deleted);
      }
      if (targetIndex === -1) {
        targetIndex = nomineeList.findIndex(n => String(n.p_row_id) === String(mod.row_id));
      }

      if (targetIndex !== -1) {
        highlights[`${targetIndex}-${uiKey}`] = true;
      }
    });

    return highlights;
  }, [nomineeList, initialApiData, effectiveServerData, apiFieldToUiField]);

  /**
   * Logical Diffing: Form Level
   * Ensures the Add/Edit form also shows modification highlights while the user types.
   */
  const currentFormHighlights = useMemo(() => {
    const highlights = {};
    if (showForm && editingIndex !== null) {
      Object.keys(tableHighlights).forEach((key) => {
        if (key.startsWith(`${editingIndex}-`) && !key.endsWith("-deleted")) {
          highlights[key.split("-")[1]] = true;
        }
      });
    }
    Object.keys(localModifiedFields).forEach((key) => {
      if (localModifiedFields[key]) highlights[key] = true;
    });
    return highlights;
  }, [showForm, editingIndex, tableHighlights, localModifiedFields]);

  /**
   * Transformer: API Response -> UI Object
   * Handles the data cleaning needed for display.
   */
    const transformApiDataToForm = (item, index) => {
    const safeStr = (val) => (val == null ? "" : String(val));
    const rowId = (index + 1);

    return {
      p_row_id: rowId,
      scheme: (safeStr(item.nomineetype) || "").toLowerCase(),
      nomineeName: safeStr(item.nomineename || item.name),
      relation: safeStr(item.relationship),
      dob: convertDateToInput(safeStr(item.dob)),
      sharePercentage: safeStr(item.sharepercentage || item.share_percentage),
      is_deleted: !!item.is_deleted,
    };
  };

const gridRowStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(5, 1fr)",
  gap: "16px",
  marginBottom: "16px",
};

  /**
   * Logic: Data Fetcher
   * Retrieves nominee details. The API returns an object where schemes are keys.
   * This function iterates through those keys and flattens them into a single array.
   */
  const fetchNomineeDetails = async (employeeId) => {
    if (!employeeId) {
      setNomineeList(pendingAdditions);
      return;
    }
    setIsLoading(true);

    try {
      const jwtToken = Cookies.get("HRToken");
      const session_id = Cookies.get("session_id");
      const pureId = employeeId?.split("-")[0]?.trim();

      const payload = { token: "HRFGVJISOVp1fncC", session_id, employeeid: pureId };
      const encrypted = await encryptPayloadForGo(payload);
      const res = await fetch(`${HostName}/EmployeeNomineeDetails`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${jwtToken}` },
        body: JSON.stringify({ Data: encrypted }),
      });

      const json = await res.json();
      const decrypted = await decryptData(json.Data);

      let rawList = [];
      const apiData = decrypted.Data || {};
      const keys = ['gratuity_nominee', 'nps_nominee', 'gtis_nominee', 'gpf_nominee'];
      keys.forEach(k => {
        const schemeName = k.split('_')[0];
        const value = apiData[k];
        if (value) {
          if (Array.isArray(value)) {
            rawList.push(...value.map(i => ({ ...i, nomineetype: schemeName })));
          } else if (typeof value === 'object' && (value.name || value.nomineename)) {
             rawList.push({ ...value, nomineetype: schemeName });
          }
        }
      });

      if (rawList.length === 0 && apiData.nominee_details && Array.isArray(apiData.nominee_details)) {
        rawList = apiData.nominee_details;
      }

      const transformed = rawList.map((item, index) => transformApiDataToForm(item, index));
      setNomineeList(transformed);
      const snapshot = {};
      transformed.forEach((item, idx) => {
        Object.keys(item).forEach(k => {
          snapshot[`${idx}-${k}`] = item[k];
        });
      });
      setInitialApiData(snapshot);

      setIsDataLoaded(true);
      if (taskId) fetchModifiedFields(taskId);

    } catch (err) {
      setNomineeList([]);
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Fetches specific modification audit logs (rejections) for the current task.
   */
  const fetchModifiedFields = async (currentTaskId) => {
    try {
      const jwtToken = Cookies.get("HRToken");
      const session_id = Cookies.get("session_id");

      const payload = {
        token: "HRFGVJISOVp1fncC",
        session_id,
        task_id: currentTaskId,
        module_name: "NOMINEE_DETAILS"
      };

      const encrypted = await encryptPayloadForGo(payload);
      const res = await fetch(`${HostName}/sad_modifiedfields`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${jwtToken}` },
        body: JSON.stringify({ Data: encrypted }),
      });

      const json = await res.json();
      const decrypted = await decryptData(json.Data);

      if (decrypted.status === 200 && decrypted.data?.records) {
        setInternalServerData(decrypted.data.records);
      }
    } catch (err) {
    }
  };

  useEffect(() => {
    if (effectiveEmployeeId) fetchNomineeDetails(effectiveEmployeeId);
  }, [effectiveEmployeeId]);

  /**
   * Transformer: Local State -> API Payload
   * Prepares individual rows for the batch save operation.
   */
  const transformFormToApi = (formData, index, initialDataSnapshot) => {
    const rowModifiedColumns = [];
    Object.keys(formData).forEach((uiKey) => {
      if (uiKey === "is_deleted") return;
      const cellKey = `${index}-${uiKey}`;
      const initialValue = initialDataSnapshot[cellKey];
      const currentValue = formData[uiKey];
      if (String(initialValue || "") !== String(currentValue || "")) {
        const apiField = uiToApiFieldMap[uiKey];
        if (apiField && apiField !== "sad_id") rowModifiedColumns.push(apiField);
      }
    });

    return {
      sad_id: formData.p_row_id ? Number(formData.p_row_id) : 0,
      nomineename: formData.nomineeName,
      relationship: formData.relation,
      dob: convertInputToDate(formData.dob),
      sharepercentage: formData.sharePercentage,
      nomineetype: formData.scheme,
      is_deleted: formData.is_deleted ? 1 : 0,
      modified_columns: rowModifiedColumns,
    };
  };

  const fetchRelationship = async () => {
    try {
      const jwtToken = Cookies.get("HRToken");
      const session_id = Cookies.get("session_id");
      const payload = { token: "HRFGVJISOVp1fncC", session_id, comboname: "RelationShip" };
      const encrypted = await encryptPayloadForGo(payload);
      const res = await fetch(`${HostName}/ComboValueMaster`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${jwtToken}` },
        body: JSON.stringify({ Data: encrypted })
      });
      const data = await res.json();
      const dec = await decryptData(data.Data);
      if (dec.Status === 200) {
        setApiSectionData(prev => ({
          ...prev,
          relation: (dec.Data || []).map(r => ({ label: r.combovalue, value: r.combovalue }))
        }));
      }
    } catch (e) {
    }
  };

  useEffect(() => { fetchRelationship(); }, []);

  const handleChange = (e) => {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
    if(errors[e.target.name]) setErrors(prev => ({ ...prev, [e.target.name]: null }));
  };

  const handleDropdownChange = (name, sel) => {
    setForm(prev => ({ ...prev, [name]: sel?.value || "" }));
    if(errors[name]) setErrors(prev => ({ ...prev, [name]: null }));
  };

  const validateForm = () => {
      const newErrors = {};
      if (!form.scheme) newErrors.scheme = "Scheme is required";
      if (!form.nomineeName) newErrors.nomineeName = "Nominee Name is required";
      if (!form.relation) newErrors.relation = "Relationship is required";
      if (!form.dob) newErrors.dob = "Date of Birth is required";
      if (!form.sharePercentage) newErrors.sharePercentage = "Share % is required";
      
      setErrors(newErrors);
      return Object.keys(newErrors).length === 0;
  };

  /**
   * Action: Local Update
   * Merges the Add/Edit form values into the primary nominee list.
   * This is a local-only operation.
   */
  const handleLocalAddUpdate = () => {
    if (!validateForm()) {
      Swal.fire({
        icon: "warning",
        title: "Validation Error",
        text: "Please fill all required fields highlighted in red.",
        timer: 2000,
        showConfirmButton: false
      });
      return;
    }

    let updatedList = [...nomineeList];
    let newRecord;

    if (editingIndex === null) {
      const currentIds = nomineeList.map(e => Number(e.p_row_id || 0));
      const maxId = currentIds.length > 0 ? Math.max(...currentIds) : 0;
      newRecord = { ...form, p_row_id: maxId + 1 };
      updatedList.push(newRecord);
      setPendingAdditions(prev => [...prev, newRecord]);
    } else {
      const existingId = updatedList[editingIndex].p_row_id;
      newRecord = { ...form, p_row_id: existingId };
      updatedList[editingIndex] = newRecord;
    }

    setNomineeList(updatedList);
    setIsPageDirty(true);
    resetForm();
    Swal.fire({ icon: 'success', title: editingIndex === null ? 'Added' : 'Updated', timer: 1500, showConfirmButton: false });
  };

  /**
   * Action: Local Deletion
   * Marks a record for removal. Visualized as a strikethrough in the table.
   */
  const handleDelete = async (scheme, indexInScheme) => {
    const filteredList = nomineeList.filter(n => n.scheme === scheme);
    const targetItem = filteredList[indexInScheme];
    const trueIndex = nomineeList.findIndex(n => String(n.p_row_id) === String(targetItem.p_row_id));
    if (trueIndex === -1) return;

    const result = await Swal.fire({
      title: "Delete Record?",
      showCancelButton: true,
      confirmButtonText: "Mark as Deleted",
      confirmButtonColor: "#d33"
    });
    if (!result.isConfirmed) return;

    const updatedList = [...nomineeList];
    updatedList[trueIndex].is_deleted = true;
    setNomineeList(updatedList);
    setPendingDeletions(prev => new Set(prev).add(String(updatedList[trueIndex].p_row_id)));
    setIsPageDirty(true);
  };

  /**
   * Main Persistence Action: Batch Save
   * Collects all added, edited, and deleted nominees and performs a single 
   * encrypted POST request to the server.
   */
  const handleFinalSave = async () => {
    if (!taskId) { Swal.fire({ icon: 'error', text: "Task ID missing." }); return; }
    if (nomineeList.length === 0) { Swal.fire({ icon: "warning", text: "Please add nominee details." }); return; }

    setIsLoading(true);
    try {
      const nominee_data = nomineeList.map((item, index) => transformFormToApi(item, index, initialApiData));
      const res = await saveToSadBasicDetails(nominee_data);
      if (res.success) {
        Swal.fire({ icon: 'success', title: 'Saved', text: "Nominee details saved successfully!" });
        if (onSectionSaveSuccess) onSectionSaveSuccess(res.taskId);
        setPendingDeletions(new Set());
        setPendingAdditions([]);
        setIsPageDirty(false);

        const newSnapshot = {};
        nomineeList.forEach((item, idx) => {
          Object.keys(item).forEach(k => (newSnapshot[`${idx}-${k}`] = item[k]));
        });
        setInitialApiData(newSnapshot);

        if (res.taskId) await fetchModifiedFields(res.taskId);
        resetForm();
      }
    } catch (err) {
      Swal.fire({ icon: 'error', text: err.message || "Save failed" });
    } finally {
      setIsLoading(false);
    }
  };

  const saveToSadBasicDetails = async (formattedNomineeData) => {
    const jwtToken = Cookies.get("HRToken");
    const session_id = Cookies.get("session_id");
    const pureId = employeeid?.split("-")[0]?.trim();
    const payload = {
      token: "HRFGVJISOVp1fncC",
      action_type: "saveasdraft",
      P_id: session_id,
      task_id: taskId,
      process_id: 2,
      task_status_id: 6,
      employee_id: pureId,
      updated_by: pureId,
      initiated_by: "Admin",
      user_role: "HR_ADMIN",
      p_row_id: 0,
      module_name: "NOMINEE_DETAILS",
      nominee_data: formattedNomineeData,
    };
    const encrypted = await encryptPayloadForGo(payload);
    const res = await fetch(`${HostName}/SadBasicDetails`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${jwtToken}` },
      body: JSON.stringify({ Data: encrypted }),
    });
    const data = await res.json();
    const decrypted = await decryptData(data.Data);
    let finalTaskId = taskId;
    if (decrypted.Data?.task_id) {
      finalTaskId = decrypted.Data.task_id;
      if (finalTaskId !== taskId && onTaskIdUpdate) onTaskIdUpdate(finalTaskId);
    }
    if (decrypted.Status !== 200) throw new Error(decrypted.message || "Save failed");
    return { success: true, taskId: finalTaskId };
  };

  const handleAddNew = () => {
    if (!employeeid) {
      Swal.fire({ icon: 'error', text: "Select employee first" });
      return;
    }
    resetForm();
    setShowForm(true);
    if (activeScheme) setForm(prev => ({ ...prev, scheme: activeScheme }));
  };

  const handleEdit = (scheme, indexInScheme) => {
    const filteredList = nomineeList.filter(n => n.scheme === scheme);
    const targetItem = filteredList[indexInScheme];
    if (targetItem.is_deleted) return;

    const trueIndex = nomineeList.findIndex(n => String(n.p_row_id) === String(targetItem.p_row_id));
    originalEditDataRef.current = JSON.parse(JSON.stringify(targetItem));
    setForm({ ...defaultForm, ...targetItem });
    setEditingIndex(trueIndex);
    setShowForm(true);
    setErrors({});
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const resetForm = () => {
    setForm(defaultForm);
    setShowForm(false);
    setEditingIndex(null);
    setErrors({});
    originalEditDataRef.current = null;
  };

  const handleCancel = () => resetForm();

  const handleCancelAll = () => {
    if (isPageDirty) {
      Swal.fire({
        title: "Discard Changes?",
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: "Yes"
      }).then((res) => {
        if (res.isConfirmed) {
          setPendingDeletions(new Set());
          setPendingAdditions([]);
          fetchNomineeDetails(employeeid);
        }
      });
    } else {
      fetchNomineeDetails(employeeid);
    }
  };

  /**
   * Component: Table Cell with Visual Feedback
   * Renders the cell value and applies conditional styling for modifications (dashed border)
   * or deletions (strikethrough).
   */
  const renderModifiedCell = (row, fieldKey) => {
    const trueIndex = nomineeList.findIndex(n => String(n.p_row_id) === String(row.p_row_id));
    const cellKey = `${trueIndex}-${fieldKey}`;
    const isModified = tableHighlights[cellKey];
    const isRowDeleted = row.is_deleted || tableHighlights[`${trueIndex}-deleted`];

    return (
      <Box component="div" sx={{
        width: "100%",
        borderRadius: "4px",
        ...(isModified && !isRowDeleted && {
          border: `1px dashed ${color}`,
          backgroundColor: `${color}15`,
          padding: "4px 8px",
          fontWeight: 600
        }),
        ...(isRowDeleted && {
          textDecoration: "line-through !important",
          color: "#94a3b8",
          opacity: 0.7
        }),
      }}>
        {row[fieldKey] || "-"}
      </Box>
    );
  };
  
  const RequiredAsterisk = () => (
    <span style={{ color: "red", marginLeft: "2px" }}>*</span>
  );

  const SectionHeader = ({ icon: Icon, title, subtitle }) => (
    <Box sx={{ mb: 3 }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 1 }}>
        <Box sx={{ p: 1.5, borderRadius: 2, background: color, display: "flex" }}>
          <Icon size={isMobile ? 18 : 22} color="#fff" />
        </Box>
        <Box>
          <Typography variant={isMobile ? "h6" : "h5"} fontWeight={800} color="text.primary">
            {title}
          </Typography>
          {subtitle && <Typography variant="caption" color="text.secondary">{subtitle}</Typography>}
        </Box>
      </Box>
      <Box sx={{ height: 2, borderRadius: 2, background: color, opacity: 0.3, width: "100%" }} />
    </Box>
  );

  /* ==============================================================================
   * RENDER UI
   * ============================================================================== */
  return (
    <Box sx={{ minHeight: "100vh", py: 2, px: { xs: 1, md: 3 } }}>
      <Container maxWidth={false} sx={{ maxWidth: "1600px" }}>
        <SectionHeader icon={Award} title="Nominee Details" subtitle={`Employee: ${effectiveEmployeeId || "None"}`} />
        {isLoading && <Typography textAlign="center" py={4}>Loading...</Typography>}

        {/* --- Section: Add/Edit Nominee Form --- */}
        <AnimatedSlide in={showForm} direction="up" unmountOnExit timeout={1000}>
          <DependentSectionCard color={color}>
            <SectionHeader icon={Award} title={editingIndex !== null ? "Edit Nominee" : "Add Nominee"} />
            <div style={gridRowStyle}>
              <Grid item xs={12} sm={6} md={4}>
                <TrackedDropdown
                  Component={Dropdown}
                  label={<>Scheme <RequiredAsterisk /></>}
                  options={schemes}
                  value={schemes.find(s => s.value === form.scheme) || null}
                  onChange={(v) => handleDropdownChange("scheme", v)}
                  name="scheme"
                  modifiedFields={currentFormHighlights}
                  fullWidth
                  error={!!errors.scheme}
                  helperText={errors.scheme}
                />
              </Grid>
              <Grid item xs={12} sm={6} md={4}>
                <TrackedTextField
                  label={<>Nominee Name <RequiredAsterisk /></>}
                  name="nomineeName"
                  value={form.nomineeName}
                  onChange={handleChange}
                  fullWidth
                  modifiedFields={currentFormHighlights}
                  error={!!errors.nomineeName}
                  helperText={errors.nomineeName}
                />
              </Grid>
              <Grid item xs={12} sm={6} md={4}>
                <TrackedDropdown
                  Component={Dropdown}
                  label={<>Relationship <RequiredAsterisk /></>}
                  options={apiSectionData.relation || []}
                  value={apiSectionData.relation?.find(r => r.value === form.relation) || null}
                  onChange={(v) => handleDropdownChange("relation", v)}
                  name="relation"
                  modifiedFields={currentFormHighlights}
                  fullWidth
                  error={!!errors.relation}
                  helperText={errors.relation}
                />
              </Grid>
              <Grid item xs={12} sm={6} md={4}>
                <DatePickerField
                  label={<>Date of Birth <RequiredAsterisk /></>}
                  name="dob"
                  value={form.dob}
                  onChange={handleChange}
                  fullWidth
                  sx={currentFormHighlights['dob'] ? {
                    "& .MuiOutlinedInput-notchedOutline": { borderColor: `${color} !important`, borderWidth: 2 }
                  } : {}}
                  error={!!errors.dob}
                  helperText={errors.dob}
                />
              </Grid>
              <Grid item xs={12} sm={6} md={4}>
                <TrackedTextField
                  label={<>Share % <RequiredAsterisk /></>}
                  name="sharePercentage"
                  type="number"
                  value={form.sharePercentage}
                  onChange={handleChange}
                  fullWidth
                  modifiedFields={currentFormHighlights}
                  error={!!errors.sharePercentage}
                  helperText={errors.sharePercentage}
                />
              </Grid>
          </div>
            <Box sx={{ mt: 3, display: "flex", justifyContent: "flex-end", gap: 2 }}>
              <CancelButton onClick={handleCancel} color={color} />
              <SaveButton
                onClick={handleLocalAddUpdate}
                color={color}
                label={editingIndex !== null ? "Update" : "Add"}
                disabled={isLoading}
              />
            </Box>
          </DependentSectionCard>
        </AnimatedSlide>

        {/* --- Section: Tabbed List View --- */}
        {effectiveEmployeeId && (
          <AnimatedSlide in={true} direction="up" timeout={800}>
            <Box sx={{ mt: 2 }}>
              <TabsCardComponent
                color={color}
                activeTab={schemes.findIndex(s => s.value === activeScheme)}
                onTabChange={(i) => setActiveScheme(schemes[i].value)}
                tabs={schemes.map(scheme => ({
                  label: `${scheme.label} (${nomineeList.filter(n => n.scheme === scheme.value && !n.is_deleted).length})`,
                  content: (
                    <Box p={2}>
                      <CommonDataTable
                        color={color}
                        showAddButton={true}
                        onAdd={handleAddNew}
                        enableActions={!showForm}
                        data={nomineeList.filter(n => n.scheme === scheme.value)}
                        columns={[
                          { id: "nomineeName", label: "Name", render: (row) => renderModifiedCell(row, "nomineeName") },
                          { id: "relation", label: "Relationship", render: (row) => renderModifiedCell(row, "relation") },
                          { id: "dob", label: "DOB", render: (row) => renderModifiedCell(row, "dob") },
                          { id: "sharePercentage", label: "Share %", render: (row) => renderModifiedCell(row, "sharePercentage") },
                        ]}
                        onEdit={(row, idx) => handleEdit(scheme.value, idx)}
                        onDelete={(idx) => handleDelete(scheme.value, idx)}
                      />
                    </Box>
                  )
                }))}
              />
              
              {/* Footer: Bulk Action Buttons */}
              {(nomineeList.length > 0 || isPageDirty) && !showForm && (
                <Box sx={{
                  mt: 4,
                  p: 2,
                  borderTop: `1px solid ${color}`,
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: 2,
                  backgroundColor: "#f8fafc",
                  borderRadius: "0 0 8px 8px"
                }}>
                  <CancelButton startIcon={<CancelIcon />} onClick={handleCancelAll}>Cancel</CancelButton>
                  <SaveButton startIcon={<SaveIcon />} onClick={handleFinalSave} disabled={isLoading}>Save</SaveButton>
                </Box>
              )}
            </Box>
          </AnimatedSlide>
        )}
      </Container>
    </Box>
  );
};

export default NomineeDetails;