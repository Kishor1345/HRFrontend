/**
 * @fileoverview Certificate Details component for NOC form
 * Handles certificate type selection and conditional fields
 * for NOC related to employee visits.
 * @module NOC
 * @author Rakshana
 * @date 06/12/2025
 * @since 1.0.0
 * @version 1.0.0
 */

import React, { useState, useEffect } from "react";
import { Grid, TextField, Box, Typography } from "@mui/material";
import Swal from "sweetalert2";
import TextEdit from "src/views/Menus/HR-003/HR-NOC-006";
import DatePickerField from "src/components/ui/Date";

/**
 * TemplateAccordion Component
 *
 * An accordion-style UI component used for viewing and editing specific certificate templates.
 * It manages local state for real-time editing and utilizes SweetAlert2 for save confirmation.
 *
 * @component
 * @param {Object} props - The component props
 * @param {Object} props.templateData - The initial template data object containing title, body, subject, referenceNo, etc.
 * @param {number} props.index - The unique index/identifier of the template within the list.
 * @param {boolean} props.isEditing - Flag indicating if this specific accordion is currently in edit mode.
 * @param {Function} props.onEditRequest - Callback triggered to request switching this accordion to edit mode.
 * @param {Function} props.onUpdate - Callback triggered to save the updated template data to the parent state.
 * @param {Function} props.onCancel - Callback triggered to exit edit mode without saving.
 * @returns {React.ReactElement} The rendered TemplateAccordion component.
 */
const TemplateAccordion = ({
  templateData,
  index,
  isEditing,
  onEditRequest,
  onUpdate,
  onCancel,
}) => {
  /**
   * Local state to track changes to the template before final submission
   * @type {[Object, Function]}
   */
  const [localData, setLocalData] = useState(templateData);

  /**
   * Effect hook to synchronize local state with templateData when entering edit mode.
   */
  useEffect(() => {
    if (isEditing) {
      setLocalData(templateData);
    }
  }, [isEditing, templateData]);

  /**
   * Inline style configuration for the input field grid layout
   * @constant {Object}
   */
  const gridRowStyle = {
    display: "grid",
    gridTemplateColumns: "repeat(4, 1fr)",
    gap: "12px",
    marginBottom: "12px",
  };

  /**
   * Handles local state changes for any specific template field.
   * @param {string} field - The key of the data field to update.
   * @param {any} value - The new value for the specified field.
   */
  const handleChange = (field, value) => {
    setLocalData((prev) => ({ ...prev, [field]: value }));
  };

  /**
   * Validates and confirms the save action via a SweetAlert popup.
   * If confirmed, it executes the onUpdate and onCancel callbacks.
   * @param {React.MouseEvent} e - The click event object.
   * @async
   */
  const handleFinishEditing = async (e) => {
    e.stopPropagation();

    const result = await Swal.fire({
      title: "Save Changes?",
      text: "Update this template with your edits?",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Yes, Save",
      confirmButtonColor: "#3F51B5",
    });

    if (result.isConfirmed) {
      onUpdate(index, localData);
      onCancel();
    }
  };

  /** @constant {boolean} - Determines if the Reference No field should be rendered based on API availability */
  const hasReferenceNo =
    templateData.referenceNo !== undefined &&
    templateData.referenceNo !== null &&
    templateData.referenceNo !== "";

  /** @constant {boolean} - Determines if the Subject field should be rendered based on API availability */
  const hasSubject =
    templateData.subject !== undefined &&
    templateData.subject !== null &&
    templateData.subject !== "";

  /**
   * Dynamic CSS styles for the accordion container and its sections
   * @constant {Object}
   */
  const styles = {
    container: {
      border: "1px solid #E5E7EB",
      borderRadius: "8px",
      marginBottom: "12px",
      backgroundColor: "#fff",
      overflow: "hidden",
      boxShadow: isEditing ? "0 4px 12px rgba(0,0,0,0.1)" : "none",
    },
    header: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      padding: "12px 20px",
      backgroundColor: isEditing ? "#F0F4FF" : "#F9FAFB",
      cursor: "pointer",
    },
    body: {
      padding: "20px",
      display: isEditing ? "block" : "none",
      borderTop: "1px solid #E5E7EB",
    },
  };

  return (
    <div style={styles.container}>
      {/* Accordion Toggle Header */}
      <div
        style={styles.header}
        onClick={() => !isEditing && onEditRequest(index)}
      >
        <Typography sx={{ fontWeight: 600, fontSize: "14px" }}>
          {templateData.title || `Template ${index + 1}`}
          <span
            style={{
              marginLeft: "10px",
              color: "#666",
              fontWeight: 400,
              fontSize: "12px",
            }}
          >
            {isEditing ? "(Editing Now)" : "(Click to Edit)"}
          </span>
        </Typography>

        {isEditing ? (
          <Box>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onCancel();
              }}
              style={{
                marginRight: "8px",
                padding: "5px 12px",
                borderRadius: "4px",
                border: "1px solid #ccc",
                cursor: "pointer",
              }}
            >
              Cancel
            </button>
            <button
              onClick={handleFinishEditing}
              style={{
                padding: "6px 15px",
                backgroundColor: "#10B981",
                color: "#fff",
                border: "none",
                borderRadius: "4px",
                cursor: "pointer",
                fontWeight: 600,
              }}
            >
              Finish & Save
            </button>
          </Box>
        ) : (
          <button
            style={{
              padding: "6px 12px",
              backgroundColor: "#2e3c8fff",
              color: "#fff",
              border: "none",
              borderRadius: "4px",
              cursor: "pointer",
            }}
          >
            Edit Content
          </button>
        )}
      </div>

      {/* Accordion Expanded Body */}
      <div style={styles.body}>
        <div style={gridRowStyle}>
          {/* Only show Reference No if data exists from API */}
          {hasReferenceNo && (
            <Grid item xs={12} md={4}>
              <TextField
                label="Reference No"
                value={localData.referenceNo || ""}
                onChange={(e) => handleChange("referenceNo", e.target.value)}
                fullWidth
                size="small"
              />
            </Grid>
          )}

          <Grid item xs={12} md={4}>
            <DatePickerField
              label="Date"
              type="date"
              value={localData.referenceDate || ""}
              onChange={(e) => handleChange("referenceDate", e.target.value)}
              fullWidth
              size="small"
              InputLabelProps={{ shrink: true }}
            />
          </Grid>

          {/* Only show Subject if data exists from API */}
          {hasSubject && (
            <Grid item xs={12} md={4}>
              <TextField
                label="Subject"
                value={localData.subject || ""}
                onChange={(e) => handleChange("subject", e.target.value)}
                fullWidth
                size="small"
              />
            </Grid>
          )}
        </div>

        {/* Template Body Editor */}
        <Box sx={{ mt: 2 }}>
          <Typography
            variant="caption"
            sx={{ fontWeight: 700, mb: 1, display: "block" }}
          >
            TEMPLATE CONTENT (Changes here will be saved to the PDF)
          </Typography>
          <TextEdit
            value={localData.body || ""}
            onChange={(val) => handleChange("body", val)}
          />
        </Box>
      </div>
    </div>
  );
};

export default TemplateAccordion;
