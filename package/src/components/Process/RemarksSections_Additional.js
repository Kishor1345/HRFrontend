
/**
 * @fileoverview Compact Enhanced RemarksAndActions component.
 * Save, Submit, and Delete as action cards with tick on selection.
 * @module RemarksAndActions
 * @author Rakshana
 * @date 12/06/2025
 * @since 1.4.0 
 */

import React, { useState, useEffect } from "react";
import TextField from "@mui/material/TextField";
import PropTypes from "prop-types";
import { 
  FormControl, 
  Select as MuiSelect, 
  MenuItem, 
  InputLabel 
} from "@mui/material";
import { SubmitButton } from "src/components/ui/Button.js";

const RemarksAndActions = ({
  remarks,
  onRemarksChange,
  priority,
  onPriorityChange,
  onSave,
  onSubmit,
  loading,
  remarksLabel = "Remarks",
  priorityLabel = "Priority Level",
  saveLabel = "Save as Draft",
  submitLabel: submitLabelProp,
  deleteLabel = "Delete",
  priorityOptions = [
    { value: "17", label: "Normal" },
    { value: "18", label: "High" },
    { value: "19", label: "Critical" },
  ],
  initiator = false,
  draft = false, 
  additionalDetails = false, 
  onDelete,
}) => {
  const [priorityExpanded, setPriorityExpanded] = useState(false);
  const [selectedAction, setSelectedAction] = useState(null); 

  const finalSubmitLabel = additionalDetails 
    ? (submitLabelProp || "Re-Submit") 
    : (submitLabelProp || "Submit");

  const showSaveOption = initiator || draft || additionalDetails;
  const validPriorities = priorityOptions.map(p => p.value);
  const isPriorityValid = validPriorities.includes(priority);
  const effectivePriority = isPriorityValid ? priority : "17"; 

  useEffect(() => {
    if (!isPriorityValid) {
      onPriorityChange("17");
    }
  }, []); 
  const handleActionChange = (action) => {
    if (selectedAction === action) {
      setSelectedAction(null);
    } else {
      setSelectedAction(action);
    }
  };

  const handleCommonSubmit = () => {
    if (selectedAction === 'save') {
      onSave();
    } else if (selectedAction === 'submit') {
      onSubmit();
    } else if (selectedAction === 'delete') {
      if (onDelete) onDelete();
    }
  };
  const getPriorityConfig = (priorityValue) => {
    const configs = {
      "17": { borderColor: "#10b981", color: "#059669", glowColor: "rgba(16, 185, 129, 0.2)", iconBg: "#10b981", labelColor: "#059669", descColor: "#047857", dashedColor: "#d1f5d1" },
      "18": { borderColor: "#3b82f6", color: "#2563eb", glowColor: "rgba(59, 130, 246, 0.2)", iconBg: "#3b82f6", labelColor: "#2563eb", descColor: "#1e40af", dashedColor: "#dbeafe" },
      "19": { borderColor: "#f50b0bff", color: "#d93006ff", glowColor: "rgba(245, 11, 11, 0.2)", iconBg: "#f50b0bff", labelColor: "#d93706ff", descColor: "#920e0eff", dashedColor: "#fecdc7ff" },
    };
    return configs[priorityValue] || configs["17"];
  };

  const priConfig = getPriorityConfig(effectivePriority);
  const selectedPriorityLabel = priorityOptions.find((o) => o.value === effectivePriority)?.label || "Normal";

  const areInputsDisabled = selectedAction === 'delete';

  return (
    <div>
      <div
        style={{
          marginBottom: "20px",
          padding: "20px",
          border: "2px solid #FFC400",
          borderRadius: "12px",
          position: "relative",
          boxShadow: "0 4px 16px rgba(102, 126, 234, 0.15)",
          backgroundColor: "#fff",
        }}
      >
        {/* Header Badge */}
        <div
          style={{
            position: "absolute",
            top: "-12px",
            left: "20px",
            backgroundColor: "#FFC400",
            color: "#FFFFFF",
            padding: "6px 20px",
            borderRadius: "20px",
            fontSize: "11px",
            fontWeight: "700",
            letterSpacing: "1px",
            boxShadow: "0 2px 8px rgba(102, 126, 234, 0.3)",
          }}
        >
          Remarks & Actions
        </div>

        {/* Main Content Area */}
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "16px",
            marginTop: "20px",
            marginBottom: "16px",
            alignItems: "flex-start",
          }}
        >
          {/* Remarks Field */}
          <div style={{ flex: "1 1 300px", minWidth: "200px" }}>
            <TextField
              value={remarks}
              label={remarksLabel}
              onChange={(e) => onRemarksChange(e.target.value)}
              placeholder="Enter your remarks..."
              fullWidth
              multiline
              rows={2}
              variant="outlined"
              disabled={areInputsDisabled}
              sx={{
                "& .MuiOutlinedInput-root": {
                  padding: "12px",
                  minHeight: "70px", 
                  "& fieldset": { borderColor: "#d1d5db", borderWidth: "1.5px" },
                  "&:hover fieldset": { borderColor: areInputsDisabled ? "#d1d5db" : "#667eea" },
                  "&.Mui-focused fieldset": { borderColor: "#667eea !important", borderWidth: "2px" },
                },
                "& .MuiInputLabel-root": { color: "#667eea !important", fontWeight: "600", fontSize: "13px" },
                "& .MuiInputBase-input": { fontSize: "13px", lineHeight: "1.5" },
                opacity: areInputsDisabled ? 0.6 : 1,
              }}
            />
          </div>

          {/* Priority Card */}
          <div
            style={{
              flex: "0 0 240px",
              padding: "10px",
              borderRadius: "10px",
              border: `2px solid ${priConfig.borderColor}`,
              boxShadow: `0 4px 12px ${priConfig.glowColor}`,
              backgroundColor: "#f9fafb",
              cursor: areInputsDisabled ? "not-allowed" : "pointer",
              opacity: areInputsDisabled ? 0.6 : 1,
            }}
            onClick={() => !areInputsDisabled && setPriorityExpanded((prev) => !prev)}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: priorityExpanded ? "10px" : "0" }}>
              <div
                style={{
                  width: "32px",
                  height: "32px",
                  borderRadius: "8px",
                  border: `2px solid ${priConfig.borderColor}`,
                  backgroundColor: priConfig.iconBg,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <span style={{ color: "#FFFFFF", fontSize: "16px", fontWeight: "bold" }}>📶</span>
              </div>
              <div>
                <div style={{ fontSize: "15px", fontWeight: "700", color: priConfig.labelColor }}>
                  {priorityLabel}
                </div>
                <div style={{ fontSize: "11px", color: priConfig.descColor, marginTop: "2px" }}>
                  {selectedPriorityLabel}
                </div>
              </div>
            </div>

            {priorityExpanded && !areInputsDisabled && (
              <div style={{ paddingTop: "10px", borderTop: `1px dashed ${priConfig.dashedColor}` }} onClick={(e) => e.stopPropagation()}>
                <FormControl fullWidth variant="outlined" size="small">
                  <InputLabel id="priority-select-label" sx={{ fontSize: "11px", fontWeight: "700" }}>SELECT</InputLabel>
                  <MuiSelect
                    labelId="priority-select-label"
                    value={effectivePriority}
                    label="SELECT"
                    onChange={(e) => {
                      onPriorityChange(e.target.value);
                      setPriorityExpanded(false);
                    }}
                    sx={{ fontSize: "13px" }}
                  >
                    {priorityOptions.map((option) => (
                      <MenuItem key={option.value} value={option.value}>{option.label}</MenuItem>
                    ))}
                  </MuiSelect>
                </FormControl>
              </div>
            )}
          </div>

          {/* Action Cards - With tick on selection */}
          {showSaveOption && (
            <div
              style={{
                flex: "0 0 180px",
                cursor: "pointer",
                padding: "10px",
                borderRadius: "10px",
                border: selectedAction === "save" ? "2px solid #3b82f6" : "1.5px solid #e5e7eb",
                backgroundColor: selectedAction === "save" ? "#eff6ff" : "#fff",
                boxShadow: selectedAction === "save" ? "0 4px 12px rgba(59, 130, 246, 0.2)" : "0 2px 6px rgba(0, 0, 0, 0.05)",
                transition: "all 0.2s ease",
              }}
              onClick={() => handleActionChange("save")}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <div
                  style={{
                    width: "32px",
                    height: "32px",
                    borderRadius: "8px",
                    border: selectedAction === "save" ? "2px solid #3b82f6" : "2px solid #d1d5db",
                    backgroundColor: selectedAction === "save" ? "#3b82f6" : "transparent",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  {selectedAction === "save" && (
                    <span style={{ color: "#FFFFFF", fontSize: "20px", fontWeight: "bold" }}>✓</span>
                  )}
                </div>
                <div>
                  <div style={{ fontSize: "14px", fontWeight: "700", color: selectedAction === "save" ? "#2563eb" : "#6b7280" }}>
                    Save Draft
                  </div>
                  <div style={{ fontSize: "10px", color: selectedAction === "save" ? "#1e40af" : "#9ca3af", marginTop: "2px" }}>
                    Save progress
                  </div>
                </div>
              </div>
            </div>
          )}

          <div
            style={{
              flex: "0 0 180px",
              cursor: "pointer",
              padding: "10px",
              borderRadius: "10px",
              border: selectedAction === "submit" ? "2px solid #10b981" : "1.5px solid #e5e7eb",
              backgroundColor: selectedAction === "submit" ? "#ecfdf5" : "#fff",
              boxShadow: selectedAction === "submit" ? "0 4px 12px rgba(16, 185, 129, 0.2)" : "0 2px 6px rgba(0, 0, 0, 0.05)",
              transition: "all 0.2s ease",
            }}
            onClick={() => handleActionChange("submit")}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <div
                style={{
                  width: "32px",
                  height: "32px",
                  borderRadius: "8px",
                  border: selectedAction === "submit" ? "2px solid #10b981" : "2px solid #d1d5db",
                  backgroundColor: selectedAction === "submit" ? "#10b981" : "transparent",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                {selectedAction === "submit" && (
                  <span style={{ color: "#FFFFFF", fontSize: "20px", fontWeight: "bold" }}>✓</span>
                )}
              </div>
              <div>
                <div style={{ fontSize: "14px", fontWeight: "700", color: selectedAction === "submit" ? "#059669" : "#6b7280" }}>
                  {finalSubmitLabel}
                </div>
                <div style={{ fontSize: "10px", color: selectedAction === "submit" ? "#047857" : "#9ca3af", marginTop: "2px" }}>
                  Finalize Action
                </div>
              </div>
            </div>
          </div>

          <div
            style={{
              flex: "0 0 180px",
              cursor: "pointer",
              padding: "10px",
              borderRadius: "10px",
              border: selectedAction === "delete" ? "2px solid #ef4444" : "1.5px solid #e5e7eb",
              backgroundColor: selectedAction === "delete" ? "#fef2f2" : "#fff",
              boxShadow: selectedAction === "delete" ? "0 4px 12px rgba(239, 68, 68, 0.2)" : "0 2px 6px rgba(0, 0, 0, 0.05)",
              transition: "all 0.2s ease",
            }}
            onClick={() => handleActionChange("delete")}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <div
                style={{
                  width: "32px",
                  height: "32px",
                  borderRadius: "8px",
                  border: selectedAction === "delete" ? "2px solid #ef4444" : "2px solid #d1d5db",
                  backgroundColor: selectedAction === "delete" ? "#ef4444" : "transparent",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                {selectedAction === "delete" && (
                  <span style={{ color: "#FFFFFF", fontSize: "20px", fontWeight: "bold" }}>✓</span>
                )}
              </div>
              <div>
                <div style={{ fontSize: "14px", fontWeight: "700", color: selectedAction === "delete" ? "#dc2626" : "#6b7280" }}>
                  {deleteLabel}
                </div>
                <div style={{ fontSize: "10px", color: selectedAction === "delete" ? "#b91c1c" : "#9ca3af", marginTop: "2px" }}>
                  Permanently remove
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Confirm Button */}
        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            alignItems: "center",
            borderTop: "1px solid #e5e7eb",
            paddingTop: "14px",
            marginTop: "10px",
          }}
        >
          <SubmitButton
            onClick={handleCommonSubmit}
            disabled={loading || !selectedAction} 
            variant={
              selectedAction === "save" ? "primary" 
              : selectedAction === "delete" ? "error" 
              : "success"
            }
          >
            {selectedAction === "save"
              ? `Confirm Save`
              : selectedAction === "delete"
              ? `Confirm Delete`
              : selectedAction === "submit"
              ? `Confirm Submit`
              : "SELECT ACTION"}
          </SubmitButton>
        </div>
      </div>
    </div>
  );
};
RemarksAndActions.propTypes = { /* ... same as before ... */ };
RemarksAndActions.defaultProps = { /* ... same as before ... */ };

export default RemarksAndActions;