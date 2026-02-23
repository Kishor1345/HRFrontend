/**
 * @fileoverview Compact Enhanced RemarksAndActions component for forms.
 * Features stunning priority visualization with badge selection and integrated delete functionality.
 * @module RemarksAndActions
 * @author Rakshana
 * @date 12/06/2025
 * @since 1.0.0
 */

import React, { useState } from "react";
import TextField from "@mui/material/TextField";
import PropTypes from "prop-types";
import Chip from "@mui/material/Chip";
import {
  SaveButton,
  SubmitButton,
  DeleteButton,
  CancelButton,
} from "src/components/ui/Button.js";
import FlagIcon from "@mui/icons-material/Flag";
import NotesIcon from "@mui/icons-material/Notes";
import SignalCellularAltIcon from "@mui/icons-material/SignalCellularAlt";
import Swal from "sweetalert2";
import Cookies from "js-cookie";
import {
  encryptPayloadForGo,
  decryptData,
} from "src/components/Encryption/EncryptionKey";
import { useNavigate } from "react-router";
import { HostName } from "src/assets/host/Host";

/**
 * Compact enhanced component with stunning visual design, badge selection, and delete functionality.
 */
const RemarksAndActions = ({
  remarks,
  onRemarksChange,
  priority,
  onPriorityChange,
  onSave,
  onSubmit,
  isSavedSuccessfully,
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
  taskId, // Pass task ID for delete functionality
  processId,
  onDeleteSuccess, // Callback after successful deletion
  showHandle = false,
}) => {
  const [isDeleting, setIsDeleting] = useState(false);
  const [remarksError, setRemarksError] = useState(false);
  const [touched, setTouched] = useState(false);

  const finalSubmitLabel = additionalDetails
    ? submitLabelProp || "Re-Submit"
    : submitLabelProp || "Submit";

  const showDeleteButton = draft && taskId;
  const validPriorities = priorityOptions.map((p) => p.value);
  const isPriorityValid = validPriorities.includes(priority);
  const effectivePriority = isPriorityValid ? priority : "17";

  React.useEffect(() => {
    if (!isPriorityValid) {
      onPriorityChange("17");
    }
  }, []);

  /**
   * Validate remarks field
   * @returns {boolean} - True if valid, false otherwise
   */
  const validateRemarks = () => {
    setTouched(true);
    const isValid = remarks && remarks.trim() !== "";
    setRemarksError(!isValid);
    return isValid;
  };

  /**
   * Handle submit with validation
   */
  const handleSubmit = () => {
    if (!validateRemarks()) {
      Swal.fire({
        icon: "warning",
        title: "Remarks Required",
        text: "Please enter your remarks before submitting",
        confirmButtonColor: "#ED553B",
        timer: 2000,
        showConfirmButton: true,
      });
      return;
    }

    // Call the original onSubmit prop
    onSubmit();
  };

  /**
   * Handle save as draft (optional validation - can save without remarks)
   */
  const handleSave = () => {
    // For draft, remarks are optional
    onSave();
  };

  /**
   * Handle remarks blur for validation
   */
  const handleRemarksBlur = () => {
    if (touched) {
      validateRemarks();
    }
  };

  /**
   * Handle remarks change
   */
  const handleRemarksChange = (e) => {
    onRemarksChange(e.target.value);
    if (touched) {
      setRemarksError(!e.target.value.trim());
    }
  };

  /**
   * Integrated Delete Functionality
   */
  const navigate = useNavigate();

  const handleDelete = async () => {
    const confirmResult = await Swal.fire({
      title: "Are you sure?",
      text: "Do you want to delete the task? This action cannot be undone.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#ED553B",
      cancelButtonColor: "#6c757d",
      confirmButtonText: "Yes, Delete",
      cancelButtonText: "No, Cancel",
    });

    if (!confirmResult.isConfirmed) return;

    try {
      setIsDeleting(true);

      const jwtToken = Cookies.get("HRToken");
      const sessionId = Cookies.get("session_id");

      if (!jwtToken) throw new Error("Authentication token missing.");
      if (!sessionId) throw new Error("Session ID missing.");
      if (!taskId)
        throw new Error("Task ID is missing. Cannot delete the request.");

      const rawPayload = {
        token: "HRFGVJISOVp1fncC",
        P_id: sessionId,
        process_id: processId,
        task_id: taskId,
      };

      console.log("Delete Payload:", rawPayload);
      const encryptedPayload = await encryptPayloadForGo(rawPayload);
      const response = await fetch(`${HostName}/nocstatusdelete`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ Data: encryptedPayload }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error("Delete API Error Response:", errorText);
        let errorMsg = `Failed to delete the request. Server status: ${response.status}`;
        try {
          const errorJson = JSON.parse(errorText);
          errorMsg = errorJson.message || errorJson.error || errorText;
        } catch {}
        throw new Error(errorMsg);
      }

      const responseData = await response.json();
      console.log("Delete API Success Response:", responseData);

      await Swal.fire({
        title: "Deleted!",
        text: "The request has been successfully deleted. Redirecting to Inbox...",
        icon: "success",
        timer: 1000,
        showConfirmButton: false,
      });

      if (onDeleteSuccess) {
        onDeleteSuccess();
      }
    } catch (err) {
      console.error("Delete API Error:", err);
      Swal.fire({
        title: "Error",
        text: err.message || "Failed to delete the task. Please try again.",
        icon: "error",
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCancel = () => {
    navigate("/HR-INB-001");
  };

  const getPriorityBadgeConfig = (priorityValue) => {
    const configs = {
      17: {
        gradient: "linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)",
        glowGradient:
          "linear-gradient(135deg, rgba(59, 130, 246, 0.15) 0%, rgba(37, 99, 235, 0.08) 100%)",
        borderColor: "#3b82f6",
        color: "#1e40af",
        glowColor: "rgba(59, 130, 246, 0.3)",
        label: "Normal Priority",
        description: "Standard processing time",
      },
      18: {
        gradient: "linear-gradient(135deg, #f97316 0%, #ea580c 100%)",
        glowGradient:
          "linear-gradient(135deg, rgba(249, 115, 22, 0.15) 0%, rgba(234, 88, 12, 0.08) 100%)",
        borderColor: "#f97316",
        color: "#f34f18ff",
        glowColor: "rgba(249, 115, 22, 0.3)",
        label: "High Priority",
        description: "Urgent attention required",
      },
      19: {
        gradient: "linear-gradient(135deg, #ef4444 0%, #dc2626 100%)",
        glowGradient:
          "linear-gradient(135deg, rgba(239, 68, 68, 0.15) 0%, rgba(220, 38, 38, 0.08) 100%)",
        borderColor: "#ef4444",
        color: "#e00d0dff",
        glowColor: "rgba(239, 68, 68, 0.3)",
        label: "Critical Priority",
        description: "Immediate action needed",
      },
    };

    return configs[priorityValue] || configs["17"];
  };

  const badgeConfig = getPriorityBadgeConfig(effectivePriority);

  const sectionStyle = {
    padding: "20px",
    background: "linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)",
    borderRadius: "16px",
    border: "1px solid #e5e7eb",
    boxShadow: "0 8px 24px rgba(0, 0, 0, 0.06)",
  };

  const fieldContainerStyle = {
    display: "grid",
    gridTemplateColumns: "2fr 1fr",
    gap: "20px",
    marginBottom: "20px",
    alignItems: "start",
  };

  const labelStyle = {
    display: "flex",
    alignItems: "center",
    gap: "6px",
    fontSize: "11px",
    fontWeight: "700",
    color: "#475569",
    marginBottom: "8px",
    textTransform: "uppercase",
    letterSpacing: "0.8px",
  };

  const badgeGroupStyle = {
    display: "flex",
    gap: "10px",
    flexWrap: "wrap",
  };

  const getBadgeStyle = (priorityVal) => {
    const config = getPriorityBadgeConfig(priorityVal);
    const isSelected = effectivePriority === priorityVal;

    return {
      height: "36px",
      fontSize: "13px",
      fontWeight: isSelected ? "700" : "600",
      borderRadius: "10px",
      border: isSelected
        ? `2px solid ${config.borderColor}`
        : "1.5px solid #e5e7eb",
      background: isSelected ? config.gradient : "#fff",
      color: isSelected ? "#fff" : config.color,
      boxShadow: isSelected
        ? `0 4px 12px ${config.glowColor}`
        : "0 1px 3px rgba(0, 0, 0, 0.08)",
      transition: "all 0.3s ease",
      cursor: "pointer",
      "&:hover": {
        transform: "translateY(-1px)",
        boxShadow: `0 4px 12px ${config.glowColor}`,
        background: isSelected ? config.gradient : config.glowGradient,
      },
      "& .MuiChip-label": {
        color: isSelected ? "#fff" : config.color,
      },
      "& .MuiChip-icon": {
        color: isSelected ? "#fff" : config.color,
      },
    };
  };

  const priorityShowcaseStyle = {
    marginTop: "10px",
    padding: "14px",
    background: badgeConfig.glowGradient,
    borderRadius: "12px",
    border: `2px solid ${badgeConfig.borderColor}`,
    boxShadow: `0 4px 12px ${badgeConfig.glowColor}`,
    transition: "all 0.3s ease",
  };

  const priorityHeaderStyle = {
    display: "flex",
    alignItems: "center",
    gap: "10px",
  };

  const priorityIconBoxStyle = {
    width: "32px",
    height: "32px",
    borderRadius: "8px",
    background: badgeConfig.gradient,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    boxShadow: `0 4px 10px ${badgeConfig.glowColor}`,
    flexShrink: 0,
  };

  const priorityTextContainerStyle = {
    display: "flex",
    flexDirection: "column",
    gap: "2px",
  };

  const priorityLabelMainStyle = {
    fontSize: "15px",
    fontWeight: "800",
    color: badgeConfig.color,
    letterSpacing: "0.3px",
    lineHeight: "1.2",
  };

  const priorityDescriptionStyle = {
    fontSize: "11px",
    fontWeight: "500",
    color: badgeConfig.color,
    opacity: 0.7,
    marginTop: "4px",
  };

  const buttonContainerStyle = {
    display: "flex",
    gap: "12px",
    marginTop: "20px",
    justifyContent: "flex-end",
    paddingTop: "16px",
    borderTop: "1px solid #f1f5f9",
  };

  const buttonEnhancedStyle = {
    minWidth: "120px",
    height: "44px",
    borderRadius: "10px",
    fontWeight: "700",
    fontSize: "14px",
    textTransform: "none",
    boxShadow: "0 4px 12px rgba(0, 0, 0, 0.12)",
    transition: "all 0.3s ease",
    "&:hover": {
      transform: "translateY(-2px)",
      boxShadow: "0 6px 16px rgba(0, 0, 0, 0.18)",
    },
  };

  return (
    <div style={sectionStyle}>
      <div style={fieldContainerStyle}>
        {/* Remarks Field - Left */}
        <div>
          <div style={labelStyle}>
            <NotesIcon sx={{ fontSize: 16, color: "#64748b" }} />
            {remarksLabel}{" "}
            <span style={{ color: "#d32f2f", marginLeft: "4px" }}>*</span>
          </div>
          <TextField
            placeholder="Enter your remarks"
            name="remarks"
            value={remarks}
            onChange={handleRemarksChange}
            onBlur={handleRemarksBlur}
            variant="outlined"
            fullWidth
            multiline
            rows={5}
            required
            error={remarksError}
            helperText={remarksError ? "Remarks is required" : ""}
            sx={{
              "& .MuiOutlinedInput-root": {
                borderRadius: "12px",
                backgroundColor: "#fff",
                boxShadow: "0 2px 6px rgba(0, 0, 0, 0.04)",
                border: remarksError
                  ? "1.5px solid #d32f2f"
                  : "1.5px solid #e5e7eb",
                transition: "all 0.3s ease",
                "&:hover": {
                  borderColor: remarksError ? "#d32f2f" : "#cbd5e1",
                  transform: "translateY(-1px)",
                },
                "&.Mui-focused": {
                  borderColor: remarksError ? "#d32f2f" : "#6366f1",
                  boxShadow: remarksError
                    ? "0 0 0 3px rgba(211, 47, 47, 0.1)"
                    : "0 0 0 3px rgba(99, 102, 241, 0.1)",
                },
              },
              "& .MuiInputBase-input": {
                fontSize: "14px",
                lineHeight: "1.5",
              },
            }}
          />
        </div>

        {/* Priority Section - Right */}
        <div>
          <div style={labelStyle}>
            <SignalCellularAltIcon sx={{ fontSize: 16, color: "#64748b" }} />
            {priorityLabel}
          </div>

          <div style={badgeGroupStyle}>
            {priorityOptions.map((option) => (
              <Chip
                key={option.value}
                label={option.label}
                icon={<FlagIcon sx={{ fontSize: 16 }} />}
                onClick={() => onPriorityChange(option.value)}
                sx={getBadgeStyle(option.value)}
              />
            ))}
          </div>

          <div style={priorityShowcaseStyle}>
            <div style={priorityHeaderStyle}>
              <div style={priorityIconBoxStyle}>
                <FlagIcon sx={{ fontSize: 18, color: "#fff" }} />
              </div>
              <div style={priorityTextContainerStyle}>
                <div style={priorityLabelMainStyle}>{badgeConfig.label}</div>
                <div style={priorityDescriptionStyle}>
                  {badgeConfig.description}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div style={buttonContainerStyle}>
        {(initiator || draft || additionalDetails) && (
          <SaveButton
            variant="primary"
            styleType="gradient"
            onClick={handleSave}
            disabled={loading}
            sx={buttonEnhancedStyle}
          >
            {saveLabel}
          </SaveButton>
        )}

        <SubmitButton
          type="button"
          variant={additionalDetails ? "primary" : "success"}
          styleType="filled"
          onClick={handleSubmit}
          disabled={loading}
          sx={buttonEnhancedStyle}
        >
          {finalSubmitLabel}
        </SubmitButton>

        {showDeleteButton && (
          <DeleteButton
            onClick={handleDelete}
            variant="error"
            styleType="filled"
            disabled={loading || isDeleting}
            sx={buttonEnhancedStyle}
          >
            {isDeleting ? "Deleting..." : deleteLabel}
          </DeleteButton>
        )}

        {showHandle && (
          <CancelButton onClick={handleCancel}>Cancel</CancelButton>
        )}
      </div>
    </div>
  );
};

RemarksAndActions.propTypes = {
  remarks: PropTypes.string.isRequired,
  onRemarksChange: PropTypes.func.isRequired,
  priority: PropTypes.oneOf(["17", "18", "19"]),
  onPriorityChange: PropTypes.func.isRequired,
  onSave: PropTypes.func.isRequired,
  onSubmit: PropTypes.func.isRequired,
  isSavedSuccessfully: PropTypes.bool.isRequired,
  loading: PropTypes.bool.isRequired,
  remarksLabel: PropTypes.string,
  priorityLabel: PropTypes.string,
  saveLabel: PropTypes.string,
  submitLabel: PropTypes.string,
  deleteLabel: PropTypes.string,
  priorityOptions: PropTypes.arrayOf(
    PropTypes.shape({
      value: PropTypes.string.isRequired,
      label: PropTypes.string.isRequired,
    }),
  ),
  initiator: PropTypes.bool,
  draft: PropTypes.bool,
  additionalDetails: PropTypes.bool,
  taskId: PropTypes.oneOfType([PropTypes.string, PropTypes.number]), // For delete functionality
  processId: PropTypes.number, // For delete functionality
  onDeleteSuccess: PropTypes.func, // Callback after successful deletion
  HostName: PropTypes.string, // API host for delete endpoint
};

RemarksAndActions.defaultProps = {
  priority: "17",
  initiator: false,
  draft: false,
  additionalDetails: false,
  submitLabel: "Submit",
  processId: 3,
  HostName,
};

export default RemarksAndActions;
