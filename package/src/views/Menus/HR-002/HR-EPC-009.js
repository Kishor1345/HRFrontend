/**
 * @file DocumentsDetails.js
 * @description
 * Main container component for document details page, integrating DocumentsGrid with responsive layout, section headers, and save functionality.
 * Handles cookie retrieval for API payload, responsive viewport detection, and submit state management.
 * Updated: Integrated SaveButton positioning to align with table width and added dynamic disabling.
 * @module DocumentsDetails
 * @author Rakshana
 * @date 06/12/2025
 * @since 1.0.0
 */

import React, { useState, useEffect, useRef } from "react";
import {
  Box,
  Container,
  Typography,
  Fade,
  alpha,
  useTheme,
} from "@mui/material";
import { User } from "lucide-react";
import DocumentsGrid from "src/components/Process/DocumentsGrid"; // Ensure path matches your project structure
import { SaveButton } from "src/components/ui/Button.js";

/**
 * Helper function to retrieve a cookie value by name.
 * @param {string} name - The name of the cookie to retrieve.
 * @returns {string|null} The cookie value if found, otherwise null.
 */
const getCookie = (name) => {
  if (typeof document === "undefined") return null;
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) return parts.pop().split(";").shift();
  return null;
};

/**
 * Custom hook for detecting responsive viewport breakpoints.
 * @returns {Object} Responsive state with breakpoint flags and window dimensions.
 */
const useResponsive = () => {
  const [windowSize, setWindowSize] = useState({
    width: typeof window !== "undefined" ? window.innerWidth : 1200,
    height: typeof window !== "undefined" ? window.innerHeight : 800,
  });

  useEffect(() => {
    const handleResize = () => {
      setWindowSize({ width: window.innerWidth, height: window.innerHeight });
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return {
    isMobile: windowSize.width <= 768,
    isTablet: windowSize.width <= 1024 && windowSize.width > 768,
    isDesktop: windowSize.width > 1024,
    width: windowSize.width,
  };
};

/**
 * Main DocumentsDetails component for rendering the document management page.
 * @component
 * @param {boolean} [isMobile] - Mobile breakpoint from parent (optional, falls back to hook).
 * @param {boolean} [isTablet] - Tablet breakpoint from parent (optional).
 * @param {boolean} [isDesktop] - Desktop breakpoint from parent (optional).
 * @param {string} color - Primary color for styling gradients and accents.
 * @returns {JSX.Element} Container with section header, documents grid, and save button.
 */
const DocumentsDetails = ({
  isMobile: parentIsMobile,
  isTablet: parentIsTablet,
  isDesktop: parentIsDesktop,
  color,
  taskId,
}) => {
  const theme = useTheme();
  const responsive = useResponsive();
  const containerRef = useRef(null);
  const [isMounted, setIsMounted] = useState(false);
  const [submitProps, setSubmitProps] = useState({
    disabled: true,
    onClick: () => {},
    isSubmitting: false,
    pendingCount: 0,
  });

  const isMobile =
    parentIsMobile !== undefined ? parentIsMobile : responsive.isMobile;
  useEffect(() => {
    setIsMounted(true);
    return () => setIsMounted(false);
  }, []);

  const pId = getCookie("session_id");
  const uploadedBy = getCookie("EmpId");

  const API_PAYLOAD = {
    token: "HRFGVJISOVp1fncC",
    P_id: pId,
    ProcessId: 2,
    CurrentActivity: 1,
    TaskId: taskId,
    uploadedBy: uploadedBy,
    remarks: "Uploaded by HR",
    Category: "ongoing",
  };

  /**
   * SectionHeader sub-component for rendering styled section titles with icons.
   * @component
   * @param {React.Component} icon - Icon component to display (e.g., User).
   * @param {string} title - Section title.
   * @param {string} color - Color for gradient and shadow.
   * @param {string} gradient - Gradient string for background.
   * @param {string} [subtitle] - Optional subtitle text.
   * @returns {JSX.Element} Styled header with icon, title, and underline.
   */
  const SectionHeader = ({ icon: Icon, title, color, gradient, subtitle }) => (
    <Box sx={{ mb: isMobile ? 2 : 3 }}>
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          gap: isMobile ? 1.25 : 2,
          mb: isMobile ? 0.75 : 1.25,
        }}
      >
        <Box
          sx={{
            p: isMobile ? 1.25 : 1.75,
            borderRadius: isMobile ? 1.5 : 2.5,
            background: gradient,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: `0 8px 24px ${alpha(color, 0.18)}`,
          }}
        >
          <Icon size={isMobile ? 16 : 22} color="#fff" strokeWidth={2.5} />
        </Box>

        <Box>
          <Typography
            variant={isMobile ? "h6" : "h5"}
            fontWeight={800}
            sx={{
              color: "#0f172a",
              letterSpacing: "-0.02em",
              background: gradient,
              backgroundClip: "text",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}
          >
            {title}
          </Typography>
          {subtitle && (
            <Typography
              variant={isMobile ? "caption" : "body2"}
              sx={{ color: "#64748b", fontWeight: 500, mt: 0.25 }}
            >
              {subtitle}
            </Typography>
          )}
        </Box>
      </Box>

      <Box
        sx={{
          height: 3,
          borderRadius: 2,
          background: gradient,
          opacity: 0.32,
        }}
      />
    </Box>
  );

  if (!isMounted) {
    return null;
  }

  return (
    <Box
      ref={containerRef}
      sx={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        py: { xs: 1, sm: 2 },
        px: { xs: 1, sm: 2, md: 3 },
      }}
    >
      <Container
        maxWidth={false}
        sx={{
          maxWidth: isMobile ? "100%" : "1600px",
          display: "flex",
          flexDirection: "column",
          height: "auto",
          boxSizing: "border-box",
          px: { xs: 0, sm: 1, md: 2 },
          mt: 0,
        }}
      >
        <SectionHeader
          icon={User}
          title="Document Details"
          color={color}
          gradient={color}
        />

        {/* Documents Grid - Payload passed here */}
        <Fade in={true} timeout={600}>
          <Box>
            <DocumentsGrid
              color={color}
              apiPayload={API_PAYLOAD}
              onSubmitStateChange={setSubmitProps}
            />
          </Box>
        </Fade>

        <Box
          sx={{
            mt: 4,
            display: "flex",
            justifyContent: "flex-end",
            gap: 2,
            flexDirection: "row",
            paddingTop: "45px",
          }}
        >
          <SaveButton
            onClick={submitProps.onClick}
            disabled={submitProps.disabled}
          >
            {submitProps.isSubmitting ? "Uploading..." : `Save`}
          </SaveButton>
        </Box>
      </Container>
    </Box>
  );
};

export default DocumentsDetails;
