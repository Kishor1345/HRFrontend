/**
 * @fileoverview DependentDetails Component
 * @module DependentDetails
 * 
 * @description
 * Key Features:
 * 1. **Dynamic Age Calculation**: Automatically calculates "Years, Months, Days" from Date of Birth.
 *    (Crucial for insurance eligibility which often depends on exact age).
 * 2. **Active vs. Inactive Lists**: Separates current dependents from historical records (e.g., deceased or married children) using Accordions.
 * 3. **Change Detection**: Compares current input against original database values to highlight changes in Red.
 * 4. **Manager Rejection Handling**: Highlights fields rejected by HR/Approvers in Orange.
 * 5. **Photo Management**: Supports drag-and-drop uploads and previews for family member photos.
 *   - Photos are handled via secure drag-and-drop and preview mechanisms.
 * 
 * @author Rakshana
 * @date 02/01/2025
 * @version 1.2.0
 */

import React, { useState, useEffect, useMemo } from "react";
import {
  Box,
  Container,
  Typography,
  Card,
  CardContent,
  Avatar,
  Chip,
  IconButton,
  Collapse,
  TextField,
  FormControlLabel,
  Checkbox,
  Button,
  Divider,
  CircularProgress,
  Tooltip,
  Alert,
  Stack,
  Paper,
  Dialog,
  DialogContent,
  DialogTitle,
  Accordion,
  AccordionSummary,
  AccordionDetails,
} from "@mui/material";
import {
  FamilyRestroom,
  AddCircleOutline,
  ExpandMore,
  Edit,
  CheckCircle,
  WarningAmber,
  SaveAs,
  PhotoCamera,
  Close,
  Cake,
} from "@mui/icons-material";
import Dropdown from "src/components/ui/Dropdown";
import { CancelButton, SaveButton } from "src/components/ui/Button";
import Cookies from "js-cookie";
import Swal from "sweetalert2";
import {
  decryptData,
  encryptPayloadForGo,
} from "src/components/Encryption/EncryptionKey";
import { HostName, HostName2 } from "src/assets/host/Host";

/* ---  API CONFIGURATION --- */
const FILE_DOWNLOAD_API = `${HostName2}/FileDownload`;
const SAD_MODIFIED_API = `${HostName}/sad_modifiedfields`; // Where we fetch manager rejection notes
const DECLARATION_API = `${HostName2}/DeclarationMaster`;   // Legal disclaimer text

/* ---  VISUAL STATUS INDICATORS --- */
const MODIFIED_COLOR = "#f50b0b";        //  Red: The user has edited this field locally
const SAVED_MODIFIED_COLOR = "#f59e0b";  // Orange: The manager/backend marked this as 'needs correction'
const DEFAULT_BORDER = "#D1D5DB";
const DEFAULT_HOVER = "#1976d2";
const mainGridStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
  gap: "16px",
  marginBottom: "16px",
  alignItems: "start",
};
const checkboxGroupStyle = {
  display: "flex",
  flexDirection: "row",
  alignItems: "center",
  gap: "16px",
  flexWrap: "nowrap",
  marginTop: "16px",
  padding: "16px",
  backgroundColor: "#ffffff",
  borderRadius: "8px",
  border: "1px dashed #cbd5e1",
  overflowX: "auto", 
};

/**
 *  HELPER: Value Normalizer
 * Why? In JavaScript, null, undefined, and "" are different.
 * In a form, they all usually mean "empty". This prevents false flags
 * when comparing initial data vs current data.
 */
const normalizeValue = (val) => {
  if (val === null || val === undefined || val === "") return "";
  if (typeof val === "string") return val.trim();
  if (typeof val === "number") return val.toString();
  return String(val);
};

/**
 *  HELPER: Precise Age Calculator
 * Why? "25 Years" isn't accurate enough for HR rules.
 * Use case: A child might lose insurance coverage exactly on their 25th birthday.
 * 
 * @param {string} dob - Date string (YYYY-MM-DD)
 * @returns {string} - "24 Years, 11 Months, 30 Days"
 */
const calculateDetailedAge = (dob) => {
  if (!dob) return "";
  const birthDate = new Date(dob);
  const today = new Date();

  let years = today.getFullYear() - birthDate.getFullYear();
  let months = today.getMonth() - birthDate.getMonth();
  let days = today.getDate() - birthDate.getDate();
  if (days < 0) {
    months--;
    const prevMonth = new Date(
      today.getFullYear(),
      today.getMonth(),
      0
    ).getDate();
    days += prevMonth;
  }
  if (months < 0) {
    years--;
    months += 12;
  }

  if (isNaN(years) || isNaN(months) || isNaN(days)) return "";

  const parts = [];
  if (years > 0) parts.push(`${years} Years`);
  if (months > 0) parts.push(`${months} Months`);
  if (days > 0) parts.push(`${days} Days`);

  return parts.length > 0 ? parts.join(", ") : "0 Days";
};

/**
 *  HELPER: Detect Changes
 * Compares the 'Original' data loaded from DB vs 'Current' form data.
 * Used to paint borders RED so users know what they changed.
 * 
 * @returns {Object} - { name: true, dob: true } if those fields changed.
 */
export const calculateModifiedFields = (initialData, currentData) => {
  if (!initialData || Object.keys(initialData).length === 0) return {};
  if (!currentData) return {};
  const changes = {};
  
  Object.keys(currentData).forEach((key) => {
    if (
      key === "photo" ||
      key === "id" ||
      key === "photoFile" ||
      key === "photoUrl"
    )
      return;
      
    let initialVal = initialData[key];
    let currentVal = currentData[key];
    if (typeof currentVal === "boolean" && typeof initialVal === "boolean") {
      if (currentVal !== initialVal) changes[key] = true;
      return;
    }
    initialVal = normalizeValue(initialVal);
    currentVal = normalizeValue(currentVal);
    if (initialVal !== currentVal) {
      changes[key] = true;
    }
  });
  return changes;
};

/* ==============================================================================
 *  REUSABLE UI COMPONENTS
 * These wrapper components add the "Color Highlight" logic to standard MUI inputs.
 * ============================================================================== */

/**
 * A Text Field that knows if it has been modified.
 * Colors: Red (User Changed), Orange (Manager Rejected), Blue (Normal).
 */
const EnhancedTrackedTextField = ({
  name,
  modifiedFields = {},
  savedModifiedFields = {},
  sx,
  disabled,
  ...props
}) => {
  const isModified = modifiedFields[name];
  const isSavedModified = savedModifiedFields[name];
  const activeColor = isSavedModified
    ? SAVED_MODIFIED_COLOR
    : isModified
    ? MODIFIED_COLOR
    : null;

  return (
    <TextField
      name={name}
      disabled={disabled}
      fullWidth
      size="small"
      InputLabelProps={{ shrink: true }}
      {...props}
      sx={{
        width: "100%",
        marginTop: "8px",
        "& .MuiOutlinedInput-root": {
          height: "52px",
          borderRadius: "8px",
          backgroundColor: "#fff",
          "& .MuiOutlinedInput-notchedOutline": {
            borderColor: activeColor
              ? `${activeColor} !important`
              : DEFAULT_BORDER,
            borderWidth: activeColor ? "2px !important" : "1px",
          },
          "&:hover .MuiOutlinedInput-notchedOutline": {
            borderColor: activeColor
              ? `${activeColor} !important`
              : DEFAULT_HOVER,
            borderWidth: activeColor ? "2px !important" : "1px",
          },
          "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
            borderColor: activeColor
              ? `${activeColor} !important`
              : DEFAULT_HOVER,
            borderWidth: activeColor ? "2px !important" : "1px",
          },
          "&.Mui-disabled .MuiOutlinedInput-notchedOutline": {
            borderColor: "#E5E7EB",
          },
        },
        "& .MuiInputLabel-root": {
          color: activeColor ? `${activeColor} !important` : "#6b7280",
          fontWeight: activeColor ? "600" : "400",
          backgroundColor: "#ffffff",
          paddingLeft: "4px",
          paddingRight: "4px",
          fontSize: "0.875rem",
          top: "-8px",
          "&.MuiInputLabel-shrink": {
            top: "0px",
            transform: "translate(14px, -9px) scale(0.75)",
            backgroundColor: "#ffffff",
          },
        },
        "& .MuiInputLabel-root.Mui-focused": {
          color: activeColor ? `${activeColor} !important` : DEFAULT_HOVER,
        },
        ...sx,
      }}
    />
  );
};

