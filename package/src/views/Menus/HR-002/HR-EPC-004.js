/**
 * @fileoverview AddNonDependentResident Component
 * @module AddNonDependentResident
 * 
 * @description
 * -------------------------------------------------------------------------
 * NON-DEPENDENT RESIDENT REGISTRATION INTERFACE
 * -------------------------------------------------------------------------
 * This component provides a specialized form for employees to register residents 
 * living in their allocated quarters who are not considered financial dependents.
 * 
 * Key Features:
 * 1. Residency Tracking: Includes specific fields for 'Staying From' and 'Staying To' 
 *    dates, which are critical for quarters administration and security.
 * 2. Automated Calculations: Dynamically calculates the resident's age based 
 *    on the Date of Birth input.
 * 3. Media Handling: Supports local photo selection and preview before submission.
 * 4. Secure Submission: Implements payload encryption using the Go-compatible 
 *    encryption utility before hitting the backend.
 * 5. Dynamic Metadata: Fetches relationship, gender, and blood group master lists 
 *    on component mount to ensure data consistency.
 * 
 * @author Rakshana
 * @date 02/01/2025
 * @version 1.1.0
 */

import React, { useState, useEffect } from "react";
import {
  Box,
  Container,
  Typography,
  Avatar,
  TextField,
  Button,
  CircularProgress,
  Alert,
  Paper,
  Grid,
  MenuItem,
  Stack,
  Divider
} from "@mui/material";
import {
  PersonAdd,
  Save,
  PhotoCamera,
  CalendarMonth,
  CleaningServices,
  ArrowBack
} from "@mui/icons-material";
import Cookies from "js-cookie";
import Swal from "sweetalert2";
import {
  decryptData,
  encryptPayloadForGo,
} from "src/components/Encryption/EncryptionKey";
import { HostName } from "src/assets/host/Host";
import { CancelButton, SaveButton } from "src/components/ui/Button";
import DependentSectionCard from "src/components/ui/TopColorCard";

/**
 * Standard grid layout style for form rows.
 * Defines a 5-column grid for desktop views.
 */
const gridRowStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(5, 1fr)",
  gap: "16px",
  marginBottom: "16px",
};

/**
 * Shared styling for MUI TextField components within this module.
 * Ensures consistent height, border-radius, and label behavior.
 */
const customInputStyles = {
  "& .MuiOutlinedInput-root": {
    height: "52px",
    borderRadius: "8px",
    backgroundColor: "#fff",
    "& fieldset": {
      borderColor: "#D1D5DB",
    },
    "&:hover fieldset": {
      borderColor: "#1976d2",
    },
    "&.Mui-focused fieldset": {
      borderColor: "#1976d2",
      borderWidth: "1px",
    },
  },
  "& .MuiInputLabel-root": {
    color: "#6b7280",
    backgroundColor: "#ffffff",
    paddingLeft: "4px",
    paddingRight: "4px",
    fontSize: "0.875rem",
    top: "-8px", 
    "&.MuiInputLabel-shrink": {
      top: "0px",
      transform: "translate(14px, -9px) scale(0.75)",
    },
  },
};

/**
 * Internal Component: CustomTextField
 * A specialized wrapper for the MUI TextField used for standard text and date inputs.
 */
const CustomTextField = ({ label, ...props }) => (
  <TextField
    fullWidth
    size="small"
    label={label}
    InputLabelProps={{ shrink: true }}
    sx={customInputStyles}
    {...props}
  />
);

/**
 * Internal Component: CustomDropdown
 * A specialized wrapper for the MUI TextField used as a Select/Dropdown menu.
 */
const CustomDropdown = ({ label, options = [], ...props }) => (
  <TextField
    select
    fullWidth
    size="small"
    label={label}
    InputLabelProps={{ shrink: true }}
    sx={customInputStyles}
    {...props}
  >
    {options.map((option) => (
      <MenuItem key={option.value} value={option.value}>
        {option.label}
      </MenuItem>
    ))}
  </TextField>
);

/* ==============================================================================
 * MAIN EXPORT: AddNonDependentResident
 * ============================================================================== */

/**
 * @param {string} employeeid - The ID of the primary employee.
 * @param {string} taskId - The current workflow task identifier.
 * @param {string} employeename - The name of the primary employee.
 */
