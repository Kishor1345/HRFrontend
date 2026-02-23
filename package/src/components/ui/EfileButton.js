/**
 * @fileoverview EfileButton component for triggering E-File actions.
 *
 * Renders a styled button with hover animation, gradient background,
 * and an icon for visual indication.
 *
 * @module src/components/ui/EfileButton
 * @date 12/09/2025
 * @Author Susmitha
 * @since 1.0.0
 */

import React, { useState } from "react";
import { Box } from "@mui/material";
import { AccountCircle as SendIcon } from "@mui/icons-material";

/**
 * EfileButton component
 *
 * Displays an interactive E-File button with hover effects
 * and smooth transitions using MUI styling.
 *
 * @returns {JSX.Element}
 */
const EfileButton = () => {
  const [efileHovered, setEfileHovered] = useState(false);

  return (
    <Box
      component="button"
      onMouseEnter={() => setEfileHovered(true)}
      onMouseLeave={() => setEfileHovered(false)}
      sx={{
        display: "flex",
        alignItems: "center",
        gap: "8px",
        borderRadius: "12px",
        padding: "10px 20px",
        fontSize: "14px",
        fontWeight: "600",
        background: efileHovered
          ? "linear-gradient(135deg, #2563eb 0%, #3b82f6 100%)"
          : "#2563eb",
        color: "#ffffff",
        border: "none",
        boxShadow: "0 1px 3px rgba(37, 99, 235, 0.3)",
        transition: "all 0.2s ease",
        cursor: "pointer",
        "&:hover": {
          transform: "translateY(-2px)",
          boxShadow: "0 4px 12px rgba(37, 99, 235, 0.4)",
        },
        "&:active": {
          transform: "translateY(0)",
        },
      }}
    >
      <SendIcon sx={{ fontSize: "18px" }} />
      E-File
    </Box>
  );
};

export default EfileButton;