/**
 * A Dropdown that highlights changes.
 * Wraps the custom `Dropdown` component.
 */
const TrackedDropdown = ({
  name,
  label,
  value,
  onChange,
  options = [],
  modifiedFields = {},
  savedModifiedFields = {},
  sx,
  disabled,
  ...props
}) => {
  const isModified = modifiedFields[name];
  const isSavedModified = savedModifiedFields[name];
  const activeColor = isSavedModified
    ? SAVED_MODIFIED_COLOR
    : isModified
    ? MODIFIED_COLOR
    : null;

  const handleChange = (selectedOption) => {
    if (selectedOption) {
      onChange(selectedOption.value || "");
    } else {
      onChange("");
    }
  };

  return (
    <Dropdown
      label={label}
      value={value}
      onChange={handleChange}
      options={options}
      fullWidth
      size="small"
      disabled={disabled}
      InputLabelProps={{ shrink: true }}
      sx={{
        width: "100%",
        marginTop: "8px",
        "& .MuiOutlinedInput-root": {
          height: "52px",
          borderRadius: "8px",
          backgroundColor: "#fff",
          "& .MuiOutlinedInput-notchedOutline": {
            borderColor: activeColor
              ? `${activeColor} !important`
              : DEFAULT_BORDER,
            borderWidth: activeColor ? "2px !important" : "1px",
          },
          "&:hover .MuiOutlinedInput-notchedOutline": {
            borderColor: activeColor
              ? `${activeColor} !important`
              : DEFAULT_HOVER,
            borderWidth: activeColor ? "2px !important" : "1px",
          },
          "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
            borderColor: activeColor
              ? `${activeColor} !important`
              : DEFAULT_HOVER,
            borderWidth: activeColor ? "2px !important" : "1px",
          },
          "&.Mui-disabled .MuiOutlinedInput-notchedOutline": {
            borderColor: "#E5E7EB",
          },
        },
        "& .MuiInputLabel-root": {
          color: activeColor ? `${activeColor} !important` : "#6b7280",
          fontWeight: activeColor ? "600" : "400",
          backgroundColor: "#ffffff",
          paddingLeft: "4px",
          paddingRight: "4px",
          fontSize: "0.875rem",
          top: "-8px",
          "&.MuiInputLabel-shrink": {
            top: "0px",
            transform: "translate(14px, -9px) scale(0.75)",
            backgroundColor: "#ffffff",
          },
        },
        "& .MuiInputLabel-root.Mui-focused": {
          color: activeColor ? `${activeColor} !important` : DEFAULT_HOVER,
        },
        ...sx,
      }}
      {...props}
    />
  );
};

/**
 * A Checkbox that gets a dashed colored border if its value changed.
 */
const TrackedCheckbox = ({
  name,
  label,
  checked,
  onChange,
  modifiedFields = {},
  savedModifiedFields = {},
  disabled,
  sx,
  ...props
}) => {
  const isModified = modifiedFields[name];
  const isSavedModified = savedModifiedFields[name];
  const activeColor = isSavedModified
    ? SAVED_MODIFIED_COLOR
    : isModified
    ? MODIFIED_COLOR
    : null;

  return (
    <Box
      sx={{
        height: "52px",
        display: "flex",
        alignItems: "center",
        width: "100%",
        marginTop: "8px",
        border: activeColor
          ? `1px dashed ${activeColor}`
          : "1px solid transparent",
        borderRadius: 1,
        px: 1.5,
        backgroundColor: activeColor
          ? isSavedModified
            ? "rgba(245, 158, 11, 0.04)"
            : "rgba(245, 11, 11, 0.04)"
          : "transparent",
        ...sx, 
      }}
    >
      <FormControlLabel
        control={
          <Checkbox
            checked={!!checked}
            onChange={(e) => onChange(e.target.checked)}
            disabled={disabled}
            size="small"
            sx={{
              color: activeColor || undefined,
              "&.Mui-checked": { color: activeColor || undefined },
            }}
            {...props}
          />
        }
        label={
          <Typography
            sx={{
              color: activeColor || "inherit",
              fontWeight: activeColor ? 700 : 400,
              fontSize: "0.8rem",
              whiteSpace: "nowrap",
            }}
          >
            {label}
          </Typography>
        }
      />
    </Box>
  );
};

/* ==============================================================================
 * FORM LAYOUT COMPONENT
 * 
 * This is the actual form structure (Name, Relation, DOB, Photo).
 * It is "dumb" - it just receives props and renders inputs.
 * It is used in two places:
 * 1. Inside the "Add New Dependent" Dialog.
 * 2. Inside the "Edit" Accordion for existing dependents.
 * ============================================================================== */
