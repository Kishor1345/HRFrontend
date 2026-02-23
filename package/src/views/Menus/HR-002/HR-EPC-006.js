/**
 * @fileoverview LanguageDetails Component
 * @module LanguageDetails
 * 
 * @description
 * -------------------------------------------------------------------------
 * LANGUAGE PROFICIENCY AND HINDI COMPETENCY MANAGEMENT
 * -------------------------------------------------------------------------
 * This component handles the recording of languages known by an employee,
 * including their ability to Read, Write, and Speak. 
 * 
 * It features a specialized section for Hindi Proficiency, as required by 
 * official language policy guidelines.
 * 
 * Key Functional Features:
 * 1. Local-First Persistence:
 *    Uses localStorage to cache unsaved changes. This prevents data loss if 
 *     the user accidentally refreshes the page before clicking 'Save'.
 * 
 * 2. Visual Diffing System:
 *    - Red Highlights: Local changes made by the user in the current session.
 *    - Orange Highlights: Fields flagged for correction by a Manager.
 * 
 * 3. Soft Delete and Undo:
 *    Allows users to mark a language for removal (strikethrough) and undo 
 *    the action before the final database commit.
 * 
 * 4. Automatic ID Mapping:
 *    Automatically synchronizes text labels with numeric IDs from master data 
 *    to ensure database integrity.
 * 
 * @author Rakshana
 * @date 02/01/2025
 * @version 1.1.0
 */

import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  Grid,
  Typography,
  Box,
  Container,
  Collapse,
  useTheme,
} from "@mui/material";
import {
  Translate,
  Save as SaveIcon,
  Cancel as CancelIcon,
} from "@mui/icons-material";
import { User } from "lucide-react";
import AnimatedSlide from "src/components/ui/Transition";
import CommonDataTable from "src/components/ui/TableData";
import DependentSectionCard from "src/components/ui/TopColorCard";
import { CancelButton, SaveButton } from "src/components/ui/Button";
import Dropdown from "src/components/ui/Dropdown";
import CommonCheckbox from "src/components/ui/Checkboxes";
import {
  useModificationTracker,
  TrackedDropdown,
} from "src/components/Process/ModifiedFields";

import Cookies from "js-cookie";
import {
  decryptData,
  encryptPayloadForGo,
} from "src/components/Encryption/EncryptionKey";
import { HostName } from "src/assets/host/Host";
import Swal from "sweetalert2";

/**
 * Field Mapping: UI Keys -> API Keys
 * This object ensures that front-end state properties (camelCase) are 
 * correctly mapped to the snake_case columns required by the Go API.
 */
const uiToApiFieldMap = {
  language: "language",
  canRead: "can_read",
  canWrite: "can_write",
  canSpeak: "can_speak",
  LevelofKnowledgeinHindi: "level_of_knowledge",
  WorkingKnowledgeofHindi: "working_knowledge",
  ProficiencyinHindi: "proficiency",
  p_row_id: "sad_id",
};

/* ==============================================================================
 * MAIN COMPONENT: LanguageDetails
 * ============================================================================== */
