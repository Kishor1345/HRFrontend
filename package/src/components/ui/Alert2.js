/**
 * @fileoverview FeedbackAlert component for displaying temporary feedback messages
 * using MUI Snackbar and Alert components.
 *
 * Supports multiple severity levels: success, error, warning, and info.
 * Appears as a slide-up alert from the bottom center of the screen
 * and automatically hides after a configurable duration.
 *
 * @module src/components/ui/FeedbackAlert
 * @Author Rakshana
 * @date 12/09/2025
 * @since 1.0.0
 */

import React from "react";
import Snackbar from "@mui/material/Snackbar";
import Alert from "@mui/material/Alert";
import Slide from "@mui/material/Slide";

/**
 * Slide transition for Snackbar animation
 *
 * @param {Object} props - Transition props from MUI Snackbar
 * @returns {JSX.Element}
 */
function SlideTransition(props) {
  return <Slide {...props} direction="up" />;
}

/**
 * FeedbackAlert component
 *
 * Displays a dismissible Snackbar alert with a slide-up transition.
 *
 * @param {Object} props
 * @param {boolean} props.open - Controls whether the alert is visible
 * @param {Function} props.onClose - Callback fired when the alert is closed
 * @param {'success' | 'error' | 'warning' | 'info'} [props.severity='info'] - Alert severity type
 * @param {string} props.message - Message to display inside the alert
 * @param {number} [props.autoHideDuration=4000] - Auto hide duration in milliseconds
 *
 * @returns {JSX.Element}
 */
const FeedbackAlert = ({
  open,
  onClose,
  severity = "info",
  message,
  autoHideDuration = 4000,
}) => {
  return (
    <Snackbar
      open={open}
      autoHideDuration={autoHideDuration}
      onClose={onClose}
      TransitionComponent={SlideTransition}
      anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
    >
      <Alert
        onClose={onClose}
        severity={severity}
        variant="filled"
        sx={{ width: "100%", boxShadow: 3 }}
      >
        {message}
      </Alert>
    </Snackbar>
  );
};

export default FeedbackAlert;