export default function AddNonDependentResident({
  employeeid,
  taskId,
  employeename,
}) {
  const [loading, setLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [masterData, setMasterData] = useState({
    relations: [],
    genders: [],
    maritalStatus: [],
    bloodGroups: [],
    employeeStatus: [
      { label: "Employed", value: "Employed" },
      { label: "Pensioner", value: "Pensioner" },
      { label: "Unemployed", value: "Unemployed" },
      { label: "Student", value: "Student" },
    ],
  });
  const initialFormState = {
    name: "",
    relation: "",
    dob: "",
    age: "",
    gender: "",
    maritalStatus: "",
    bloodGroup: "",
    mobile: "",
    aadhaar: "",
    reasonForStaying: "",
    stayingFrom: "",
    stayingTo: "",
    employeeStatus: "",
    organization: "",
    occupation: "",
    monthlyIncome: "",
    isDependent: false, 
    isActive: true,
    photoFile: null,
    photoUrl: null,
  };

  const [formData, setFormData] = useState(initialFormState);

  /**
   * Data Fetcher: Generic Master Data
   * Retrieves dropdown options from the ComboValueMaster table.
   */
  const fetchComboData = async (comboName) => {
    try {
      const jwtToken = Cookies.get("HRToken");
      const session_id = Cookies.get("session_id");
      const payload = {
        token: "HRFGVJISOVp1fncC",
        session_id,
        comboname: comboName,
      };
      const encrypted = await encryptPayloadForGo(payload);
      const response = await fetch(`${HostName}/ComboValueMaster`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ Data: encrypted }),
      });
      const decrypted = await decryptData((await response.json()).Data);
      if (decrypted.Status === 200 && Array.isArray(decrypted.Data)) {
        return decrypted.Data.map((d) => ({
          label: d.combovalue,
          value: d.combovalue,
        }));
      }
      return [];
    } catch (e) {
      return [];
    }
  };

  /**
   * Data Fetcher: Blood Group List
   * Specialized fetcher for the blood group master table.
   */
  const fetchBloodGroups = async () => {
    try {
      const jwtToken = Cookies.get("HRToken");
      const session_id = Cookies.get("session_id");
      const payload = { token: "HRFGVJISOVp1fncC", session_id };
      const encrypted = await encryptPayloadForGo(payload);
      const response = await fetch(`${HostName}/BloodGroupMaster`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ Data: encrypted }),
      });
      const decrypted = await decryptData((await response.json()).Data);
      if (decrypted.Status === 200 && Array.isArray(decrypted.Data)) {
        return decrypted.Data.filter((d) => d.isactive === "1").map((d) => ({
          label: d.bloodgroupname,
          value: d.bloodgroupname,
        }));
      }
      return [];
    } catch (e) {
      return [];
    }
  };
  useEffect(() => {
    const loadMasters = async () => {
      setLoading(true);
      const [rel, gen, mar, bld] = await Promise.all([
        fetchComboData("RelationShip"),
        fetchComboData("Gender"),
        fetchComboData("MaritalStatus"),
        fetchBloodGroups(),
      ]);
      setMasterData((prev) => ({
        ...prev,
        relations: rel,
        genders: gen,
        maritalStatus: mar,
        bloodGroups: bld,
      }));
      setLoading(false);
    };
    loadMasters();
  }, []);

  /**
   * Business Logic: Age Calculation
   * Calculates the difference in years between today and the birth date.
   * Accounts for day and month precision to ensure the age is accurate.
   */
  const calculateAge = (dob) => {
    if (!dob) return "";
    const birthDate = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (
      monthDiff < 0 ||
      (monthDiff === 0 && today.getDate() < birthDate.getDate())
    ) {
      age--;
    }
    return age < 0 ? 0 : age.toString();
  };

  /**
   * Form Handler: Input Change
   * Updates state based on user input. Triggers age calculation if DOB is changed.
   */
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => {
      const updated = { ...prev, [name]: value };
      if (name === "dob") {
        updated.age = calculateAge(value);
      }
      return updated;
    });
  };

  /**
   * Media Handler: Photo Upload
   * Validates file type and converts the image to a DataURL for local preview.
   */
  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    if (file && file.type.startsWith("image/")) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData((prev) => ({
          ...prev,
          photoFile: file,
          photoUrl: reader.result,
        }));
      };
      reader.readAsDataURL(file);
    } else {
      Swal.fire("Error", "Please upload a valid image file.", "error");
    }
  };

  /**
   * Form Handler: Reset
   * Restores the form state to the default initial values.
   */
  const handleReset = () => {
    setFormData(initialFormState);
  };

  /**
   * Submit Handler: PERSISTENCE LOGIC
   * 1. Validates mandatory residency fields.
   * 2. Formats a payload compatible with the Dependent Details backend.
   * 3. Sets is_currently_dependent to '0' to distinguish this as a resident.
   * 4. Encrypts and transmits the data via SadBasicDetails endpoint.
   */
  const handleSubmit = async () => {
    if (
      !formData.name ||
      !formData.relation ||
      !formData.stayingFrom ||
      !formData.stayingTo ||
      !formData.reasonForStaying
    ) {
      Swal.fire("Missing Fields", "Please fill in all required fields (marked *).", "warning");
      return;
    }

    if (!taskId) {
      Swal.fire("Error", "Task ID is missing.", "error");
      return;
    }

    setIsSubmitting(true);
    try {
      const jwtToken = Cookies.get("HRToken");
      const session_id = Cookies.get("session_id");
      const pureId = employeeid ? employeeid.split("-")[0].trim() : "";
      
      let photoData = { path: null, name: null };
      const dependentPayload = {
        sad_id: 0, // 0 indicates a new record addition
        name: formData.name,
        relation: formData.relation,
        dob: formData.dob,
        age: parseInt(formData.age || 0, 10),
        gender: formData.gender,
        marital_status: formData.maritalStatus,
        blood_group: formData.bloodGroup,
        mobile_no: formData.mobile,
        aadhaar_no: formData.aadhaar,
        is_currently_dendent: "0", // Critical: Non-Dependent marker
        staying_reason: formData.reasonForStaying,
        staying_from: formData.stayingFrom,
        staying_to: formData.stayingTo,
        employment_status: formData.employeeStatus,
        organization: formData.organization,
        occupation: formData.occupation,
        monthly_income: formData.monthlyIncome,

        is_active: "1",
        declaration: "1",
        modified_columns: [], 
        photo_path: photoData.path,
        photo_name: photoData.name,
      };

      const payload = {
        token: "HRFGVJISOVp1fncC",
        action_type: "saveasdraft",
        P_id: session_id,
        task_id: taskId,
        process_id: 2,
        employee_id: pureId,
        assign_to: "202",
        assigned_role: "HR_Manager",
        task_status_id: 6,
        activity_seq_no: 1,
        template_id: 5,
        initiated_by: "Admin",
        updated_by: "Admin",
        comments: "Added Non-Dependent Resident",
        user_role: "Admin",
        module_name: "DEPENDENTS_DETAILS",
        dependents_data: [dependentPayload], 
      };

      const encrypted = await encryptPayloadForGo(payload);
      const response = await fetch(`${HostName}/SadBasicDetails`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ Data: encrypted }),
      });

      const decrypted = await decryptData((await response.json()).Data);
      
      if (decrypted.Status === 200) {
        Swal.fire("Success", "Non-Dependent details saved successfully!", "success");
        handleReset();
      } else {
        throw new Error(decrypted.message || "Save failed");
      }
    } catch (error) {
      Swal.fire("Error", `Failed to save: ${error.message}`, "error");
    } finally {
      setIsSubmitting(false);
    }
  };
  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="300px">
        <CircularProgress />
      </Box>
    );
  }

  /* ==============================================================================
   * COMPONENT UI STRUCTURE
   * ============================================================================== */
  return (
  <DependentSectionCard>
        
        {/* Module Header */}
        <Box display="flex" alignItems="center" gap={2} mb={4}>
            <Avatar sx={{ bgcolor: "#eef2ff", color: "#1976d2", width: 50, height: 50 }}>
                <PersonAdd />
            </Avatar>
            <Box>
                <Typography variant="h5" fontWeight={700} color="#1f2937">
                Add Non-Dependent Resident
                </Typography>
                <Typography variant="body2" color="text.secondary">
                For {employeename} ({employeeid})
                </Typography>
            </Box>
        </Box>

        <Grid container spacing={4}>
          
          {/* Section: Profile Image Upload */}
          <Grid item xs={12} md={2} display="flex" flexDirection="column" alignItems="center">
            <Box display="flex" flexDirection="column" alignItems="center" gap={1}>
              <Avatar
                src={formData.photoUrl}
                sx={{
                  width: 140,
                  height: 140,
                  bgcolor: "#f3f4f6",
                  border: "1px dashed #9ca3af",
                }}
              >
                {!formData.photoUrl && <PersonAdd sx={{ fontSize: 50, color: "#9ca3af" }} />}
              </Avatar>
              <input
                accept="image/*"
                style={{ display: "none" }}
                id="photo-upload-input"
                type="file"
                onChange={handlePhotoChange}
              />
              <label htmlFor="photo-upload-input">
                <Button
                  component="span"
                  variant="outlined"
                  startIcon={<PhotoCamera />}
                  size="small"
                  sx={{ mt: 1, textTransform: 'none' }}
                >
                  Upload Photo
                </Button>
              </label>
              <Typography variant="caption" color="text.secondary">
                 Accepted: JPG, PNG (Max 5MB)
              </Typography>
            </Box>
          </Grid>

          {/* Section: Main Form Container */}
          <Grid item xs={12} md={10}>
            
            {/* Subsection: Personal Details */}
            <Typography variant="h6" gutterBottom sx={{ fontSize:'1rem', color: "#374151", mb: 2 }}>
               Personal Details
            </Typography>
            
           <div style={gridRowStyle}>
                <Grid item xs={12}>
                    <CustomTextField
                        label="Full Name *"
                        name="name"
                        value={formData.name}
                        onChange={handleChange}
                    />
                </Grid>

                <Grid item xs={12} md={3}>
                    <CustomDropdown
                        label="Relationship *"
                        name="relation"
                        value={formData.relation}
                        onChange={handleChange}
                        options={masterData.relations}
                    />
                </Grid>
                <Grid item xs={12} md={3}>
                    <CustomDropdown
                        label="Gender *"
                        name="gender"
                        value={formData.gender}
                        onChange={handleChange}
                        options={masterData.genders}
                    />
                </Grid>
                <Grid item xs={12} md={3}>
                    <CustomTextField
                        type="date"
                        label="Date of Birth *"
                        name="dob"
                        value={formData.dob}
                        onChange={handleChange}
                    />
                </Grid>
                <Grid item xs={12} md={3}>
                    <CustomTextField
                        label="Age"
                        value={formData.age}
                        disabled
                        sx={{
                            ...customInputStyles,
                            "& .MuiOutlinedInput-root": {
                                ...customInputStyles["& .MuiOutlinedInput-root"],
                                backgroundColor: "#f9fafb" 
                            }
                        }}
                    />
                </Grid>

                <Grid item xs={12} md={3}>
                    <CustomDropdown
                        label="Marital Status"
                        name="maritalStatus"
                        value={formData.maritalStatus}
                        onChange={handleChange}
                        options={masterData.maritalStatus}
                    />
                </Grid>
                <Grid item xs={12} md={3}>
                    <CustomDropdown
                        label="Blood Group"
                        name="bloodGroup"
                        value={formData.bloodGroup}
                        onChange={handleChange}
                        options={masterData.bloodGroups}
                    />
                </Grid>
                <Grid item xs={12} md={3}>
                    <CustomTextField
                        label="Mobile Number"
                        name="mobile"
                        value={formData.mobile}
                        onChange={handleChange}
                    />
                </Grid>
                <Grid item xs={12} md={3}>
                    <CustomTextField
                        label="Aadhaar Number"
                        name="aadhaar"
                        value={formData.aadhaar}
                        onChange={handleChange}
                    />
                </Grid>
            </div>

            {/* Subsection: Residency Logistics */}
            <Typography variant="h6" gutterBottom sx={{ fontSize:'1rem', color: "#374151", mt: 2, display:'flex', alignItems:'center', gap:1 }}>
               <CalendarMonth fontSize="small" /> Residency Details
            </Typography>
            
            <Paper variant="outlined" sx={{ p: 3, mb: 4, bgcolor: "#fffbeb", borderColor: "#fde68a", borderRadius: 2 }}>
             <div style={gridRowStyle}>
                <Grid item xs={12} md={6}>
                  <CustomTextField
                    multiline
                    rows={1}
                    label="Reason for Staying *"
                    name="reasonForStaying"
                    value={formData.reasonForStaying}
                    onChange={handleChange}
                    sx={{
                        ...customInputStyles,
                        "& .MuiOutlinedInput-root": {
                            height: "auto", 
                            minHeight: "52px",
                            borderRadius: "8px",
                            backgroundColor: "#fff"
                        }
                    }}
                  />
                </Grid>
                <Grid item xs={12} md={3}>
                  <CustomTextField
                    type="date"
                    label="Staying From *"
                    name="stayingFrom"
                    value={formData.stayingFrom}
                    onChange={handleChange}
                  />
                </Grid>
                <Grid item xs={12} md={3}>
                  <CustomTextField
                    type="date"
                    label="Staying To *"
                    name="stayingTo"
                    value={formData.stayingTo}
                    onChange={handleChange}
                  />
                </Grid>
              </div>
            </Paper>

            {/* Footer Action Buttons */}
            <Box display="flex" justifyContent="flex-end" gap={2} mt={6}>
              <CancelButton     
                startIcon={<CleaningServices />} 
                onClick={handleReset}
              >
                Clear Form
              </CancelButton>
              <SaveButton
                onClick={handleSubmit}
                disabled={isSubmitting}
              >
                {isSubmitting ? "Saving..." : "Save"}
              </SaveButton>
            </Box>

          </Grid>
        </Grid>
     
     </DependentSectionCard>
  );
}