const FormFields = ({
  data,
  onChange,
  originalData = null,
  sadId = null,
  isEdit = false,
  readOnly = false,
  masterData,
  employeename,
  declarationContent,
  serverHighlights = {},
  savedServerHighlights = {},
  handlePhotoChange,
  viewPhoto,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const serverMods =
    sadId && serverHighlights[sadId] ? serverHighlights[sadId] : {};
  const savedMods =
    sadId && savedServerHighlights[sadId] ? savedServerHighlights[sadId] : {};

  const combinedModifiedFields = { ...serverMods };
  const combinedSavedFields = { ...savedMods };
  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!readOnly) setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!readOnly) setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (readOnly) return;
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      handlePhotoChange(files[0], isEdit);
    }
  };

  return (
    <Box sx={{ p: 1 }}>
      {/* Important Policy Reminder */}
      <Alert
        severity="warning"
        icon={<WarningAmber fontSize="inherit" />}
        sx={{ mb: 2, backgroundColor: "#fff3e0", color: "#e65100" }}
      >
        In case the spouse is employed, a certificate from the employer to be
        produced stating that: (a) the person concerned is not availing the
        medical facilities of the employer, or (b) the employer does not provide
        any medical facilities, or (c) the salary package of the person
        concerned does not include any medical allowances.
      </Alert>

      <Box
        sx={{
          display: "flex",
          gap: 3,
          alignItems: "flex-start",
          flexDirection: { xs: "column", md: "row" },
        }}
      >
        {/* LEFT COLUMN: Photo Area (Click or Drag-n-Drop) */}
        <Box
          sx={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 1,
            minWidth: 160,
            pt: 1,
            p: 2,
            borderRadius: 2,
            border: isDragging ? "2px dashed #1976d2" : "1px dashed #e5e7eb",
            bgcolor: isDragging ? "rgba(25, 118, 210, 0.08)" : "#fff",
            transition: "all 0.2s",
          }}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          <Avatar
            src={data.photoUrl || ""}
            sx={{
              width: 130,
              height: 130,
              cursor: data.photoUrl ? "pointer" : "default",
              border: "4px solid #fff",
              boxShadow: 2,
              "&:hover": data.photoUrl ? { opacity: 0.8 } : {},
            }}
            onClick={() => data.photoUrl && viewPhoto(data.photoUrl, data.name)}
          >
            {!data.photoUrl && (data.name?.[0]?.toUpperCase() || "?")}
          </Avatar>

          {!readOnly && (
            <>
              <input
                accept="image/*"
                style={{ display: "none" }}
                id={`photo-upload-${data.id || "new"}`}
                type="file"
                onChange={(e) => handlePhotoChange(e.target.files[0], isEdit)}
              />
              <label htmlFor={`photo-upload-${data.id || "new"}`}>
                <Button
                  variant="outlined"
                  component="span"
                  startIcon={<PhotoCamera />}
                  size="small"
                  sx={{ textTransform: "none", mt: 1 }}
                >
                  {data.photoUrl ? "Change" : "Upload Photo"}
                </Button>
              </label>
              <Typography
                variant="caption"
                color="text.secondary"
                align="center"
              >
                Drag & Drop or Click <br /> Max size: 5MB
              </Typography>
            </>
          )}
        </Box>

        {/* RIGHT COLUMN: The Data Entry Grid */}
        <Box sx={{ flex: 1, width: "100%" }}>
          <div style={mainGridStyle}>
            {/* 1. Basic Info */}
            <EnhancedTrackedTextField
              label="Full Name *"
              name="name"
              value={data.name || ""}
              onChange={(e) => onChange("name", e.target.value)}
              modifiedFields={combinedModifiedFields}
              savedModifiedFields={combinedSavedFields}
              disabled={readOnly}
            />

            <TrackedDropdown
              name="relation"
              label="Relationship *"
              value={data.relation || ""}
              onChange={(val) => onChange("relation", val)}
              options={masterData.relations}
              modifiedFields={combinedModifiedFields}
              savedModifiedFields={combinedSavedFields}
              disabled={readOnly}
            />

            <TrackedDropdown
              name="gender"
              label="Gender *"
              value={data.gender || ""}
              onChange={(val) => onChange("gender", val)}
              options={masterData.genders}
              modifiedFields={combinedModifiedFields}
              savedModifiedFields={combinedSavedFields}
              disabled={readOnly}
            />

            {/* 2. Date of Birth (Triggers Auto-Age Calculation) */}
            <EnhancedTrackedTextField
              label="Date of Birth (DD-MM-YYYY) *"
              type="date"
              name="dob"
              value={data.dob || ""}
              onChange={(e) => onChange("dob", e.target.value)}
              InputLabelProps={{ shrink: true }}
              modifiedFields={combinedModifiedFields}
              savedModifiedFields={combinedSavedFields}
              disabled={readOnly}
            />

            {/* 3. Read-Only Age Field */}
            <TextField
              label="Age (Years, Months, Days)"
              value={data.age || ""}
              disabled
              size="small"
              fullWidth
              InputLabelProps={{ shrink: true }}
              InputProps={{ readOnly: true }}
              sx={{
                width: "100%",
                marginTop: "8px",
                "& .MuiOutlinedInput-root": {
                  height: "52px",
                  borderRadius: "8px",
                  backgroundColor: "#f3f4f6", // Grey background to imply read-only
                },
              }}
            />

            <TrackedDropdown
              name="maritalStatus"
              label="Marital Status *"
              value={data.maritalStatus || ""}
              onChange={(val) => onChange("maritalStatus", val)}
              options={masterData.maritalStatus}
              modifiedFields={combinedModifiedFields}
              savedModifiedFields={combinedSavedFields}
              disabled={readOnly}
            />

            <TrackedDropdown
              name="bloodGroup"
              label="Blood Group *"
              value={data.bloodGroup || ""}
              onChange={(val) => onChange("bloodGroup", val)}
              options={masterData.bloodGroups}
              modifiedFields={combinedModifiedFields}
              savedModifiedFields={combinedSavedFields}
              disabled={readOnly}
            />

            <TrackedDropdown
              name="isTwin"
              label="Is Twins"
              value={data.isTwin ? "Yes" : "No"}
              onChange={(val) => onChange("isTwin", val === "Yes")}
              options={[
                { label: "Yes", value: "Yes" },
                { label: "No", value: "No" },
              ]}
              modifiedFields={combinedModifiedFields}
              savedModifiedFields={combinedSavedFields}
              disabled={readOnly}
            />

            {/* 4. Employment Logic */}
            <TrackedDropdown
              name="employeeStatus"
              label="Employment Status *"
              value={data.employeeStatus || ""}
              onChange={(val) => onChange("employeeStatus", val)}
              options={masterData.employeeStatus}
              modifiedFields={combinedModifiedFields}
              savedModifiedFields={combinedSavedFields}
              disabled={readOnly}
            />

            <EnhancedTrackedTextField
              label="Dependent Email ID (Optional)"
              name="email"
              type="email"
              value={data.email || ""}
              onChange={(e) => onChange("email", e.target.value)}
              modifiedFields={combinedModifiedFields}
              savedModifiedFields={combinedSavedFields}
              disabled={readOnly}
            />

            {/* --- Conditional Fields: Only show these if Dependent is Employed --- */}
            {data.employeeStatus === "Employed" && (
              <TrackedDropdown
                name="isGovtEmployee"
                label="Govt. Employee *"
                value={data.isGovtEmployee || ""}
                onChange={(val) => onChange("isGovtEmployee", val)}
                options={masterData.isGovtEmployee}
                modifiedFields={combinedModifiedFields}
                savedModifiedFields={combinedSavedFields}
                disabled={readOnly}
              />
            )}

            {data.employeeStatus === "Employed" && (
              <EnhancedTrackedTextField
                label="Organization"
                name="organization"
                value={data.organization || ""}
                onChange={(e) => onChange("organization", e.target.value)}
                modifiedFields={combinedModifiedFields}
                savedModifiedFields={combinedSavedFields}
                disabled={readOnly}
              />
            )}

            {data.employeeStatus === "Employed" && (
              <EnhancedTrackedTextField
                label="Occupation"
                name="occupation"
                value={data.occupation || ""}
                onChange={(e) => onChange("occupation", e.target.value)}
                modifiedFields={combinedModifiedFields}
                savedModifiedFields={combinedSavedFields}
                disabled={readOnly}
              />
            )}

            {(data.employeeStatus === "Employed" ||
              data.employeeStatus === "Pensioner") && (
              <EnhancedTrackedTextField
                label={
                  data.employeeStatus === "Pensioner"
                    ? "Monthly Pension (INR)"
                    : "Monthly Income (INR)"
                }
                name="monthlyIncome"
                value={data.monthlyIncome || ""}
                onChange={(e) => onChange("monthlyIncome", e.target.value)}
                modifiedFields={combinedModifiedFields}
                savedModifiedFields={combinedSavedFields}
                disabled={readOnly}
              />
            )}

            {/* 5. Documents */}
            <EnhancedTrackedTextField
              label="PAN No"
              name="pan"
              value={data.pan || ""}
              onChange={(e) => onChange("pan", e.target.value)}
              modifiedFields={combinedModifiedFields}
              savedModifiedFields={combinedSavedFields}
              disabled={readOnly}
            />

            <EnhancedTrackedTextField
              label="Aadhaar Number"
              name="aadhaar"
              value={data.aadhaar || ""}
              onChange={(e) => onChange("aadhaar", e.target.value)}
              modifiedFields={combinedModifiedFields}
              savedModifiedFields={combinedSavedFields}
              disabled={readOnly}
            />

            <EnhancedTrackedTextField
              label="Mobile No"
              name="mobile"
              value={data.mobile || ""}
              onChange={(e) => onChange("mobile", e.target.value)}
              modifiedFields={combinedModifiedFields}
              savedModifiedFields={combinedSavedFields}
              disabled={readOnly}
            />

            {/* 6. Disability Logic */}
            <TrackedCheckbox
              name="isPhysicallyChallenged"
              label="Is Person Disabled"
              checked={data.isPhysicallyChallenged}
              onChange={(val) => onChange("isPhysicallyChallenged", val)}
              modifiedFields={combinedModifiedFields}
              savedModifiedFields={combinedSavedFields}
              disabled={readOnly}
            />

            {/* Show 'Nature' dropdown only if disabled is checked */}
            {data.isPhysicallyChallenged && (
              <TrackedDropdown
                name="natureOfDisability"
                label="Nature of Disability *"
                value={data.natureOfDisability || ""}
                onChange={(val) => onChange("natureOfDisability", val)}
                options={masterData.disabilities}
                modifiedFields={combinedModifiedFields}
                savedModifiedFields={combinedSavedFields}
                disabled={readOnly}
              />
            )}

            {/* 7. Record Status (Active/Inactive) */}
            <TrackedDropdown
              name="isActive"
              label="Record Status"
              value={data.isActive ? "Active" : "Inactive"}
              onChange={(val) => onChange("isActive", val === "Active")}
              options={[
                { label: "Active", value: "Active" },
                { label: "Inactive", value: "Inactive" },
              ]}
              modifiedFields={combinedModifiedFields}
              savedModifiedFields={combinedSavedFields}
              disabled={readOnly}
            />

            {/* If Inactive, we must know WHY */}
            {!data.isActive && (
              <EnhancedTrackedTextField
                label="Reason for Inactive *"
                name="reason"
                value={data.reason || ""}
                onChange={(e) => onChange("reason", e.target.value)}
                modifiedFields={combinedModifiedFields}
                savedModifiedFields={combinedSavedFields}
                disabled={readOnly}
                sx={{ gridColumn: { sm: "span 2" } }}
              />
            )}
          </div>

          {/* SEPARATE ROW: Boolean Checkboxes for Entitlements */}
          <div style={checkboxGroupStyle}>
            <TrackedCheckbox
              name="isDependent"
              label="Is currently a dependent"
              checked={data.isDependent}
              onChange={(val) => onChange("isDependent", val)}
              modifiedFields={combinedModifiedFields}
              savedModifiedFields={combinedSavedFields}
              disabled={readOnly}
              sx={{
                marginTop: 0,
                width: "auto",
                flexGrow: 1, 
                minWidth: "fit-content",
              }}
            />

            <TrackedCheckbox
              name="hasInsurance"
              label="Opting for Insurance"
              checked={data.hasInsurance}
              onChange={(val) => onChange("hasInsurance", val)}
              modifiedFields={combinedModifiedFields}
              savedModifiedFields={combinedSavedFields}
              disabled={readOnly}
              sx={{
                marginTop: 0,
                width: "auto",
                flexGrow: 1,
                minWidth: "fit-content",
              }}
            />

            <TrackedCheckbox
              name="hasLTC"
              label="Opting for LTC"
              checked={data.hasLTC}
              onChange={(val) => onChange("hasLTC", val)}
              modifiedFields={combinedModifiedFields}
              savedModifiedFields={combinedSavedFields}
              disabled={readOnly}
              sx={{
                marginTop: 0,
                width: "auto",
                flexGrow: 1,
                minWidth: "fit-content",
              }}
            />
          </div>

          <Divider sx={{ my: 3 }} />

          {/* Declaration Acceptance Section */}
          <Box
            sx={{
              p: 2,
              bgcolor: "#f8fafc",
              borderRadius: 2,
              border: "1px solid #e2e8f0",
            }}
          >
            <FormControlLabel
              control={
                <Checkbox
                  checked={!!data.declarationAccepted}
                  onChange={(e) =>
                    onChange("declarationAccepted", e.target.checked)
                  }
                  disabled={readOnly}
                  size="small"
                />
              }
              label={
                <Typography
                  variant="subtitle2"
                  fontWeight={600}
                  color="primary"
                >
                  I {employeename || "Employee"} Hereby declare as follows:
                </Typography>
              }
            />
            <Box
              sx={{
                pl: 4,
                mt: 1,
                "& p": {
                  margin: 0,
                  mb: 1,
                  fontSize: "0.875rem",
                  color: "text.secondary",
                },
              }}
            >
              {/* Load declaration legal text dynamically from server */}
              {declarationContent ? (
                <div dangerouslySetInnerHTML={{ __html: declarationContent }} />
              ) : (
                <Typography variant="caption" color="text.secondary">
                  Loading declaration...
                </Typography>
              )}
            </Box>
          </Box>
        </Box>
      </Box>
    </Box>
  );
};

