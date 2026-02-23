
/**
 * @fileoverview AddressDetails Component
 * @module AddressDetails
 * 
 * @description 
 * This form allows employees to view and edit their "Current" and "Permanent" communication addresses.
 * 
 * Key Features:
 * 1. **Cascading Dropdowns**: Selecting a Country filters States, which filters Cities/Districts.
 * 2. **"Same as Current" Logic**: One-click synchronization to copy Current Address to Permanent Address.
 * 3. **Quarters Logic**: Detects if an employee lives in company quarters and sets the Current Address to Read-Only.
 * 4. **Modification Tracking**: Highlights fields that have been modified (either by the user or rejected by a manager).
 * 5. **Reverse Lookup**: Automatically matches text labels (e.g., "India") from the API to their Dropdown IDs (e.g., "101").
 * 
 * @author Rakshana
 * @date 29/12/2025
 * @version 1.0.1
 * 
 */

import React, { useEffect, useState, useRef, useMemo } from "react";
import {
  Grid,
  Typography,
  Box,
  Divider,
} from "@mui/material";
import { PinDrop, HomeWork } from "@mui/icons-material";
import AnimatedSlide from "src/components/ui/Transition";
import DependentSectionCard from "src/components/ui/TopColorCard";
import { CancelButton, SaveButton } from "src/components/ui/Button";
import Dropdown from "src/components/ui/Dropdown";
import CommonCheckbox from "src/components/ui/Checkboxes";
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
import {  HostName} from "src/assets/host/Host";
import Swal from "sweetalert2";


/**
 * Mapping object to translate Frontend UI keys (camelCase) to Backend API keys (snake_case).
 * Used primarily when identifying which specific fields were modified/rejected by a manager.
 */
const uiToApiFieldMap = {
  current_address1: "present_address1",
  current_address2: "present_address2",
  current_country: "present_country",
  current_state: "present_state",
  current_district: "present_district",
  current_city: "present_city",
  current_pinCode: "present_pincode",
  permanent_address1: "permanent_address1",
  permanent_address2: "permanent_address2",
  permanent_country: "permanent_country",
  permanent_state: "permanent_state",
  permanent_district: "permanent_district",
  permanent_city: "permanent_city",
  permanent_pinCode: "permanent_pincode",
};

/**
 * Reusable Header component for section titles (Current Address / Permanent Address).
 */
const SectionHeader = ({ icon: Icon, title, subtitle, color }) => (
  <Box sx={{ mb: 3 }}>
    <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 1 }}>
      <Box sx={{ p: 1.5, borderRadius: 2, background: color || "#1976d2", display: "flex" }}>
        <Icon sx={{ color: "#fff" }} />
      </Box>
      <Box>
        <Typography variant="h5" fontWeight={800} sx={{ color: "#0f172a" }}>
          {title}
        </Typography>
        {subtitle && (
          <Typography variant="body2" color="text.secondary">
            {subtitle}
          </Typography>
        )}
      </Box>
    </Box>
    <Box sx={{ height: 3, borderRadius: 2, background: color || "#1976d2", opacity: 0.3 }} />
  </Box>
);

const gridRowStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(5, 1fr)",
  gap: "16px",
  marginBottom: "16px",
};

/* ==============================================================================
 * MAIN COMPONENT: ADDRESS DETAILS
 * ============================================================================== */

/**
 * @param {string} color - Theme color for the section headers.
 * @param {string} employeeid - The unique ID of the employee (e.g., "EMP001").
 * @param {string} taskId - The current workflow task ID (required for saving).
 * @param {function} onTaskIdUpdate - Callback when a new Task ID is generated after saving.
 * @param {function} onInitialDataLoad - Callback to inform parent components that data is ready.
 * @param {Array} serverModifiedData - List of fields that backend flags as "modified" (for highlighting).
 */
