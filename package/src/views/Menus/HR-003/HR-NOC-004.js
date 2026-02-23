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
 * Provides an expandable interface for viewing and editing individual certificate templates.
 * Features conditional field rendering, local state management for edits, and
 * confirmation dialogs for saving changes.
 *
 * @component
 * @param {Object} props - The component props
 * @param {Object} props.templateData - The data object for the template (body, subject, referenceNo, etc.)
 * @param {number} props.index - The index of the template in the list
 * @param {boolean} props.isEditing - Whether this specific template is currently in edit mode
 * @param {Function} props.onEditRequest - Callback to trigger edit mode for this index
 * @param {Function} props.onUpdate - Callback to save changes (passed index and updated data)
 * @param {Function} props.onCancel - Callback to exit edit mode
 * @returns {React.ReactElement} The rendered Accordion component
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
   * @type {[Object, Function]} localData - Holds the draft changes while the user is editing
   */
  const [localData, setLocalData] = useState(templateData);

  /**
   * Effect to sync local state with parent data whenever edit mode is toggled
   * or the source data changes.
   */
  useEffect(() => {
    if (isEditing) {
      setLocalData(templateData);
    }
  }, [isEditing, templateData]);

  /**
   * @type {Object} gridRowStyle - CSS Grid configuration for the input fields layout
   */
  const gridRowStyle = {
    display: "grid",
    gridTemplateColumns: "repeat(4, 1fr)",
    gap: "12px",
    marginBottom: "12px",
  };

  /**
   * Updates a specific field within the local state object.
   * @param {string} field - The key in the template object to update
   * @param {any} value - The new value to set
   */
  const handleChange = (field, value) => {
    setLocalData((prev) => ({ ...prev, [field]: value }));
  };

  /**
   * Handles the "Finish & Save" action.
   * Displays a SweetAlert2 confirmation dialog before invoking the update callback.
   * @param {React.MouseEvent} e - The click event object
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

  /** @type {boolean} Check if Reference Number exists in the data provided by API */
  const hasReferenceNo =
    templateData.referenceNo !== undefined &&
    templateData.referenceNo !== null &&
    templateData.referenceNo !== "";

  /** @type {boolean} Check if Subject exists in the data provided by API */
  const hasSubject =
    templateData.subject !== undefined &&
    templateData.subject !== null &&
    templateData.subject !== "";

  /**
   * @type {Object} styles - Internal styles for the accordion container, header, and body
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
      {/* Header Section */}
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

      {/* Editable Body Section */}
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

        {/* Template Content Editor */}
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