/* ==============================================================================
 *  MAIN COMPONENT: Dependent Details
 * 
 * Orchestrates everything:
 * 1. Fetches data on load.
 * 2. Manages the "Live" data vs "Original" data (for diffing).
 * 3. Handles Save actions (Encryption -> API).
 * ============================================================================== */
const DependentDetails = ({
  employeeid,
  taskId,
  employeename,
  serverModifiedData = [],
}) => {
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(false);
  const [photoPreview, setPhotoPreview] = useState({
    open: false,
    url: null,
    name: "",
  });
  const [masterData, setMasterData] = useState({
    relations: [],
    genders: [],
    maritalStatus: [],
    bloodGroups: [],
    employeeStatus: [],
    disabilities: [],
    isGovtEmployee: [
      { label: "Yes", value: "Yes" },
      { label: "No", value: "No" },
    ],
  });
  const [originalDependents, setOriginalDependents] = useState([]); // Backup (Reference)
  const [dependents, setDependents] = useState([]);                 // Editable (Live)
  const [declarationContent, setDeclarationContent] = useState("");
  const [savedServerHighlights, setSavedServerHighlights] = useState({});
  const [activeDependents, setActiveDependents] = useState([]);
  const [inactiveDependents, setInactiveDependents] = useState([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [expandedCards, setExpandedCards] = useState({});
  const [editingCard, setEditingCard] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");

  const emptyForm = {
    id: "",
    name: "",
    relation: "",
    dob: "",
    age: "",
    gender: "",
    maritalStatus: "",
    bloodGroup: "",
    mobile: "",
    email: "",
    pan: "",
    aadhaar: "",
    isDependent: true,
    hasInsurance: false,
    hasLTC: false,
    isActive: true,
    reason: "",
    isTwin: false,
    isPhysicallyChallenged: false,
    natureOfDisability: "",
    employeeStatus: "",
    isGovtEmployee: "",
    organization: "",
    occupation: "",
    monthlyIncome: "",
    declarationAccepted: false,
    photo: null,
    photoFile: null,
    photoUrl: null,
  };

  const [editForm, setEditForm] = useState({});
  const [newForm, setNewForm] = useState({ ...emptyForm });

  /* ---  DATA MAPPING (Frontend Keys <-> Backend Keys) --- */
  
  /** 
   * Frontend -> Backend
   * Used when saving data. Tells the server specifically which columns changed.
   */
  const uiToPayloadMap = {
    name: "name",
    relation: "relation",
    dob: "dob",
    age: "age",
    gender: "gender",
    maritalStatus: "marital_status",
    bloodGroup: "blood_group",
    mobile: "mobile_no",
    email: "email_id",
    pan: "pan_no",
    aadhaar: "aadhaar_no",
    employeeStatus: "employment_status",
    natureOfDisability: "nature_of_disability",
    isDependent: "is_currently_dendent",
    hasInsurance: "opting_for_insurance",
    hasLTC: "opting_for_ltc",
    isPhysicallyChallenged: "is_person_disabled",
    isActive: "is_active",
    reason: "reason",
    isTwin: "is_twins",
    isGovtEmployee: "is_govt_employee",
    organization: "organization",
    occupation: "occupation",
    monthlyIncome: "monthly_income",
  };
  
  /**
   * Backend -> Frontend
   * Used when receiving "Rejected Fields" list. Maps snake_case back to camelCase.
   */
  const apiToUiMap = {
    dependent_name: "name",
    name: "name",
    relationship: "relation",
    relation: "relation",
    dependent_dob: "dob",
    dob: "dob",
    dependent_age: "age",
    age: "age",
    gender: "gender",
    marital_status: "maritalStatus",
    blood_group: "bloodGroup",
    dependent_blood_group: "bloodGroup",
    mobile_no: "mobile",
    mobile_number: "mobile",
    email_id: "email",
    pan_no: "pan",
    aadhaar_no: "aadhaar",
    aadhaar_number: "aadhaar",
    employment_status: "employeeStatus",
    nature_of_disability: "natureOfDisability",
    is_currently_dependent: "isDependent",
    is_currently_dendent: "isDependent",
    opting_for_insurance: "hasInsurance",
    opting_for_ltc: "hasLTC",
    is_active: "isActive",
    reason: "reason",
    is_twins: "isTwin",
    is_person_disabled: "isPhysicallyChallenged",
    is_govt_employee: "isGovtEmployee",
    organization: "organization",
    occupation: "occupation",
    monthly_income: "monthlyIncome",
  };
  const serverHighlights = useMemo(() => {
    const map = {};
    if (Array.isArray(serverModifiedData)) {
      serverModifiedData.forEach((item) => {
        const rowId = item.row_id;
        if (!map[rowId]) map[rowId] = {};
        if (item.modified_field) {
          const uiField =
            apiToUiMap[item.modified_field] || item.modified_field;
          map[rowId][uiField] = true;
        } else {
          map[rowId]["__ALL__"] = true; // Fallback if entire row is flagged
        }
      });
    }
    return map;
  }, [serverModifiedData]);

  /* ---  API CALLS --- */
  
  const fetchDeclaration = async () => {
    try {
      const jwtToken = Cookies.get("HRToken");
      const session_id = Cookies.get("session_id");
      const payload = {
        token: "HRFGVJISOVp1fncC",
        P_id: session_id,
        ProcessId: 2,
        Type: "Dependent Details",
      };
      const encrypted = await encryptPayloadForGo(payload);
      const response = await fetch(DECLARATION_API, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ Data: encrypted }),
      });
      const decrypted = await decryptData((await response.json()).Data);
      if (
        decrypted.Status === 200 &&
        decrypted.Data?.Records &&
        decrypted.Data.Records.length > 0
      ) {
        setDeclarationContent(decrypted.Data.Records[0].content);
      }
    } catch (e) {
    }
  };

  /**
   * Fetches specific fields rejected by the Manager (Worklow Feedback).
   * Updates `savedServerHighlights` which turns fields ORANGE.
   */
  const fetchSavedModifiedFields = async (currentTaskId) => {
    if (!currentTaskId) return;
    try {
      const jwtToken = Cookies.get("HRToken");
      const session_id = Cookies.get("session_id");
      const payload = {
        token: "HRFGVJISOVp1fncC",
        session_id,
        task_id: currentTaskId,
      };
      const encrypted = await encryptPayloadForGo(payload);
      const res = await fetch(SAD_MODIFIED_API, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ Data: encrypted }),
      });
      const data = await res.json();
      const decrypted = await decryptData(data.Data);
      if (decrypted.status === 200 && decrypted.data?.records) {
        const highlights = {};
        const fieldUpdates = {};
        const relevantRecords = decrypted.data.records.filter(
          (record) => record.module_name === "DEPENDENTS_DETAILS"
        );
        relevantRecords.forEach((record) => {
          const rowId = record.row_id;
          if (!rowId) return;
          if (record.modified_field) {
            const apiField = record.modified_field;
            const uiKey =
              apiToUiMap[apiField] ||
              Object.keys(apiToUiMap).find((key) => key === apiField);
            if (uiKey) {
              if (!highlights[rowId]) highlights[rowId] = {};
              highlights[rowId][uiKey] = true;
              if (!fieldUpdates[rowId]) fieldUpdates[rowId] = {};
              let val = record.current_value;
              if (
                [
                  "isDependent",
                  "hasInsurance",
                  "hasLTC",
                  "isActive",
                  "isTwin",
                  "isPhysicallyChallenged",
                ].includes(uiKey)
              ) {
                val = val === "1" || val === 1 || val === "true";
              }
              fieldUpdates[rowId][uiKey] = val;
            }
          }
          if (record.is_deleted_json) {
            const deletedJson = record.is_deleted_json;
            if (
              deletedJson.hasOwnProperty("is_active") ||
              deletedJson.hasOwnProperty("is_active") === 0
            ) {
              const uiKey = "isActive";
              if (!highlights[rowId]) highlights[rowId] = {};
              highlights[rowId][uiKey] = true;
              if (!fieldUpdates[rowId]) fieldUpdates[rowId] = {};
              fieldUpdates[rowId][uiKey] =
                deletedJson.is_active === 1 || deletedJson.is_active === "1";
            }
          }
        });
        setSavedServerHighlights(highlights);
        if (Object.keys(fieldUpdates).length > 0) {
          setDependents((prevDependents) => {
            return prevDependents.map((dep) => {
              const updates = fieldUpdates[dep.sad_id];
              if (updates) return { ...dep, ...updates };
              return dep;
            });
          });
        }
      }
    } catch (err) {
    }
  };

  const fromApiBool = (val) =>
    val === "1" || val === 1 || val === "Yes" || val === true;
  const toApiBool = (val) => (val ? "1" : "0");

  const handlePhotoUpload = async (file, dependentId, isNew = false) => {
    return null; // Placeholder: Add actual upload logic here if needed
  };
  const handlePhotoDownload = async (filePath, fileName) => {
    try {
      const session_id = Cookies.get("session_id");
      const directoryPath = filePath.replace(`/${fileName}`, "");
      const downloadPayload = {
        token: "HRFGVJISOVp1fncC",
        P_id: session_id,
        file_name: fileName,
        file_path: directoryPath,
      };
      const encryptedPayload = await encryptPayloadForGo(downloadPayload);
      const response = await fetch(FILE_DOWNLOAD_API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ Data: encryptedPayload }),
      });
      if (!response.ok) throw new Error("Download failed");
      const blob = await response.blob();
      return URL.createObjectURL(blob);
    } catch (error) {
      return null;
    }
  };

  const handlePhotoChange = (file, isEdit = false) => {
    if (file && file.type.startsWith("image/")) {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (isEdit) {
          setEditForm((prev) => ({
            ...prev,
            photoFile: file,
            photoUrl: reader.result,
          }));
        } else {
          setNewForm((prev) => ({
            ...prev,
            photoFile: file,
            photoUrl: reader.result,
          }));
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const viewPhoto = (url, name) => {
    setPhotoPreview({ open: true, url, name });
  };

  /**
   * Generic fetcher for Dropdowns (Gender, Relations, etc.)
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
      const [rel, gen, mar, dis, bld] = await Promise.all([
        fetchComboData("RelationShip"),
        fetchComboData("Gender"),
        fetchComboData("MaritalStatus"),
        fetchComboData("PhysicallyChallenged"),
        fetchBloodGroups(),
      ]);
      setMasterData((prev) => ({
        ...prev,
        relations: rel,
        genders: gen,
        maritalStatus: mar,
        employeeStatus: [
          { label: "Employed", value: "Employed" },
          { label: "Pensioner", value: "Pensioner" },
          { label: "Unemployed", value: "Unemployed" },
        ],
        disabilities: dis,
        bloodGroups: bld,
      }));
      fetchDeclaration();
    };
    loadMasters();
  }, []);

  /**
   * Main Data Load
   * Fetches dependents for the current employee.
   */
  const fetchDependents = async () => {
    if (!employeeid) return;
    setInitialLoading(true);
    try {
      const jwtToken = Cookies.get("HRToken");
      const session_id = Cookies.get("session_id");
      const pureId = employeeid.split("-")[0].trim();
      const payload = {
        token: "HRFGVJISOVp1fncC",
        session_id,
        employeeid: pureId,
      };
      const encrypted = await encryptPayloadForGo(payload);
      const response = await fetch(`${HostName}/EmployeeDependentDetails_sad`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ Data: encrypted }),
      });
      const decrypted = await decryptData((await response.json()).Data);
      if (decrypted.Status === 200) {
        let dataList =
          decrypted.Data?.dependents ||
          (Array.isArray(decrypted.Data) ? decrypted.Data : []);
        const mappedData = await Promise.all(
          dataList.map(async (apiItem, index) => {
            let photoUrl = null;
            if (apiItem.photo_path && apiItem.photo_name) {
              photoUrl = await handlePhotoDownload(
                apiItem.photo_path,
                apiItem.photo_name
              );
            }
            const displayAge = apiItem.dependent_dob
              ? calculateDetailedAge(apiItem.dependent_dob)
              : apiItem.dependent_age || "";

            return {
              id: index.toString(),
              sad_id: apiItem.sad_id || index + 1,
              name: apiItem.dependent_name || "",
              relation: apiItem.dependent_relationship || "",
              dob: apiItem.dependent_dob || "",
              age: displayAge,
              gender: apiItem.gender || "",
              maritalStatus: apiItem.marital_status || "",
              bloodGroup: apiItem.dependent_blood_group || "",
              mobile: apiItem.mobile_number || "",
              email: apiItem.email_id || "",
              pan: apiItem.pan_no || "",
              aadhaar: apiItem.aadhaar_number || "",
              employeeStatus: apiItem.employment_status || "",
              natureOfDisability: apiItem.nature_of_disability || "",
              isDependent: fromApiBool(apiItem.is_currently_dependent),
              hasInsurance: fromApiBool(apiItem.opting_for_insurance),
              hasLTC: fromApiBool(apiItem.opting_for_ltc),
              isActive: fromApiBool(apiItem.is_active),
              reason: apiItem.reason || "",
              isTwin: fromApiBool(apiItem.is_twins),
              isPhysicallyChallenged: fromApiBool(apiItem.is_person_disabled),
              isGovtEmployee: apiItem.is_govt_employee || "",
              organization: apiItem.organization || "",
              occupation: apiItem.occupation || "",
              monthlyIncome: apiItem.monthly_income || "",
              declarationAccepted: true,
              photo: apiItem.photo_path || null,
              photoUrl: photoUrl,
            };
          })
        );
        setDependents(mappedData);
        setOriginalDependents(JSON.parse(JSON.stringify(mappedData)));
      }
    } catch (error) {
    } finally {
      setInitialLoading(false);
    }
  };

  useEffect(() => {
    fetchDependents();
  }, [employeeid]);

  useEffect(() => {
    if (taskId && dependents.length > 0) {
      fetchSavedModifiedFields(taskId);
    }
  }, [taskId, originalDependents]);

  /**
   * GLOBAL SAVE HANDLER
   * This function does the heavy lifting:
   * 1. Iterates over all dependents.
   * 2. Checks against `originalDependents` to see what changed.
   * 3. Constructs the `modified_columns` array for the backend.
   * 4. Encrypts everything and POSTs to the API.
   */
  const handleGlobalSave = async () => {
    if (!taskId) {
      Swal.fire("Error", "Task ID is missing.", "error");
      return;
    }
    setLoading(true);
    try {
      const jwtToken = Cookies.get("HRToken");
      const session_id = Cookies.get("session_id");
      const pureId = employeeid.split("-")[0].trim();

      const dependentsWithPhotos = await Promise.all(
        dependents.map(async (d, index) => {
          let photoData = { path: d.photo, name: null };
          if (d.photoFile) {
            const uploadResult = await handlePhotoUpload(
              d.photoFile,
              d.id || `new_${index}`
            );
            if (uploadResult)
              photoData = {
                path: uploadResult.filePath,
                name: uploadResult.fileName,
              };
          }
          const rowModifiedColumns = [];
          const original = originalDependents.find((od) => od.id === d.id);
          Object.keys(uiToPayloadMap).forEach((uiKey) => {
            const apiColumnName = uiToPayloadMap[uiKey];
            let currentVal = d[uiKey];
            let originalVal = original ? original[uiKey] : undefined;
            const isNewRecord = !original;
            
            if (typeof currentVal === "boolean" && typeof originalVal === "boolean") {
              if (currentVal !== originalVal)
                rowModifiedColumns.push(apiColumnName);
            } else {
              const normCurrent = normalizeValue(currentVal);
              const normOriginal = originalVal !== undefined ? normalizeValue(originalVal) : "";
              if (isNewRecord) {
                if (normCurrent !== "" && normCurrent !== "false")
                  rowModifiedColumns.push(apiColumnName);
              } else {
                if (normCurrent !== normOriginal)
                  rowModifiedColumns.push(apiColumnName);
              }
            }
          });
          let safeAge = 0;
          if (d.dob) {
            const birthDate = new Date(d.dob);
            const today = new Date();
            safeAge = today.getFullYear() - birthDate.getFullYear();
          }

          return {
            sad_id: d.sad_id || index + 1,
            name: d.name || "",
            relation: d.relation || "",
            dob: d.dob || "",
            age: safeAge,
            marital_status: d.maritalStatus || "",
            blood_group: d.bloodGroup || "",
            gender: d.gender || "",
            employment_status: d.employeeStatus || "",
            aadhaar_no: d.aadhaar || "",
            mobile_no: d.mobile || "",
            email_id: d.email || "",
            pan_no: d.pan || "",
            reason: d.reason || "",
            is_twins: toApiBool(d.isTwin),
            is_currently_dendent: toApiBool(d.isDependent),
            opting_for_insurance: toApiBool(d.hasInsurance),
            opting_for_ltc: toApiBool(d.hasLTC),
            is_person_disabled: toApiBool(d.isPhysicallyChallenged),
            nature_of_disability: d.natureOfDisability || "",
            is_active: toApiBool(d.isActive),
            is_govt_employee: d.isGovtEmployee || "",
            organization: d.organization || "",
            occupation: d.occupation || "",
            monthly_income: d.monthlyIncome || "",
            percentage_share: null,
            declaration: "1",
            category: null,
            is_deleted: 0,
            modified_columns: rowModifiedColumns, // The important audit list
            photo_path: photoData.path,
            photo_name: photoData.name,
          };
        })
      );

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
        comments: "Saved from Dependent Details UI",
        user_role: "Admin",
        module_name: "DEPENDENTS_DETAILS",
        dependents_data: dependentsWithPhotos,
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
        Swal.fire(
          "Success",
          "Dependent details saved successfully!",
          "success"
        );
        fetchSavedModifiedFields(taskId);
      } else {
        throw new Error(decrypted.message || "Save failed");
      }
    } catch (error) {
      Swal.fire("Error", `Failed to save: ${error.message}`, "error");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    setActiveDependents(dependents.filter((d) => d.isActive));
    setInactiveDependents(dependents.filter((d) => !d.isActive));
  }, [dependents]);

  /* --- UI Interaction Handlers --- */
  
  const toggleExpand = (id) => {
    if (editingCard === id) return;
    setExpandedCards((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleEdit = (dep, e) => {
    e.stopPropagation();
    setEditingCard(dep.id);
    setEditForm({ ...dep });
    setExpandedCards((prev) => ({ ...prev, [dep.id]: true }));
  };

  const handleApplyChanges = () => {
    const originalDep =
      originalDependents.find((d) => d.id === editForm.id) || {};
    let updatedAge = editForm.age;
    if (editForm.dob && editForm.dob !== originalDep.dob) {
      updatedAge = calculateDetailedAge(editForm.dob);
    }
    const updatedForm = { ...editForm, age: updatedAge };
    setDependents((prev) =>
      prev.map((d) => (d.id === editForm.id ? updatedForm : d))
    );
    setExpandedCards((prev) => ({ ...prev, [editForm.id]: false }));
    setEditingCard(null);
    setEditForm({});
  };

  const handleEditChange = (field, value) => {
    setEditForm((prev) => {
      const updated = { ...prev, [field]: value };
      if (field === "dob") {
        updated.age = calculateDetailedAge(value);
      }
      return updated;
    });
  };

  const handleNewChange = (field, value) => {
    setNewForm((prev) => {
      const updated = { ...prev, [field]: value };
      if (field === "dob") {
        updated.age = calculateDetailedAge(value);
      }
      return updated;
    });
    if (errorMsg) setErrorMsg("");
  };

  const handleAddNew = () => {
    if (!newForm.name || !newForm.relation || !newForm.gender) {
      return setErrorMsg("Please fill in Name, Relationship, and Gender.");
    }
    const calculatedAge = newForm.dob ? calculateDetailedAge(newForm.dob) : "";
    setDependents((prev) => [
      ...prev,
      {
        ...newForm,
        id: `new_${Date.now()}`,
        sad_id: 0,
        age: calculatedAge,
        isActive: true, // New dependents are Active by default
      },
    ]);
    setShowAddForm(false);
    setNewForm({ ...emptyForm });
  };
  const getRelationChipColor = (relation) => {
    const colors = {
      Spouse: { bg: "#fff0f7", color: "#d61f69", border: "#fce7f3" },
      Son: { bg: "#eff6ff", color: "#2563eb", border: "#dbeafe" },
      Daughter: { bg: "#f5f3ff", color: "#7c3aed", border: "#ede9fe" },
      Father: { bg: "#eef2ff", color: "#4f46e5", border: "#e0e7ff" },
      Mother: { bg: "#fffbeb", color: "#b45309", border: "#fef3c7" },
    };
    return (
      colors[relation] || { bg: "#f3f4f6", color: "#4b5563", border: "#e5e7eb" }
    );
  };

  if (initialLoading) {
    return (
      <Container maxWidth="xl" sx={{ py: 4 }}>
        <Box
          display="flex"
          justifyContent="center"
          alignItems="center"
          minHeight="400px"
        >
          <CircularProgress />
        </Box>
      </Container>
    );
  }
  const RenderDependentList = ({ list, isInactiveList = false }) => (
    <Box>
      {list.map((dep) => {
        const isEditing = editingCard === dep.id;
        const isExpanded = expandedCards[dep.id];
        const chipColors = getRelationChipColor(dep.relation);
        const originalDep = originalDependents.find((d) => d.id === dep.id);
        const modifiedFields = calculateModifiedFields(originalDep, dep);
        const hasModifications = Object.keys(modifiedFields).length > 0;
        const hasSavedModifications =
          dep.sad_id &&
          savedServerHighlights[dep.sad_id] &&
          Object.keys(savedServerHighlights[dep.sad_id]).length > 0;

        return (
          <Card
            key={dep.id}
            sx={{
              mb: 2,
              borderRadius: 2,
              border: hasSavedModifications
                ? `2px solid ${SAVED_MODIFIED_COLOR}`
                : hasModifications
                ? `2px solid ${MODIFIED_COLOR}`
                : "1px solid #e5e7eb",
              transition: "all 0.3s ease",
              "&:hover": { boxShadow: 3 },
              opacity: isInactiveList ? 0.8 : 1,
            }}
          >
            <CardContent
              onClick={() => toggleExpand(dep.id)}
              sx={{
                cursor: isEditing ? "default" : "pointer",
                pb: isExpanded ? 2 : 1.5,
              }}
            >
              <Box
                display="flex"
                alignItems="center"
                justifyContent="space-between"
              >
                <Box display="flex" alignItems="center" gap={2} flex={1}>
                  <Avatar
                    src={dep.photoUrl || ""}
                    sx={{
                      bgcolor: dep.photoUrl ? "transparent" : chipColors.bg,
                      color: chipColors.color,
                      fontWeight: 600,
                      width: 56,
                      height: 56,
                      cursor: dep.photoUrl ? "pointer" : "default",
                      "&:hover": dep.photoUrl ? { opacity: 0.8 } : {},
                    }}
                    onClick={(e) => {
                      if (dep.photoUrl) {
                        e.stopPropagation();
                        viewPhoto(dep.photoUrl, dep.name);
                      }
                    }}
                  >
                    {!dep.photoUrl && (dep.name?.[0]?.toUpperCase() || "?")}
                  </Avatar>
                  <Box>
                    <Box display="flex" alignItems="center" gap={1}>
                      <Typography variant="h6" fontWeight={600}>
                        {dep.name}
                      </Typography>
                      {hasSavedModifications && (
                        <Chip
                          label="Saved Changes"
                          size="small"
                          sx={{
                            bgcolor: "rgba(245, 158, 11, 0.1)",
                            color: SAVED_MODIFIED_COLOR,
                            fontWeight: 600,
                            fontSize: "0.7rem",
                          }}
                        />
                      )}
                      {hasModifications && !hasSavedModifications && (
                        <Chip
                          label="Modified"
                          size="small"
                          sx={{
                            bgcolor: "rgba(245, 11, 11, 0.1)",
                            color: MODIFIED_COLOR,
                            fontWeight: 600,
                            fontSize: "0.7rem",
                          }}
                        />
                      )}
                    </Box>
                    <Stack direction="row" spacing={1} mt={0.5}>
                      <Chip
                        label={dep.relation}
                        size="small"
                        sx={{
                          bgcolor: chipColors.bg,
                          color: chipColors.color,
                          border: `1px solid ${chipColors.border}`,
                          fontWeight: 500,
                        }}
                      />
                      {dep.age && (
                        <Chip
                          icon={<Cake sx={{ fontSize: 16 }} />}
                          label={dep.age}
                          size="small"
                          variant="outlined"
                        />
                      )}
                      {dep.gender && (
                        <Chip
                          label={dep.gender}
                          size="small"
                          variant="outlined"
                        />
                      )}
                    </Stack>
                  </Box>
                </Box>
                <Box display="flex" alignItems="center" gap={1}>
                  {!isEditing && (
                    <Tooltip title="Edit">
                      <IconButton
                        size="small"
                        onClick={(e) => handleEdit(dep, e)}
                        sx={{ color: "#1976d2" }}
                      >
                        <Edit />
                      </IconButton>
                    </Tooltip>
                  )}
                  <IconButton
                    size="small"
                    sx={{
                      transform: isExpanded ? "rotate(180deg)" : "rotate(0deg)",
                      transition: "transform 0.3s",
                    }}
                  >
                    <ExpandMore />
                  </IconButton>
                </Box>
              </Box>
              <Collapse in={isExpanded}>
                <Box
                  mt={3}
                  sx={{
                    bgcolor: "#f8fafc",
                    p: 2,
                    borderRadius: 2,
                    border: "1px solid #e2e8f0",
                  }}
                >
                  {isEditing ? (
                    <>
                      <FormFields
                        data={editForm}
                        onChange={handleEditChange}
                        originalData={originalDep}
                        sadId={dep.sad_id}
                        isEdit={true}
                        readOnly={false}
                        masterData={masterData}
                        employeename={employeename}
                        declarationContent={declarationContent}
                        serverHighlights={serverHighlights}
                        savedServerHighlights={savedServerHighlights}
                        handlePhotoChange={handlePhotoChange}
                        viewPhoto={viewPhoto}
                      />
                      <Box
                        display="flex"
                        gap={2}
                        mt={3}
                        justifyContent="flex-end"
                      >
                        <CancelButton
                          onClick={() => {
                            setEditingCard(null);
                            setEditForm({});
                            setExpandedCards((prev) => ({
                              ...prev,
                              [dep.id]: false,
                            }));
                          }}
                        >
                          Cancel
                        </CancelButton>
                        <SaveButton onClick={handleApplyChanges}>
                          Apply Changes
                        </SaveButton>
                      </Box>
                    </>
                  ) : (
                    <Box>
                      <FormFields
                        data={dep}
                        onChange={() => {}}
                        originalData={originalDep}
                        sadId={dep.sad_id}
                        isEdit={false}
                        readOnly={true}
                        masterData={masterData}
                        employeename={employeename}
                        declarationContent={declarationContent}
                        serverHighlights={serverHighlights}
                        savedServerHighlights={savedServerHighlights}
                        handlePhotoChange={handlePhotoChange}
                        viewPhoto={viewPhoto}
                      />
                    </Box>
                  )}
                </Box>
              </Collapse>
            </CardContent>
          </Card>
        );
      })}
    </Box>
  );

  /* =============================================================================
   *  RENDER UI STRUCTURE
   * ============================================================================== */
  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      {/* 1. Header Section */}
      <Paper
        elevation={0}
        sx={{ p: 3, mb: 3, borderRadius: 2, border: "1px solid #e5e7eb" }}
      >
        <Box
          display="flex"
          alignItems="center"
          justifyContent="space-between"
          mb={2}
        >
          <Box display="flex" alignItems="center" gap={2}>
            <FamilyRestroom sx={{ fontSize: 40, color: "#1976d2" }} />
            <Box>
              <Typography variant="h5" fontWeight={600}>
                Dependent Details
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {employeename || "Employee"} ({employeeid})
              </Typography>
            </Box>
          </Box>
          <Button
            variant="contained"
            startIcon={<AddCircleOutline />}
            onClick={() => setShowAddForm(true)}
            sx={{ minWidth: 140 }}
          >
            Add Dependent
          </Button>
        </Box>
        <Stack direction="row" spacing={1} mt={2}>
          <Chip
            icon={<CheckCircle />}
            label={`${activeDependents.length} Active`}
            color="success"
            size="small"
          />
          <Chip
            icon={<WarningAmber />}
            label={`${inactiveDependents.length} Inactive`}
            color="warning"
            size="small"
          />
        </Stack>
      </Paper>

      {/* 2. Dialog: Add New Dependent */}
      <Dialog
        open={showAddForm}
        onClose={() => setShowAddForm(false)}
        maxWidth="lg"
        fullWidth
      >
        <DialogTitle>
          <Box
            display="flex"
            alignItems="center"
            justifyContent="space-between"
          >
            <Box display="flex" alignItems="center" gap={1}>
              <AddCircleOutline color="primary" />
              <Typography variant="h6">Add New Dependent</Typography>
            </Box>
            <IconButton
              onClick={() => {
                setShowAddForm(false);
                setNewForm({ ...emptyForm });
                setErrorMsg("");
              }}
            >
              <Close />
            </IconButton>
          </Box>
        </DialogTitle>
        <DialogContent>
          {errorMsg && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {errorMsg}
            </Alert>
          )}
          <FormFields
            data={newForm}
            onChange={handleNewChange}
            masterData={masterData}
            employeename={employeename}
            declarationContent={declarationContent}
            serverHighlights={serverHighlights}
            savedServerHighlights={savedServerHighlights}
            handlePhotoChange={handlePhotoChange}
            viewPhoto={viewPhoto}
          />
          <Box display="flex" gap={2} mt={3} justifyContent="flex-end">
            <CancelButton
              onClick={() => {
                setShowAddForm(false);
                setNewForm({ ...emptyForm });
                setErrorMsg("");
              }}
            >
              Cancel
            </CancelButton>
            <SaveButton onClick={handleAddNew}>Add Dependent</SaveButton>
          </Box>
        </DialogContent>
      </Dialog>

      {/* 3. Dialog: Photo Zoom */}
      <Dialog
        open={photoPreview.open}
        onClose={() => setPhotoPreview({ open: false, url: null, name: "" })}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          <Box
            display="flex"
            alignItems="center"
            justifyContent="space-between"
          >
            <Typography variant="h6">{photoPreview.name}'s Photo</Typography>
            <IconButton
              onClick={() =>
                setPhotoPreview({ open: false, url: null, name: "" })
              }
            >
              <Close />
            </IconButton>
          </Box>
        </DialogTitle>
        <DialogContent>
          <Box display="flex" justifyContent="center" alignItems="center" p={2}>
            <img
              src={photoPreview.url}
              alt={photoPreview.name}
              style={{
                maxWidth: "100%",
                maxHeight: "70vh",
                objectFit: "contain",
              }}
            />
          </Box>
        </DialogContent>
      </Dialog>

      {/* 4. Accordion: Active List */}
      <Accordion
        defaultExpanded={false}
        sx={{
          mb: 2,
          borderRadius: "8px !important",
          border: "1px solid #bbdefb",
          "&:before": { display: "none" },
        }}
      >
        <AccordionSummary
          expandIcon={<ExpandMore />}
          sx={{ backgroundColor: "#e3f2fd", borderRadius: "8px" }}
        >
          <Box display="flex" alignItems="center" gap={1}>
            <CheckCircle color="success" />
            <Typography variant="h6" color="text.primary">
              Active Dependents
            </Typography>
            <Chip
              label={activeDependents.length}
              size="small"
              color="success"
              variant="outlined"
            />
          </Box>
        </AccordionSummary>
        <AccordionDetails>
          {activeDependents.length > 0 ? (
            <RenderDependentList list={activeDependents} />
          ) : (
            <Typography color="text.secondary" align="center" py={2}>
              No active dependents found.
            </Typography>
          )}
        </AccordionDetails>
      </Accordion>

      {/* 5. Accordion: Inactive List (Conditional) */}
      {inactiveDependents.length > 0 && (
        <Accordion
          defaultExpanded={false}
          sx={{
            mb: 2,
            borderRadius: "8px !important",
            border: "1px solid #ffe0b2",
            "&:before": { display: "none" },
          }}
        >
          <AccordionSummary
            expandIcon={<ExpandMore />}
            sx={{ backgroundColor: "#fff3e0", borderRadius: "8px" }}
          >
            <Box display="flex" alignItems="center" gap={1}>
              <WarningAmber color="warning" />
              <Typography variant="h6" color="text.primary">
                Inactive Dependents
              </Typography>
              <Chip
                label={inactiveDependents.length}
                size="small"
                color="warning"
                variant="outlined"
              />
            </Box>
          </AccordionSummary>
          <AccordionDetails>
            <RenderDependentList
              list={inactiveDependents}
              isInactiveList={true}
            />
          </AccordionDetails>
        </Accordion>
      )}

      {/* 6. Footer: Save Button */}
      <Box display="flex" justifyContent="flex-end" mt={3}>
        <SaveButton
          variant="contained"
          size="large"
          startIcon={<SaveAs />}
          onClick={handleGlobalSave}
          disabled={loading}
          sx={{ minWidth: 180, py: 1.5 }}
        >
          {loading ? <CircularProgress size={20} /> : "Save"}
        </SaveButton>
      </Box>
    </Container>
  );
};

export default DependentDetails;