const LanguageDetails = ({
  color,
  employeeid,
  taskId,
  onTaskIdUpdate,
  onInitialDataLoad,
  onSectionSaveSuccess,
  serverModifiedData = [],
}) => {
  const theme = useTheme();
  const [languageList, setLanguageList] = useState([]);
  const [fetchedModifiedData, setFetchedModifiedData] = useState([]);
  const [initialApiData, setInitialApiData] = useState({});
  const [fetchedRowIds, setFetchedRowIds] = useState(new Set());
  const [showForm, setShowForm] = useState(false);
  const [editingIndex, setEditingIndex] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isPageDirty, setIsPageDirty] = useState(false);
  const [pendingDeletions, setPendingDeletions] = useState(new Set());
  const [pendingAdditions, setPendingAdditions] = useState([]);
  const [pendingUpdates, setPendingUpdates] = useState({});
  const [apiSectionData, setApiSectionData] = useState({
    language: [],
    LevelofKnowledgeinHindi: [],
    WorkingKnowledgeofHindi: [],
    ProficiencyinHindi: [],
  });

  const reportedDirtyFieldsRef = useRef(new Set());
  const originalEditDataRef = useRef(null);

  const defaultForm = {
    p_row_id: "",
    language: "",
    canRead: false,
    canWrite: false,
    canSpeak: false,
    LevelofKnowledgeinHindi: "",
    WorkingKnowledgeofHindi: "",
    ProficiencyinHindi: "",
    isActive: "1",
    isDeleted: false,
  };

  const [form, setForm] = useState(defaultForm);
  const [hindiForm, setHindiForm] = useState({
    ...defaultForm,
    language: "Hindi",
  });

  const apiFieldToUiField = useMemo(
    () =>
      Object.entries(uiToApiFieldMap).reduce((acc, [ui, api]) => {
        acc[api] = ui;
        return acc;
      }, {}),
    []
  );

  /* -------------------------------------------------------------------------- */
  /*                       Modification Tracking Logic                          */
  /* -------------------------------------------------------------------------- */

  /**
   * Reference data for current edit session.
   * Compares the current form values against the row values as they existed
   * before the 'Edit' button was clicked.
   */
  const baselineData =
    editingIndex !== null
      ? originalEditDataRef.current || defaultForm
      : defaultForm;

  const { modifiedFields: localModifiedFields } = useModificationTracker(
    baselineData,
    form
  );

  /**
   * Logic: Identify Manager Rejections (Orange Highlights)
   * Scans the serverModifiedData to find which specific rows and fields
   * were flagged by the approver.
   */
  const backendTableHighlights = useMemo(() => {
    const highlights = {};
    const sourceData =
      fetchedModifiedData.length > 0 ? fetchedModifiedData : serverModifiedData;

    if (sourceData?.length > 0 && languageList.length > 0) {
      sourceData.forEach((rec) => {
        let targetRowIndex = -1;
        if (rec.module_name === "HINDI_PROFICIENCY") {
          targetRowIndex = languageList.findIndex(
            (l) => l.language?.toLowerCase() === "hindi" && !l.isDeleted
          );
        } else {
          targetRowIndex = languageList.findIndex(
            (item) => String(item.p_row_id) === String(rec.row_id)
          );

          if (targetRowIndex === -1 && rec.is_deleted_json) {
            try {
              const m = JSON.parse(rec.is_deleted_json);
              if (m.language)
                targetRowIndex = languageList.findIndex(
                  (l) => l.language === m.language
                );
            } catch (e) {}
          }
        }

        if (targetRowIndex !== -1) {
          if (rec.modified_field && rec.is_deleted_json === null) {
            const uiKey =
              apiFieldToUiField[rec.modified_field] || rec.modified_field;
            highlights[`${targetRowIndex}-${uiKey}`] = true;
          }
          if (rec.is_deleted_json !== null) {
            highlights[`${targetRowIndex}-deleted`] = true;
          }
        }
      });
    }

    return highlights;
  }, [
    fetchedModifiedData,
    serverModifiedData,
    languageList,
    apiFieldToUiField,
  ]);

  /**
   * Logic: Local User Edits (Red Highlights)
   * Identifies fields that have changed compared to the original database record.
   */
  const tableHighlights = useMemo(() => {
    const highlights = { ...backendTableHighlights };

    languageList.forEach((row, index) => {
      Object.keys(row).forEach((uiKey) => {
        if (uiKey === "isDeleted") return;

        const cellKey = `${index}-${uiKey}`;
        const initialVal = initialApiData[cellKey];
        const currentVal = row[uiKey];

        let strInitial = initialVal == null ? "" : String(initialVal).trim();
        let strCurrent = currentVal == null ? "" : String(currentVal).trim();
        if (typeof row[uiKey] === "boolean") {
          strInitial =
            initialVal === true || initialVal === "1" || initialVal === 1
              ? "true"
              : "false";
          strCurrent = currentVal ? "true" : "false";
        }

        if (strInitial !== strCurrent) {
          highlights[cellKey] = true;
        }
      });

      if (row.isDeleted) {
        highlights[`${index}-deleted`] = true;
      }
    });

    return highlights;
  }, [languageList, initialApiData, backendTableHighlights]);

  /**
   * Form-level tracking
   * Determines which fields in the active modal should be highlighted.
   */
  const currentFormHighlights = useMemo(() => {
    const highlights = {};
    if (showForm && editingIndex !== null) {
      Object.keys(backendTableHighlights).forEach((key) => {
        if (key.startsWith(`${editingIndex}-`)) {
          highlights[key.split("-")[1]] = true;
        }
      });
    }
    Object.keys(localModifiedFields).forEach((key) => {
      if (localModifiedFields[key]) highlights[key] = true;
    });
    return highlights;
  }, [showForm, editingIndex, backendTableHighlights, localModifiedFields]);

  /**
   * Hindi Specific tracking
   * Extracts highlights specifically for the Hindi Proficiency card.
   */
  const hindiHighlights = useMemo(() => {
    const highlights = {};
    const hindiIndex = languageList.findIndex(
      (l) => l.language?.toLowerCase() === "hindi" && !l.isDeleted
    );
    if (hindiIndex !== -1) {
      Object.keys(tableHighlights).forEach((key) => {
        if (key.startsWith(`${hindiIndex}-`)) {
          const fieldName = key.split("-")[1];
          highlights[fieldName] = true;
        }
      });
    }
    return highlights;
  }, [languageList, tableHighlights]);
  useEffect(() => {
    const sourceData =
      fetchedModifiedData.length > 0 ? fetchedModifiedData : serverModifiedData;
    const hasMasters =
      apiSectionData.LevelofKnowledgeinHindi.length > 0 &&
      apiSectionData.WorkingKnowledgeofHindi.length > 0 &&
      apiSectionData.ProficiencyinHindi.length > 0;

    if (
      !sourceData ||
      sourceData.length === 0 ||
      languageList.length === 0 ||
      !hasMasters
    )
      return;

    const updatedList = [...languageList];
    let changed = false;

    sourceData.forEach((rec) => {
      let idx = -1;

      if (rec.module_name === "HINDI_PROFICIENCY") {
        idx = updatedList.findIndex(
          (l) => l.language?.toLowerCase() === "hindi" && !l.isDeleted
        );
      } else {
        idx = updatedList.findIndex(
          (item) => String(item.p_row_id) === String(rec.row_id)
        );
      }

      if (idx === -1) return;

      if (rec.modified_field && rec.is_deleted_json === null) {
        const apiField = rec.modified_field;
        let newVal = rec.current_value ?? "";

        const uiField = apiFieldToUiField[apiField];
        if (["canRead", "canWrite", "canSpeak"].includes(uiField)) {
          newVal =
            String(newVal) === "1" ||
            String(newVal).toLowerCase() === "true" ||
            String(newVal).toLowerCase() === "yes";
        }
        if (
          [
            "LevelofKnowledgeinHindi",
            "WorkingKnowledgeofHindi",
            "ProficiencyinHindi",
          ].includes(uiField)
        ) {
          const masterList = apiSectionData[uiField];
          if (masterList) {
            const matchedOption = masterList.find(
              (opt) =>
                opt.label?.trim().toLowerCase() ===
                String(newVal).trim().toLowerCase()
            );
            if (matchedOption) newVal = matchedOption.value;
          }
        }

        if (uiField && String(updatedList[idx][uiField]) !== String(newVal)) {
          updatedList[idx][uiField] = newVal;
          changed = true;
        }
      }
      if (rec.is_deleted_json !== null && !updatedList[idx].isDeleted) {
        updatedList[idx].isDeleted = true;
        changed = true;
        setPendingDeletions((prev) => new Set(prev).add(String(rec.row_id)));
      }
    });

    if (changed) {
      setLanguageList(updatedList);
      const newInit = { ...initialApiData };
      updatedList.forEach((r, i) =>
        Object.keys(r).forEach((k) => (newInit[`${i}-${k}`] = r[k]))
      );
      setInitialApiData(newInit);
      if (onInitialDataLoad) onInitialDataLoad(newInit);
    }
  }, [
    fetchedModifiedData,
    serverModifiedData,
    apiFieldToUiField,
    apiSectionData,
  ]);

  /**
   * Sync Effect: Hindi Sticky Footer
   * Automatically keeps the Hindi card in sync with the primary language list.
   */
  useEffect(() => {
    const hindiRow = languageList.find(
      (item) =>
        item.language?.toLowerCase().includes("hindi") && !item.isDeleted
    );
    if (hindiRow) {
      setHindiForm({ ...hindiRow });
    } else {
      setHindiForm({ ...defaultForm, language: "Hindi" });
    }
  }, [languageList]);

  /* -------------------------------------------------------------------------- */
  /*                               API Operations                               */
  /* -------------------------------------------------------------------------- */

  /**
   * Fetches Manager modification highlights from the server.
   */
  const fetchModifiedFields = async () => {
    if (!taskId) return;
    try {
      const jwtToken = Cookies.get("HRToken");
      const session_id = Cookies.get("session_id");
      const payload = {
        token: "HRFGVJISOVp1fncC",
        session_id,
        task_id: taskId,
      };
      const encrypted = await encryptPayloadForGo(payload);
      const res = await fetch(
        `${HostName}/sad_modifiedfields`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${jwtToken}`,
          },
          body: JSON.stringify({ Data: encrypted }),
        }
      );
      const data = await res.json();
      const decrypted = await decryptData(data.Data);

      if (decrypted.status === 200 || decrypted.Status === 200) {
        const records =
          decrypted.data?.records || decrypted.Data?.records || [];
        if (Array.isArray(records)) {
          setFetchedModifiedData(records);
        }
      }
    } catch (e) {
    }
  };

  useEffect(() => {
    if (taskId) fetchModifiedFields();
  }, [taskId]);

  const normalizeBool = (val) =>
    val === "YES" || val === "Yes" || val === "1" || val === 1 || val === true;
  
  const normalizeStr = (val) =>
    val === null || val === undefined ? "" : String(val);

  /**
   * Fetches the main list of languages associated with the employee.
   * Maps inconsistent API fields to a stable front-end object.
   */
  const fetchLanguageDetails = async (empId) => {
    if (!empId) {
      setLanguageList(pendingAdditions);
      return;
    }
    setIsLoading(true);

    try {
      const jwtToken = Cookies.get("HRToken");
      const session_id = Cookies.get("session_id");
      const pureEmployeeId = empId?.split("-")[0]?.trim();

      const payload = {
        token: "HRFGVJISOVp1fncC",
        session_id,
        employeeid: pureEmployeeId,
      };
      const encrypted = await encryptPayloadForGo(payload);
      const res = await fetch(`${HostName}/EmployeeLanguageDetails`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ Data: encrypted }),
      });

      let rawList = [];
      try {
        const json = await res.json();
        const decrypted = await decryptData(json.Data);
        if (decrypted?.Status === 200) {
          if (Array.isArray(decrypted.Data?.languages))
            rawList = decrypted.Data.languages;
          else if (Array.isArray(decrypted.Data)) rawList = decrypted.Data;
        }
      } catch (e) {}

      const transformedList = rawList.map((item, index) => ({
        p_row_id: item.sad_id || item.p_row_id || index + 1,
        language: normalizeStr(item.language),
        canRead: normalizeBool(item.read || item.can_read),
        canWrite: normalizeBool(item.write || item.can_write),
        canSpeak: normalizeBool(item.speak || item.can_speak),
        LevelofKnowledgeinHindi:
          item.hindi_level_of_knowledge || item.level_of_knowledge || "",
        WorkingKnowledgeofHindi:
          item.hindi_working_knowledge || item.working_knowledge || "",
        ProficiencyinHindi: item.hindi_proficiency || item.proficiency || "",
        isActive: normalizeStr(item.is_active || "1"),
        isDeleted: !!item.is_deleted,
      }));

      setFetchedRowIds(
        new Set(transformedList.map((item) => String(item.p_row_id)))
      );
      const originalSnapshot = {};
      transformedList.forEach((row, index) => {
        Object.keys(row).forEach((key) => {
          originalSnapshot[`${index}-${key}`] = row[key];
        });
      });
      setInitialApiData(originalSnapshot);
      Object.entries(pendingUpdates).forEach(([rowId, updatedRow]) => {
        const idx = transformedList.findIndex(
          (item) => String(item.p_row_id) === rowId
        );
        if (idx !== -1) transformedList[idx] = updatedRow;
      });
      let finalList = transformedList.map((item) => {
        if (pendingDeletions.has(String(item.p_row_id)))
          return { ...item, isDeleted: true };
        return item;
      });
      finalList = [...finalList, ...pendingAdditions];

      setLanguageList(finalList);
      setIsPageDirty(
        pendingAdditions.length > 0 ||
          pendingDeletions.size > 0 ||
          Object.keys(pendingUpdates).length > 0
      );
      if (onInitialDataLoad) onInitialDataLoad(originalSnapshot);
    } catch (err) {
      setLanguageList(pendingAdditions);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (employeeid) fetchLanguageDetails(employeeid);
    else {
      setLanguageList(pendingAdditions);
      setPendingDeletions(new Set());
    }
  }, [employeeid]);

  const RequiredAsterisk = () => (
    <span style={{ color: "red", marginLeft: "2px" }}>*</span>
  );

  /**
   * Universal Master Data Fetcher
   */
  const fetchMaster = async (url, payload = {}) => {
    try {
      const jwtToken = Cookies.get("HRToken");
      const session_id = Cookies.get("session_id");
      const fullPayload = { token: "HRFGVJISOVp1fncC", session_id, ...payload };
      const encrypted = await encryptPayloadForGo(fullPayload);
      const res = await fetch(`${HostName}/${url}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ Data: encrypted }),
      });
      const data = await res.json();
      const dec = await decryptData(data.Data);
      return dec.Status === 200 ? dec.Data : [];
    } catch (e) {
      return [];
    }
  };
  useEffect(() => {
    const initMasters = async () => {
      const langs = await fetchMaster("LanguageMaster");
      const knowledge = await fetchMaster("OfficialLanguage", {
        questiontype: "Knowledge",
      });
      const working = await fetchMaster("OfficialLanguage", {
        questiontype: "Working",
      });
      const proficiency = await fetchMaster("OfficialLanguage", {
        questiontype: "Proficiency",
      });

      setApiSectionData({
        language: (langs || [])
          .filter((r) => r.isactive == 1)
          .map((r) => ({ label: r.langname, value: r.langname })),
        LevelofKnowledgeinHindi: (knowledge || [])
          .filter((r) => r.isactive == 1)
          .map((r) => ({ label: r.optiontext, value: r.id })),
        WorkingKnowledgeofHindi: (working || [])
          .filter((r) => r.isactive == 1)
          .map((r) => ({ label: r.optiontext, value: r.id })),
        ProficiencyinHindi: (proficiency || [])
          .filter((r) => r.isactive == 1)
          .map((r) => ({ label: r.optiontext, value: r.id })),
      });
    };
    initMasters();
  }, []);

  /**
   * Logic: Synchronizing Hindi Row IDs
   * If the user selects a Hindi option, we ensure that the corresponding 
   * row in the main language list is updated with the numeric ID from the master data.
   */
  useEffect(() => {
    if (languageList.length === 0) return;
    const hasMasters = apiSectionData.LevelofKnowledgeinHindi.length > 0;
    if (!hasMasters) return;

    let updated = false;
    const normalizedList = languageList.map((item) => {
      if (!item.language?.toLowerCase().includes("hindi")) return item;

      const newItem = { ...item };
      const mapToId = (currentVal, masterList) => {
        if (!currentVal) return "";
        if (typeof currentVal === "number") return currentVal;
        if (!isNaN(currentVal)) return Number(currentVal);
        const found = masterList.find(
          (m) =>
            m.label?.trim().toLowerCase() ===
            String(currentVal).trim().toLowerCase()
        );
        return found ? found.value : currentVal;
      };

      const newKn = mapToId(
        item.LevelofKnowledgeinHindi,
        apiSectionData.LevelofKnowledgeinHindi
      );
      const newWk = mapToId(
        item.WorkingKnowledgeofHindi,
        apiSectionData.WorkingKnowledgeofHindi
      );
      const newPr = mapToId(
        item.ProficiencyinHindi,
        apiSectionData.ProficiencyinHindi
      );

      if (
        newKn !== item.LevelofKnowledgeinHindi ||
        newWk !== item.WorkingKnowledgeofHindi ||
        newPr !== item.ProficiencyinHindi
      ) {
        newItem.LevelofKnowledgeinHindi = newKn;
        newItem.WorkingKnowledgeofHindi = newWk;
        newItem.ProficiencyinHindi = newPr;
        updated = true;
      }
      return newItem;
    });

    if (updated) {
      setLanguageList(normalizedList);
      const newInit = { ...initialApiData };
      normalizedList.forEach((row, index) => {
        if (row.language?.toLowerCase().includes("hindi")) {
          newInit[`${index}-LevelofKnowledgeinHindi`] =
            row.LevelofKnowledgeinHindi;
          newInit[`${index}-WorkingKnowledgeofHindi`] =
            row.WorkingKnowledgeofHindi;
          newInit[`${index}-ProficiencyinHindi`] = row.ProficiencyinHindi;
        }
      });
      setInitialApiData(newInit);
      normalizedList.forEach((row) => {
        if (row.language?.toLowerCase().includes("hindi")) {
          const rowId = String(row.p_row_id);
          if (pendingAdditions.some((r) => String(r.p_row_id) === rowId)) {
            setPendingAdditions((prev) =>
              prev.map((r) => (String(r.p_row_id) === rowId ? row : r))
            );
          } else if (fetchedRowIds.has(rowId)) {
            setPendingUpdates((prev) => ({ ...prev, [rowId]: row }));
          }
        }
      });
    }
  }, [apiSectionData.LevelofKnowledgeinHindi, languageList.length]);

  /* -------------------------------------------------------------------------- */
  /*                             Event Handlers                                 */
  /* -------------------------------------------------------------------------- */

  const handleDropdownChange = (name, sel) =>
    setForm((prev) => ({ ...prev, [name]: sel?.value || "" }));

  const handleCheckboxChange = (name, checked) =>
    setForm((prev) => ({ ...prev, [name]: checked ? true : false }));

  /**
   * Handles changes in the specific Hindi Proficiency section.
   * Automatically updates or adds a 'Hindi' row in the primary language table.
   */
  const handleHindiDropdownChange = (name, sel) => {
    const newVal = sel?.value || "";
    setHindiForm((prev) => ({ ...prev, [name]: newVal }));
    let updatedList = languageList.map((item) => ({ ...item }));

    const existingIndex = updatedList.findIndex(
      (item) =>
        item.language?.toLowerCase().includes("hindi") && !item.isDeleted
    );
    let newRecord;

    if (existingIndex !== -1) {
      newRecord = {
        ...updatedList[existingIndex],
        [name]: newVal,
        language: "Hindi",
      };
      updatedList[existingIndex] = newRecord;
    } else {
      const currentIds = updatedList.map((e) => Number(e.p_row_id) || 0);
      const maxId = currentIds.length > 0 ? Math.max(...currentIds) : 0;
      newRecord = {
        ...defaultForm,
        p_row_id: maxId + 1,
        [name]: newVal,
        language: "Hindi",
      };
      updatedList.push(newRecord);
    }

    setLanguageList(updatedList);
    const existingId = String(newRecord.p_row_id);
    if (existingIndex !== -1 && fetchedRowIds.has(existingId)) {
      setPendingUpdates((prev) => ({ ...prev, [existingId]: newRecord }));
    } else {
      setPendingAdditions((prev) => {
        const exists = prev.some((r) => String(r.p_row_id) === existingId);
        if (exists)
          return prev.map((r) =>
            String(r.p_row_id) === existingId ? newRecord : r
          );
        return [...prev, newRecord];
      });
    }

    setIsPageDirty(true);
  };

  /**
   * Adds or Updates a language record in local state.
   */
  const handleLocalAddUpdate = () => {
    if (!form.language) {
      Swal.fire({ icon: "warning", text: "Please select a language." });
      return;
    }

    let updatedList = [...languageList];
    let newRecord;
    const processedForm = { ...form };
    if (!processedForm.language.toLowerCase().includes("hindi")) {
      processedForm.LevelofKnowledgeinHindi = "";
      processedForm.WorkingKnowledgeofHindi = "";
      processedForm.ProficiencyinHindi = "";
    }

    if (editingIndex === null) {
      const currentIds = languageList.map((e) => Number(e.p_row_id || 0));
      const maxId = currentIds.length > 0 ? Math.max(...currentIds) : 0;
      newRecord = { ...processedForm, p_row_id: maxId + 1 };
      updatedList.push(newRecord);
      setPendingAdditions((prev) => [...prev, newRecord]);
    } else {
      const existingId = String(updatedList[editingIndex].p_row_id);
      newRecord = { ...processedForm, p_row_id: existingId };
      updatedList[editingIndex] = newRecord;
      if (fetchedRowIds.has(existingId)) {
        setPendingUpdates((prev) => ({ ...prev, [existingId]: newRecord }));
      } else {
        setPendingAdditions((prev) =>
          prev.map((r) => (String(r.p_row_id) === existingId ? newRecord : r))
        );
      }
    }

    setLanguageList(updatedList);
    setIsPageDirty(true);
    resetForm();

    Swal.fire({
      icon: "success",
      title: editingIndex === null ? "Added to List" : "Updated in List",
      text: "Changes highlighted in table. Click Save to commit.",
      timer: 1500,
      showConfirmButton: false,
    });
  };

  /**
   * Soft Deletion: Marks row as deleted visually and prepares it for API batch removal.
   */
  const handleDelete = async (index) => {
    const result = await Swal.fire({
      title: "Remove Language?",
      text: "Mark for deletion?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      confirmButtonText: "Remove",
    });
    if (!result.isConfirmed) return;

    const rowId = String(languageList[index].p_row_id);
    const updatedList = [...languageList];
    updatedList[index] = { ...updatedList[index], isDeleted: true };

    setLanguageList(updatedList);
    setPendingDeletions((prev) => new Set([...prev, rowId]));
    setPendingAdditions((prev) =>
      prev.filter((r) => String(r.p_row_id) !== rowId)
    );
    setIsPageDirty(true);
  };

  /**
   * Restoration Logic: Undoes a pending deletion.
   */
  const handleUndo = (index) => {
    const rowId = String(languageList[index].p_row_id);
    const updatedList = [...languageList];
    updatedList[index] = { ...updatedList[index], isDeleted: false };
    setLanguageList(updatedList);
    setPendingDeletions((prev) => {
      const newSet = new Set(prev);
      newSet.delete(rowId);
      return newSet;
    });
    setIsPageDirty(true);
  };

  /**
   * API Transformer: UI Object -> API Structure
   * Calculates specific 'modified_columns' for audit logging.
   */
  const transformFormToApi = (item, index, initialDataSnapshot) => {
    const rowModifiedColumns = [];
    Object.keys(item).forEach((uiKey) => {
      if (uiKey === "isDeleted") return;
      const cellKey = `${index}-${uiKey}`;
      const initialValue = initialDataSnapshot[cellKey];
      const currentValue = item[uiKey];

      let sInit = initialValue == null ? "" : String(initialValue);
      let sCurr = currentValue == null ? "" : String(currentValue);
      
      if (typeof currentValue === "boolean") {
        sInit =
          initialValue === true || initialValue === "1" || initialValue === 1
            ? "true"
            : "false";
        sCurr = currentValue ? "true" : "false";
      }

      if (sInit !== sCurr) {
        const apiField = uiToApiFieldMap[uiKey];
        if (
          apiField &&
          apiField !== "sad_id" &&
          !apiField.startsWith("hindi_") &&
          apiField !== "level_of_knowledge" &&
          apiField !== "working_knowledge" &&
          apiField !== "proficiency"
        ) {
          rowModifiedColumns.push(apiField);
        }
      }
    });

    const isHindi = item.language?.toLowerCase() === "hindi";

    return {
      sad_id: Number(item.p_row_id) || 0,
      language: item.language,
      can_read: item.canRead ? 1 : 0,
      can_write: item.canWrite ? 1 : 0,
      can_speak: item.canSpeak ? 1 : 0,
      level_of_knowledge: isHindi ? item.LevelofKnowledgeinHindi : null,
      working_knowledge: isHindi ? item.WorkingKnowledgeofHindi : null,
      proficiency: isHindi ? item.ProficiencyinHindi : null,
      is_deleted: item.isDeleted ? 1 : 0,
      modified_columns: rowModifiedColumns,
    };
  };

  const getOptionLabel = (val, options) => {
    const found = options?.find((opt) => String(opt.value) === String(val));
    return found ? found.label : val || "";
  };

  /**
   * Main Persistence Handler: Encrypts and batches all changes for the server.
   */
  const handleFinalSave = async () => {
    if (!taskId) {
      Swal.fire({ icon: "error", text: "Task ID missing." });
      return;
    }
    if (languageList.length === 0) {
      Swal.fire({
        icon: "warning",
        title: "No Data",
        text: "Please add language details first.",
      });
      return;
    }

    try {
      setIsLoading(true);
      const jwtToken = Cookies.get("HRToken");
      const session_id = Cookies.get("session_id");
      const pureId = employeeid?.split("-")[0]?.trim();

      const language_data = languageList.map((item, index) =>
        transformFormToApi(item, index, initialApiData)
      );
      let hindi_data = [];
      const hindiIndex = languageList.findIndex(
        (item) => item.language?.toLowerCase() === "hindi"
      );

      if (hindiIndex !== -1) {
        const hindiRow = languageList[hindiIndex];
        const hindiModCols = [];

        const checkMod = (uiKey, apiLabel) => {
          const cellKey = `${hindiIndex}-${uiKey}`;
          const initVal = initialApiData[cellKey];
          const currVal = hindiRow[uiKey];
          if (String(initVal || "") !== String(currVal || "")) {
            hindiModCols.push(apiLabel);
          }
        };

        checkMod("LevelofKnowledgeinHindi", "level_of_knowledge");
        checkMod("WorkingKnowledgeofHindi", "working_knowledge");
        checkMod("ProficiencyinHindi", "proficiency");

        hindi_data.push({
          sad_id: Number(hindiRow.p_row_id) || 0,
          level_of_knowledge: getOptionLabel(
            hindiRow.LevelofKnowledgeinHindi,
            apiSectionData.LevelofKnowledgeinHindi
          ),
          working_knowledge: getOptionLabel(
            hindiRow.WorkingKnowledgeofHindi,
            apiSectionData.WorkingKnowledgeofHindi
          ),
          proficiency: getOptionLabel(
            hindiRow.ProficiencyinHindi,
            apiSectionData.ProficiencyinHindi
          ),
          is_deleted: hindiRow.isDeleted ? 1 : 0,
          modified_columns: hindiModCols,
        });
      }

      const payload = {
        token: "HRFGVJISOVp1fncC",
        action_type: "saveasdraft",
        P_id: session_id,
        task_id: taskId,
        process_id: 2,
        task_status_id: 6,
        employee_id: pureId,
        initiated_by: "Admin",
        user_role: "HR_ADMIN",
        updated_by: pureId,
        p_row_id: 0,
        module_name: "LANGUAGE_DETAILS",
        contact_data: null,
        dependents_data: null,
        experience_data: null,
        nominee_data: null,
        education_data: null,
        language_data: language_data,
        hindi_data: hindi_data,
      };

      const encrypted = await encryptPayloadForGo(payload);
      const res = await fetch(`${HostName}/SadBasicDetails`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ Data: encrypted }),
      });
      const data = await res.json();
      const decrypted = await decryptData(data.Data);

      let finalTaskId = decrypted.Data?.task_id || taskId;
      if (finalTaskId !== taskId && onTaskIdUpdate) onTaskIdUpdate(finalTaskId);
      if (decrypted.Status !== 200)
        throw new Error(decrypted.message || "Save failed");
      setPendingDeletions(new Set());
      setPendingAdditions([]);
      setPendingUpdates({});
      setIsPageDirty(false);
      localStorage.removeItem(`languagePendings_${employeeid}`);

      if (onSectionSaveSuccess) onSectionSaveSuccess(finalTaskId);

      Swal.fire({
        icon: "success",
        title: "Saved",
        text: "Language details saved successfully!",
      });
      resetForm();

      fetchLanguageDetails(employeeid);
      fetchModifiedFields();
    } catch (err) {
      Swal.fire({ icon: "error", text: err.message || "Failed to save" });
    } finally {
      setIsLoading(false);
    }
  };

  const resetForm = () => {
    setForm(defaultForm);
    setEditingIndex(null);
    setShowForm(false);
    originalEditDataRef.current = null;
    if (reportedDirtyFieldsRef.current) reportedDirtyFieldsRef.current.clear();
  };

  const handleEdit = (index) => {
    if (languageList[index].isDeleted) {
      Swal.fire({
        icon: "info",
        text: "Cannot edit a record marked for deletion.",
      });
      return;
    }
    const item = languageList[index];
    originalEditDataRef.current = JSON.parse(JSON.stringify(item));
    setForm(item);
    setEditingIndex(index);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleCancelAll = () => {
    if (isPageDirty) {
      Swal.fire({
        title: "Discard Changes?",
        text: "You have unsaved changes. Reloading data...",
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: "Yes, Discard",
      }).then((res) => {
        if (res.isConfirmed) {
          setPendingDeletions(new Set());
          setPendingAdditions([]);
          setPendingUpdates({});
          localStorage.removeItem(`languagePendings_${employeeid}`);
          fetchLanguageDetails(employeeid);
          fetchModifiedFields();
        }
      });
    } else {
      fetchLanguageDetails(employeeid);
      fetchModifiedFields();
    }
  };
  useEffect(() => {
    if (employeeid) {
      const key = `languagePendings_${employeeid}`;
      const stored = localStorage.getItem(key);
      if (stored) {
        const { pendingAdditions, pendingDeletions, pendingUpdates } =
          JSON.parse(stored);
        setPendingAdditions(pendingAdditions);
        setPendingDeletions(new Set(pendingDeletions));
        setPendingUpdates(pendingUpdates);
        setIsPageDirty(true);
      }
    }
  }, [employeeid]);
  useEffect(() => {
    if (!employeeid) return;
    const key = `languagePendings_${employeeid}`;
    const toStore = {
      pendingAdditions,
      pendingDeletions: Array.from(pendingDeletions),
      pendingUpdates,
    };
    localStorage.setItem(key, JSON.stringify(toStore));
  }, [pendingAdditions, pendingDeletions, pendingUpdates, employeeid]);

  /**
   * Table Cell Renderer: Modification Highlights
   */
  const renderModifiedCell = (row, index, fieldKey) => {
    const cellKey = `${index}-${fieldKey}`;
    const isModified = tableHighlights[cellKey];
    const isDeleted = row.isDeleted;
    let displayVal = row[fieldKey];

    if (typeof displayVal === "boolean") displayVal = displayVal ? "Yes" : "No";

    return (
      <Box
        component="span"
        sx={{
          ...(isModified &&
            !isDeleted && {
              border: `1px dashed ${color}`,
              backgroundColor: `${color}15`,
              borderRadius: "4px",
              px: 1,
              py: 0.5,
              display: "inline-block",
              width: "100%",
              fontWeight: 600,
            }),
          ...(isDeleted && {
            textDecoration: "line-through",
            color: "#94a3b8",
            opacity: 0.6,
          }),
        }}
      >
        {displayVal || "-"}
      </Box>
    );
  };

  const SectionHeader = ({ icon: Icon, title, gradient }) => (
    <Box
      sx={{
        mb: 2,
        display: "flex",
        alignItems: "center",
        gap: 2,
        justifyContent: "flex-start",
      }}
    >
      <Box sx={{ p: 1, borderRadius: 2, background: gradient, color: "#fff" }}>
        <Icon size={20} />
      </Box>
      <Typography
        variant="h6"
        fontWeight={700}
        sx={{
          background: gradient,
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
        }}
      >
        {title}
      </Typography>
    </Box>
  );

  /* ==============================================================================
   * RENDER UI
   * ============================================================================== */
  return (
    <Box sx={{ minHeight: "100vh", p: { xs: 1, sm: 2 } }}>
      <SectionHeader icon={User} title="Language Details" gradient={color} />
      <Container maxWidth={false}>
        {isLoading && <Typography textAlign="center">Loading...</Typography>}

        {/* --- Section: Add/Edit Form Card --- */}
        <Collapse in={showForm} timeout="auto" unmountOnExit>
          <DependentSectionCard color={color}>
            <SectionHeader
              icon={User}
              title={editingIndex !== null ? "Edit Language" : "Add Language"}
              gradient={color}
            />
            <Grid container spacing={3}>
              <Grid item xs={12} sm={6} md={4} lg={4}>
                <TrackedDropdown
                  Component={Dropdown}
                  options={apiSectionData.language || []}
                  value={
                    apiSectionData.language?.find(
                      (l) => l.value === form.language
                    ) || null
                  }
                  onChange={(selected) =>
                    handleDropdownChange("language", selected)
                  }
                  name="language"
                  label="Language"
                  modifiedFields={currentFormHighlights}
                />
              </Grid>
              <Grid item xs={12} sm={6} md={4} lg={2.5}>
                <CommonCheckbox
                  label="Read"
                  name="canRead"
                  checked={form.canRead}
                  onChange={(val) => handleCheckboxChange("canRead", val)}
                />
              </Grid>
              <Grid item xs={12} sm={6} md={4} lg={2.5}>
                <CommonCheckbox
                  label="Write"
                  name="canWrite"
                  checked={form.canWrite}
                  onChange={(val) => handleCheckboxChange("canWrite", val)}
                />
              </Grid>
              <Grid item xs={12} sm={6} md={4} lg={2.5}>
                <CommonCheckbox
                  label="Speak"
                  name="canSpeak"
                  checked={form.canSpeak}
                  onChange={(val) => handleCheckboxChange("canSpeak", val)}
                />
              </Grid>
            </Grid>
            <Box
              sx={{
                mt: 3,
                display: "flex",
                justifyContent: "flex-end",
                gap: 2,
              }}
            >
              <CancelButton onClick={resetForm} color={color} />
              <SaveButton
                onClick={handleLocalAddUpdate}
                color={color}
                isEditing={editingIndex !== null}
                label={editingIndex !== null ? "Update" : "Add"}
              />
            </Box>
          </DependentSectionCard>
        </Collapse>

        <AnimatedSlide direction="up" in={true} timeout={1200}>
          <Box sx={{ mt: 2 }}>
            
            {/* --- Section: Language List Grid --- */}
            <CommonDataTable
              color={color}
              showAddButton={true}
              onAdd={() => {
                resetForm();
                setShowForm(true);
              }}
              enableActions={!showForm}
              columns={[
                {
                  id: "language",
                  label: "Language",
                  render: (row, i) => renderModifiedCell(row, i, "language"),
                },
                {
                  id: "canRead",
                  label: "Read",
                  render: (row, i) => renderModifiedCell(row, i, "canRead"),
                },
                {
                  id: "canWrite",
                  label: "Write",
                  render: (row, i) => renderModifiedCell(row, i, "canWrite"),
                },
                {
                  id: "canSpeak",
                  label: "Speak",
                  render: (row, i) => renderModifiedCell(row, i, "canSpeak"),
                },
              ]}
              data={languageList}
              onEdit={(row, idx) => handleEdit(idx)}
              onDelete={(idx) => {
                if (languageList[idx].isDeleted) handleUndo(idx);
                else handleDelete(idx);
              }}
            />

            {/* --- Section: Hindi Sticky Proficiency Card --- */}
            <Box sx={{ mt: 3 }}>
              <DependentSectionCard color={color}>
                <SectionHeader
                  icon={Translate}
                  title="Hindi Proficiency"
                  gradient="linear-gradient(135deg, #388e3c, #4caf50)"
                />
                <Grid container spacing={3}>
                  <Grid item xs={12} md={4}>
                    <TrackedDropdown
                      Component={Dropdown}
                      options={apiSectionData.LevelofKnowledgeinHindi}
                      value={
                        apiSectionData.LevelofKnowledgeinHindi?.find(
                          (o) =>
                            String(o.value) ===
                            String(hindiForm.LevelofKnowledgeinHindi)
                        ) || null
                      }
                      onChange={(s) =>
                        handleHindiDropdownChange("LevelofKnowledgeinHindi", s)
                      }
                      label="Level of Knowledge in Hindi"
                      name="LevelofKnowledgeinHindi"
                      modifiedFields={hindiHighlights}
                    />
                  </Grid>
                  <Grid item xs={12} md={4}>
                    <TrackedDropdown
                      Component={Dropdown}
                      options={apiSectionData.WorkingKnowledgeofHindi}
                      value={
                        apiSectionData.WorkingKnowledgeofHindi?.find(
                          (o) =>
                            String(o.value) ===
                            String(hindiForm.WorkingKnowledgeofHindi)
                        ) || null
                      }
                      onChange={(s) =>
                        handleHindiDropdownChange("WorkingKnowledgeofHindi", s)
                      }
                      label="Working Knowledge of Hindi"
                      name="WorkingKnowledgeofHindi"
                      modifiedFields={hindiHighlights}
                    />
                  </Grid>
                  <Grid item xs={12} md={4}>
                    <TrackedDropdown
                      Component={Dropdown}
                      options={apiSectionData.ProficiencyinHindi}
                      value={
                        apiSectionData.ProficiencyinHindi?.find(
                          (o) =>
                            String(o.value) ===
                            String(hindiForm.ProficiencyinHindi)
                        ) || null
                      }
                      onChange={(s) =>
                        handleHindiDropdownChange("ProficiencyinHindi", s)
                      }
                      label="Proficiency in Hindi"
                      name="ProficiencyinHindi"
                      modifiedFields={hindiHighlights}
                    />
                  </Grid>
                </Grid>
              </DependentSectionCard>
            </Box>

            {/* --- Footer Action Buttons --- */}
            {(languageList.length > 0 || isPageDirty) && !showForm && (
              <Box
                sx={{
                  mt: 4,
                  p: 2,
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: 2,
                  borderRadius: "0 0 8px 8px",
                }}
              >
                <CancelButton
                  startIcon={<CancelIcon />}
                  onClick={handleCancelAll}
                >
                  Cancel
                </CancelButton>
                <SaveButton
                  startIcon={<SaveIcon />}
                  onClick={handleFinalSave}
                  disabled={isLoading}
                >
                  Save
                </SaveButton>
              </Box>
            )}
          </Box>
        </AnimatedSlide>
      </Container>
    </Box>
  );
};

export default LanguageDetails;