const AddressDetails = ({
  color,
  employeeid,
  taskId,
  onTaskIdUpdate,
  onInitialDataLoad,
  onSectionSaveSuccess,
  serverModifiedData = []
}) => {
  
  const [isLoading, setIsLoading] = useState(false);   // Loading spinner state
  const [isDataLoaded, setIsDataLoaded] = useState(false); // Flag to prevent premature rendering
  const [isSame, setIsSame] = useState(false);         // Checkbox state: "Same as Current Address"
  const [isQuarterAllocated, setIsQuarterAllocated] = useState(false); // Flag: True if employee lives in company housing
  const [savedModifiedFields, setSavedModifiedFields] = useState({}); // Stores fields previously modified/rejected
  const [masterData, setMasterData] = useState({
    country: [],
    state: [], city: [], district: [],
    permanentState: [], permanentCity: [], permanentDistrict: [],
  });
  
  const [errors, setErrors] = useState({}); // Validation error messages
  const defaultForm = {
    current_address1: "", current_address2: "",
    current_country: "", current_countryCode: "",
    current_state: "", current_stateId: "",
    current_district: "", current_districtId: "",
    current_city: "", current_cityId: "",
    current_pinCode: "",
    permanent_address1: "", permanent_address2: "",
    permanent_country: "", permanent_countryCode: "",
    permanent_state: "", permanent_stateId: "",
    permanent_district: "", permanent_districtId: "",
    permanent_city: "", permanent_cityId: "",
    permanent_pinCode: "",
  };
  
  const [form, setForm] = useState(defaultForm);
  const [initialApiData, setInitialApiData] = useState(defaultForm); // Snapshot of original data for comparison

  /* -------------------------------------------------------------------------- */
  /* TRACKING & HIGHLIGHTING LOGIC */
  /* -------------------------------------------------------------------------- */
  const { modifiedFields: localModifiedFields } = useModificationTracker(initialApiData, form);
  const apiFieldToUiField = useMemo(() =>
    Object.entries(uiToApiFieldMap).reduce((acc, [ui, api]) => {
      acc[api] = ui; return acc;
    }, {}), []
  );

  /**
   * PROCESS 1: Fetch Saved Modified Fields
   * Checks if a manager has previously rejected specific fields (e.g., "Address 1 is incorrect").
   * These fields will be highlighted in yellow/red on the UI.
   */
  const fetchSavedModifiedFields = async (currentTaskId) => {
    if (!currentTaskId) return;
    try {
      const jwtToken = Cookies.get("HRToken");
      const session_id = Cookies.get("session_id");
      
      const payload = { token: "HRFGVJISOVp1fncC", session_id, task_id: currentTaskId };
      const encrypted = await encryptPayloadForGo(payload);
      
      const res = await fetch(`${HostName}/sad_modifiedfields`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${jwtToken}` },
        body: JSON.stringify({ Data: encrypted })
      });
      
      const data = await res.json();
      const decrypted = await decryptData(data.Data);
      
      if (decrypted.status === 200 && decrypted.data?.records) {
        const highlights = {};
        const valuesToUpdate = {};
        
        decrypted.data.records
          .filter(record => record.module_name === "CONTACT_DETAILS")
          .forEach(record => {
            const apiField = record.modified_field;
            const uiKey = apiFieldToUiField[apiField];
            if (uiKey) {
              highlights[uiKey] = true; // Mark for highlighting
              if(record.current_value !== null && record.current_value !== undefined) {
                 valuesToUpdate[uiKey] = record.current_value;
              }
            }
          });
        
        setSavedModifiedFields(highlights);
        if (Object.keys(valuesToUpdate).length > 0) {
          setForm(prev => ({ ...prev, ...valuesToUpdate }));
          setInitialApiData(prev => ({ ...prev, ...valuesToUpdate }));
        }
      }
    } catch (err) {
    }
  };
  useEffect(() => {
    if (taskId && isDataLoaded) fetchSavedModifiedFields(taskId);
  }, [taskId, isDataLoaded]);

  /**
   * PROCESS 2: Sync ID from Label (Reverse Lookup)
   * The API often sends text (e.g., "India") but our dropdowns need IDs (e.g., "101").
   * This logic iterates through master lists to find the ID matching the text label.
   */
  const syncIdFromLabel = (label, masterList, currentId, idField) => {
    if (label && masterList.length > 0) {
       const match = masterList.find(item => item.label.toLowerCase() === label.toLowerCase());
       if (match && match.value !== currentId) {
         setForm(prev => ({ ...prev, [idField]: match.value }));
       }
    }
  };
  useEffect(() => syncIdFromLabel(form.current_country, masterData.country, form.current_countryCode, "current_countryCode"), [form.current_country, masterData.country]);
  useEffect(() => syncIdFromLabel(form.current_state, masterData.state, form.current_stateId, "current_stateId"), [form.current_state, masterData.state]);
  useEffect(() => syncIdFromLabel(form.current_district, masterData.district, form.current_districtId, "current_districtId"), [form.current_district, masterData.district]);
  useEffect(() => syncIdFromLabel(form.current_city, masterData.city, form.current_cityId, "current_cityId"), [form.current_city, masterData.city]);
  useEffect(() => syncIdFromLabel(form.permanent_country, masterData.country, form.permanent_countryCode, "permanent_countryCode"), [form.permanent_country, masterData.country]);
  useEffect(() => syncIdFromLabel(form.permanent_state, isSame ? masterData.state : masterData.permanentState, form.permanent_stateId, "permanent_stateId"), [form.permanent_state, masterData.permanentState, isSame, masterData.state]);
  useEffect(() => syncIdFromLabel(form.permanent_district, isSame ? masterData.district : masterData.permanentDistrict, form.permanent_districtId, "permanent_districtId"), [form.permanent_district, masterData.permanentDistrict, isSame, masterData.district]);
  useEffect(() => syncIdFromLabel(form.permanent_city, isSame ? masterData.city : masterData.permanentCity, form.permanent_cityId, "permanent_cityId"), [form.permanent_city, masterData.permanentCity, isSame, masterData.city]);

  /**
   * PROCESS 3: Handle External Updates (Server-Side Highlights)
   * Merges highlights coming from the parent component (serverModifiedData) 
   * with local highlights.
   */
  const backendHighlights = useMemo(() => {
    const highlights = {};
    if (serverModifiedData && Array.isArray(serverModifiedData)) {
      serverModifiedData.forEach(serverRecord => {
        if (serverRecord.module_name === "CONTACT_DETAILS") {
          const apiKey = serverRecord.modified_field;
          const uiKey = apiFieldToUiField[apiKey] || apiKey;
          highlights[uiKey] = true;
        }
      });
    }
    return highlights;
  }, [serverModifiedData, apiFieldToUiField]);
  const currentFormHighlights = useMemo(() => {
    const merged = { ...savedModifiedFields, ...backendHighlights };
    Object.keys(localModifiedFields).forEach(key => {
      if (localModifiedFields[key]) merged[key] = true;
    });
    return merged;
  }, [savedModifiedFields, backendHighlights, localModifiedFields]);
  useEffect(() => {
    if (!serverModifiedData || serverModifiedData.length === 0) return;
    let updatedForm = { ...form };
    let hasChanges = false;
    
    serverModifiedData.forEach(record => {
      if (record.module_name === "CONTACT_DETAILS") {
        const apiField = record.modified_field;
        const uiKey = apiFieldToUiField[apiField];
        const newValue = record.current_value;
        if (uiKey && updatedForm[uiKey] !== newValue) {
          updatedForm[uiKey] = newValue;
          hasChanges = true;
        }
      }
    });
    
    if (hasChanges) {
      setForm(updatedForm);
      setInitialApiData(updatedForm);
      if (onInitialDataLoad) onInitialDataLoad(updatedForm);
    }
  }, [serverModifiedData, apiFieldToUiField]);
  const RequiredAsterisk = () => (
    <span style={{ color: "red", marginLeft: "2px" }}>*</span>
  );

  /**
   * Maps Backend API response -> Frontend State
   */
  const transformApiToForm = (data) => {
    return {
      current_address1: data.present_address1 || "",
      current_address2: data.present_address2 || "",
      current_country: data.present_country || "", 
      current_countryCode: data.present_countrycode || "",
      current_state: data.present_state || "", 
      current_stateId: "", // Will be filled by syncIdFromLabel
      current_district: data.present_district || "", 
      current_districtId: "", 
      current_city: data.present_city || "", 
      current_cityId: "", 
      current_pinCode: data.present_pincode ? String(data.present_pincode).trim() : "",
      
      permanent_address1: data.permanent_address1 || "",
      permanent_address2: data.permanent_address2 || "",
      permanent_country: data.permanent_country || "", 
      permanent_countryCode: data.permanent_countrycode || "", 
      permanent_state: data.permanent_state || "", 
      permanent_stateId: "",
      permanent_district: data.permanent_district || "", 
      permanent_districtId: "",
      permanent_city: data.permanent_city || "", 
      permanent_cityId: "",
      permanent_pinCode: data.permanent_pincode ? String(data.permanent_pincode).trim() : "",
    };
  };

  /**
   * Maps Frontend State -> Backend API Request
   * Also calculates which specific columns changed.
   */
  const transformFormToApi = (formData, initialData) => {
    const modifiedColumns = [];
    Object.keys(formData).forEach(uiKey => {
      if (String(formData[uiKey]) !== String(initialData[uiKey])) {
        const apiField = uiToApiFieldMap[uiKey];
        if (apiField) modifiedColumns.push(apiField);
      }
    });

    return {
      present_address1: formData.current_address1,
      present_address2: formData.current_address2,
      present_country: formData.current_country,
      present_state: formData.current_state,
      present_district: formData.current_district,
      present_city: formData.current_city,
      present_pincode: formData.current_pinCode,
      
      permanent_address1: formData.permanent_address1,
      permanent_address2: formData.permanent_address2,
      permanent_country: formData.permanent_country,
      permanent_state: formData.permanent_state,
      permanent_district: formData.permanent_district,
      permanent_city: formData.permanent_city,
      permanent_pincode: formData.permanent_pinCode,
      
      modified_columns: modifiedColumns // Critical for Audit Log
    };
  };

  /* -------------------------------------------------------------------------- */
  /* PROCESS 4: LOAD USER ADDRESS DATA */
  /* -------------------------------------------------------------------------- */
  const fetchContactDetails = async (empId) => {
    setIsLoading(true);
    try {
      const jwtToken = Cookies.get("HRToken");
      const session_id = Cookies.get("session_id");
      const pureEmployeeId = empId?.split("-")[0]?.trim(); // Remove any extra text from ID
      
      const payload = { 
        token: "HRFGVJISOVp1fncC", 
        P_id: session_id,
        employeeid: pureEmployeeId 
      };
      const encrypted = await encryptPayloadForGo(payload);
      const res = await fetch(`${HostName}/Employeequartersaddress`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${jwtToken}` },
        body: JSON.stringify({ Data: encrypted }),
      });
      const json = await res.json();
      const decrypted = await decryptData(json.Data);
      const records = decrypted.Data;
      
      const contactData = Array.isArray(records) && records.length > 0 ? records[0] : {};
      let formData = transformApiToForm(contactData);
      let isQuarterMode = false;
      if (contactData.is_quarters === "1" || contactData.is_quarters === 1) {
        isQuarterMode = true;
      }
      setIsQuarterAllocated(isQuarterMode);

      setForm(formData);
      setInitialApiData(formData);
      setIsDataLoaded(true);

      if (onInitialDataLoad) onInitialDataLoad(formData);
    } catch (err) {
      Swal.fire({ icon: 'error', text: "Failed to load address details." });
    } finally {
      setIsLoading(false);
    }
  };
  useEffect(() => {
    if (employeeid) fetchContactDetails(employeeid);
  }, [employeeid]);

  /* -------------------------------------------------------------------------- */
  /* PROCESS 5: FETCH DROPDOWN OPTIONS (Master Data) */
  /* -------------------------------------------------------------------------- */
  
  /**
   * Generic fetcher for Dropdown data (Country, State, City, District)
   */
  const fetchMaster = async (url, payload = {}) => {
    try {
      const jwtToken = Cookies.get("HRToken");
      const session_id = Cookies.get("session_id");
      const fullPayload = { token: "HRFGVJISOVp1fncC", session_id, ...payload };
      const encrypted = await encryptPayloadForGo(fullPayload);
      const res = await fetch(`${HostName}/${url}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${jwtToken}` },
        body: JSON.stringify({ Data: encrypted })
      });
      const data = await res.json();
      const decrypted = await decryptData(data.Data);
      return decrypted.Status === 200 ? decrypted.Data : [];
    } catch (e) { return []; }
  };
  const fetchCountry = async () => {
    const data = await fetchMaster("CountryMaster");
    setMasterData(prev => ({ ...prev, country: (data || []).map(r => ({ label: r.countryname, value: r.countrycode })) }));
  };

  const fetchState = async (cc, type) => {
    if(!cc) return;
    const data = await fetchMaster("StateMaster", { countrycode: cc });
    setMasterData(prev => ({ ...prev, [type === "current" ? "state" : "permanentState"]: (data || []).map(r => ({ label: r.statename, value: r.id })) }));
  };

  const fetchCity = async (cc, sid, type) => {
    if(!cc || !sid) return;
    const data = await fetchMaster("CityMaster", { countrycode: cc, stateid: sid });
    setMasterData(prev => ({ ...prev, [type === "current" ? "city" : "permanentCity"]: (data || []).filter(r => r.isactive === "1").map(r => ({ label: r.cityname, value: r.id })) }));
  };

  const fetchDistrict = async (cc, sid, type) => {
    if(!cc || !sid) return;
    const data = await fetchMaster("DistrictMaster", { countrycode: cc, stateid: sid });
    setMasterData(prev => ({ ...prev, [type === "current" ? "district" : "permanentDistrict"]: (data || []).filter(r => r.isactive === "1").map(r => ({ label: r.districtname, value: r.id })) }));
  };
  useEffect(() => { fetchCountry(); }, []);
  useEffect(() => { if (form.current_countryCode) fetchState(form.current_countryCode, "current"); }, [form.current_countryCode]);
  useEffect(() => {
    if (form.current_countryCode && form.current_stateId) {
      fetchCity(form.current_countryCode, form.current_stateId, "current");
      fetchDistrict(form.current_countryCode, form.current_stateId, "current");
    }
  }, [form.current_countryCode, form.current_stateId]);
  useEffect(() => { if (form.permanent_countryCode && !isSame) fetchState(form.permanent_countryCode, "permanent"); }, [form.permanent_countryCode, isSame]);
  useEffect(() => {
    if (form.permanent_countryCode && form.permanent_stateId && !isSame) {
      fetchCity(form.permanent_countryCode, form.permanent_stateId, "permanent");
      fetchDistrict(form.permanent_countryCode, form.permanent_stateId, "permanent");
    }
  }, [form.permanent_countryCode, form.permanent_stateId, isSame]);

  /**
   * LOGIC: "Same as Current" Checkbox
   * When checked, copies Current -> Permanent and locks Permanent fields.
   */
  useEffect(() => {
    if (isSame) {
      setForm(prev => ({
        ...prev,
        permanent_address1: prev.current_address1,
        permanent_address2: prev.current_address2,
        permanent_country: prev.current_country, permanent_countryCode: prev.current_countryCode,
        permanent_state: prev.current_state, permanent_stateId: prev.current_stateId,
        permanent_district: prev.current_district, permanent_districtId: prev.current_districtId,
        permanent_city: prev.current_city, permanent_cityId: prev.current_cityId,
        permanent_pinCode: prev.current_pinCode
      }));
      setMasterData(prev => ({ ...prev, permanentState: prev.state, permanentCity: prev.city, permanentDistrict: prev.district }));
      setErrors(prev => {
          const newErr = {...prev};
          Object.keys(newErr).forEach(key => {
              if(key.startsWith('permanent_')) delete newErr[key];
          });
          return newErr;
      });
    }
  }, [isSame, form.current_address1, form.current_address2, form.current_stateId, form.current_cityId, form.current_districtId, form.current_pinCode]);

  /* -------------------------------------------------------------------------- */
  /* UI INTERACTION HANDLERS */
  /* -------------------------------------------------------------------------- */
  const handleChange = (e) => {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
    if(errors[e.target.name]) setErrors(prev => ({...prev, [e.target.name]: null}));
  };
  const handleDropdownChange = (name, sel, isPermanent) => {
    const prefix = isPermanent ? "permanent_" : "current_";
    setForm(prev => {
      let updates = {};
      if (name.includes("country")) {
        updates = {
          [`${prefix}country`]: sel?.label, [`${prefix}countryCode`]: sel?.value,
          [`${prefix}state`]: "", [`${prefix}stateId`]: "",
          [`${prefix}city`]: "", [`${prefix}cityId`]: "",
          [`${prefix}district`]: "", [`${prefix}districtId`]: ""
        };
      } else if (name.includes("state")) {
        updates = {
          [`${prefix}state`]: sel?.label, [`${prefix}stateId`]: sel?.value,
          [`${prefix}city`]: "", [`${prefix}cityId`]: "",
          [`${prefix}district`]: "", [`${prefix}districtId`]: ""
        };
      } else if (name.includes("district")) {
        updates = { [`${prefix}district`]: sel?.label, [`${prefix}districtId`]: sel?.value };
      } else if (name.includes("city")) {
        updates = { [`${prefix}city`]: sel?.label, [`${prefix}cityId`]: sel?.value };
      }
      return { ...prev, ...updates };
    });
    if(errors[name]) setErrors(prev => ({...prev, [name]: null}));
  };

  const handleSameChange = (checked) => setIsSame(checked);
  const handleCancel = () => {
    fetchContactDetails(employeeid); 
    setIsSame(false);
    setErrors({});
  };

  /**
   * Validates that all required fields are present.
   * @returns {boolean} True if valid, False if errors exist.
   */
  const validateForm = () => {
    const newErrors = {};
    if (!form.current_address1) newErrors.current_address1 = "Address 1 is required";
    if (!form.current_address2) newErrors.current_address2 = "Address 2 is required";
    if (!form.current_countryCode) newErrors.current_country = "Country is required";
    if (!form.current_stateId) newErrors.current_state = "State is required";
    if (!form.current_districtId) newErrors.current_district = "District is required";
    if (!form.current_cityId) newErrors.current_city = "City is required";
    if (!form.current_pinCode) newErrors.current_pinCode = "Pin Code is required";
    if (!form.permanent_address1) newErrors.permanent_address1 = "Address 1 is required";
    if (!form.permanent_address2) newErrors.permanent_address2 = "Address 2 is required";
    if (!form.permanent_countryCode) newErrors.permanent_country = "Country is required";
    if (!form.permanent_stateId) newErrors.permanent_state = "State is required";
    if (!form.permanent_districtId) newErrors.permanent_district = "District is required";
    if (!form.permanent_cityId) newErrors.permanent_city = "City is required";
    if (!form.permanent_pinCode) newErrors.permanent_pinCode = "Pin Code is required";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  /**
   * Encrypts and Saves the form data to the backend.
   */
  const handleSave = async () => {
    if (!taskId) { Swal.fire({ icon: 'error', text: "Task ID missing" }); return; }
    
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

    setIsLoading(true);
    try {
      const jwtToken = Cookies.get("HRToken");
      const session_id = Cookies.get("session_id");
      const pureId = employeeid?.split("-")[0]?.trim();
      
      const apiData = transformFormToApi(form, initialApiData);
      const contact_data = [apiData];
      const payload = {
        token: "HRFGVJISOVp1fncC", action_type: "saveasdraft", P_id: session_id, task_id: taskId,
        process_id: 2, employee_id: pureId, assign_to: "202", assigned_role: "HR_Manager",
        task_status_id: 6, activity_seq_no: 1, template_id: 5, initiated_by: "Admin", updated_by: "Admin",
        module_name: "ADDRESS_DETAILS",
        contact_data: contact_data,
        modified_fields: [] // Legacy field, we calculate inside Go usually or use the column logic
      };
      
      const encrypted = await encryptPayloadForGo(payload);
      
      const res = await fetch(`${HostName}/SadBasicDetails`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${jwtToken}` },
        body: JSON.stringify({ Data: encrypted })
      });
      
      const data = await res.json();
      const dec = await decryptData(data.Data);
      let finalTaskId = taskId;
      if (dec.Data?.task_id) {
        finalTaskId = dec.Data.task_id;
        if (finalTaskId !== taskId && onTaskIdUpdate) onTaskIdUpdate(finalTaskId);
      }

      if (dec.Status !== 200) throw new Error(dec.message);
      
      Swal.fire({ icon: 'success', title: 'Saved', text: "Address details saved successfully!" });
      
      setInitialApiData(form); // Update "Original" state to match what we just saved
      setErrors({});
      await fetchSavedModifiedFields(finalTaskId); // Refresh the modified highlights
      if (onSectionSaveSuccess) onSectionSaveSuccess(finalTaskId);
      
    } catch (e) {
      Swal.fire({ icon: 'error', text: e.message || "Save failed" });
    } finally {
      setIsLoading(false);
    }
  };

  /* ==============================================================================
   * RENDER UI
   * ============================================================================== */
  return (
    <Box sx={{ minHeight: "100vh", py: 2, px: { xs: 1, md: 3 } }}>
      <Box sx={{ maxWidth: "1600px" }}>
        
        {/* Main Title */}
        <SectionHeader icon={PinDrop} title="Communication Details" color={color} />

        {isLoading && <Typography textAlign="center">Loading...</Typography>}

        <AnimatedSlide direction="up" in={true}>
          <DependentSectionCard color={color}>

            {/* --- SECTION 1: Current Address --- */}
            <Box mb={4}>
              <SectionHeader
                icon={isQuarterAllocated ? HomeWork : PinDrop}
                title="Current Address"
                subtitle={isQuarterAllocated ? "Quarter allocated – fetched from Quarters module (Read Only)" : null}
                color={color}
              />

              <div style={gridRowStyle}>
                {/* Row 1: Address Lines */}
                <Grid item xs={12} sm={6}>
                  <TrackedTextField
                     label={<>Address 1<RequiredAsterisk /></>}
                    name="current_address1"
                    value={form.current_address1}
                    onChange={handleChange}
                    disabled={isQuarterAllocated} // Lock if company housing
                    modifiedFields={currentFormHighlights}
                    error={!!errors.current_address1}
                    helperText={errors.current_address1}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TrackedTextField
                     label={<>Address 2<RequiredAsterisk /></>}
                    name="current_address2"
                    value={form.current_address2}
                    onChange={handleChange}
                    disabled={isQuarterAllocated}
                    modifiedFields={currentFormHighlights}
                    error={!!errors.current_address2}
                    helperText={errors.current_address2}
                  />
                </Grid>

                {/* Row 2: Location Dropdowns */}
                <Grid item xs={12} sm={6} md={3}>
                  <TrackedDropdown
                    Component={Dropdown}
                     label={<>Country<RequiredAsterisk /></>}
                    options={masterData.country}
                    value={masterData.country.find(c => c.value === form.current_countryCode) || null}
                    onChange={(v) => handleDropdownChange("current_country", v, false)}
                    name="current_country"
                    disabled={isQuarterAllocated}
                    modifiedFields={currentFormHighlights}
                    error={!!errors.current_country}
                    helperText={errors.current_country}
                  />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <TrackedDropdown
                    Component={Dropdown}
                    label={<>State<RequiredAsterisk /></>}
                    options={masterData.state}
                    value={masterData.state.find(s => s.value === form.current_stateId) || null}
                    onChange={(v) => handleDropdownChange("current_state", v, false)}
                    disabled={!form.current_countryCode || isQuarterAllocated} // Disabled until Country is picked
                    name="current_state"
                    modifiedFields={currentFormHighlights}
                    error={!!errors.current_state}
                    helperText={errors.current_state}
                  />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <TrackedDropdown
                    Component={Dropdown}
                     label={<>District<RequiredAsterisk /></>}
                    options={masterData.district}
                    value={masterData.district.find(d => d.value === form.current_districtId) || null}
                    onChange={(v) => handleDropdownChange("current_district", v, false)}
                    disabled={!form.current_stateId || isQuarterAllocated} // Disabled until State is picked
                    name="current_district"
                    modifiedFields={currentFormHighlights}
                    error={!!errors.current_district}
                    helperText={errors.current_district}
                  />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <TrackedDropdown
                    Component={Dropdown}
                     label={<>City<RequiredAsterisk /></>}
                    options={masterData.city}
                    value={masterData.city.find(c => c.value === form.current_cityId) || null}
                    onChange={(v) => handleDropdownChange("current_city", v, false)}
                    disabled={!form.current_stateId || isQuarterAllocated}
                    name="current_city"
                    modifiedFields={currentFormHighlights}
                    error={!!errors.current_city}
                    helperText={errors.current_city}
                    />
                </Grid>

                {/* Row 3: Pincode */}
                <Grid item xs={12} sm={6} md={3}>
                  <TrackedTextField
                     label={<>Pin Code<RequiredAsterisk /></>}
                    name="current_pinCode"
                    value={form.current_pinCode}
                    onChange={handleChange}
                    disabled={isQuarterAllocated}
                    modifiedFields={currentFormHighlights}
                    error={!!errors.current_pinCode}
                    helperText={errors.current_pinCode}
                  />
                </Grid>
              </div>
            </Box>

            <Divider sx={{ my: 4 }} />

            {/* --- SECTION 2: Permanent Address --- */}
            <Box mb={4}>
              <SectionHeader
                icon={PinDrop}
                title="Permanent Address"
                color={color}
              />

              {/* The "Same as Current" Checkbox */}
              <Box mb={2}>
                <CommonCheckbox
                  label="Same as Current Address"
                  checked={isSame}
                  onChange={handleSameChange}
                />
              </Box>

              <div style={gridRowStyle}>
                {/* Row 1: Address Lines */}
                <Grid item xs={12} sm={6}>
                  <TrackedTextField
                     label={<>Address 1<RequiredAsterisk /></>}
                    name="permanent_address1"
                    value={form.permanent_address1}
                    onChange={handleChange}
                    disabled={isSame} // Locked if "Same as Current" is checked
                    modifiedFields={currentFormHighlights}
                    error={!!errors.permanent_address1}
                    helperText={errors.permanent_address1}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TrackedTextField
                     label={<>Address 2<RequiredAsterisk /></>}
                    name="permanent_address2"
                    value={form.permanent_address2}
                    onChange={handleChange}
                    disabled={isSame}
                    modifiedFields={currentFormHighlights}
                    error={!!errors.permanent_address2}
                    helperText={errors.permanent_address2}
                  />
                </Grid>

                {/* Row 2: Location Dropdowns */}
                <Grid item xs={12} sm={6} md={3}>
                  <TrackedDropdown
                    Component={Dropdown}
                     label={<>Country<RequiredAsterisk /></>}
                    options={masterData.country}
                    value={masterData.country.find(c => c.value === form.permanent_countryCode) || null}
                    onChange={(v) => handleDropdownChange("permanent_country", v, true)}
                    name="permanent_country"
                    disabled={isSame}
                    modifiedFields={currentFormHighlights}
                    error={!!errors.permanent_country}
                    helperText={errors.permanent_country}
                  />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <TrackedDropdown
                    Component={Dropdown}
                     label={<>State<RequiredAsterisk /></>}
                    options={isSame ? masterData.state : masterData.permanentState}
                    value={(isSame ? masterData.state : masterData.permanentState).find(s => s.value === form.permanent_stateId) || null}
                    onChange={(v) => handleDropdownChange("permanent_state", v, true)}
                    disabled={!form.permanent_countryCode || isSame}
                    name="permanent_state"
                    modifiedFields={currentFormHighlights}
                    error={!!errors.permanent_state}
                    helperText={errors.permanent_state}
                  />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <TrackedDropdown
                    Component={Dropdown}
                     label={<>District<RequiredAsterisk /></>}
                    options={isSame ? masterData.district : masterData.permanentDistrict}
                    value={(isSame ? masterData.district : masterData.permanentDistrict).find(d => d.value === form.permanent_districtId) || null}
                    onChange={(v) => handleDropdownChange("permanent_district", v, true)}
                    disabled={!form.permanent_stateId || isSame}
                    name="permanent_district"
                    modifiedFields={currentFormHighlights}
                    error={!!errors.permanent_district}
                    helperText={errors.permanent_district}
                  />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <TrackedDropdown
                    Component={Dropdown}
                     label={<>City<RequiredAsterisk /></>}
                    options={isSame ? masterData.city : masterData.permanentCity}
                    value={(isSame ? masterData.city : masterData.permanentCity).find(c => c.value === form.permanent_cityId) || null}
                    onChange={(v) => handleDropdownChange("permanent_city", v, true)}
                    disabled={!form.permanent_stateId || isSame}
                    name="permanent_city"
                    modifiedFields={currentFormHighlights}
                    error={!!errors.permanent_city}
                    helperText={errors.permanent_city}
                  />
                </Grid>

                {/* Row 3: Pincode */}
                <Grid item xs={12} sm={6} md={3}>
                  <TrackedTextField
                     label={<>Pin Code<RequiredAsterisk /></>}
                    name="permanent_pinCode"
                    value={form.permanent_pinCode}
                    onChange={handleChange}
                    disabled={isSame}
                    modifiedFields={currentFormHighlights}
                    error={!!errors.permanent_pinCode}
                    helperText={errors.permanent_pinCode}
                  />
                </Grid>
              </div>
            </Box>

            {/* --- ACTION BUTTONS (Save / Cancel) --- */}
            <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 2, mt: 4 }}>
              <CancelButton onClick={handleCancel} disabled={isLoading}>
                Cancel
              </CancelButton>
              <SaveButton onClick={handleSave} disabled={isLoading}>
                {isLoading ? "Saving..." : "Save"}
              </SaveButton>
            </Box>

          </DependentSectionCard>
        </AnimatedSlide>
      </Box>
    </Box>
  );
};

export default AddressDetails;