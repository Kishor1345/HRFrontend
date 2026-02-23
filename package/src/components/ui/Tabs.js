/**
 * @fileoverview TabsCardComponent for displaying tab-based content
 * inside a styled card layout using MUI components.
 *
 * Supports responsive behavior, optional animations,
 * custom accent color, and configurable elevation.
 *
 * @module src/components/ui/TabsCardComponent
 * @date 24/09/2025
 * @since 1.0.0
 */

import React from "react";
import {
  Box,
  Paper,
  Tabs,
  Tab,
  useTheme,
  useMediaQuery,
  Fade,
  Grow,
} from "@mui/material";

/**
 * TabsCardComponent
 *
 * Renders a card-style tab layout with animated tab content.
 * Adapts automatically for mobile screens and supports
 * optional fade/grow animations.
 *
 * @param {Object} props
 * @param {Array} props.tabs - List of tab configurations
 * @param {number} props.activeTab - Index of the currently active tab
 * @param {Function} props.onTabChange - Callback triggered on tab change
 * @param {string} [props.color='#388e3c'] - Accent color for tabs and indicator
 * @param {boolean} [props.animation=true] - Enables content animation
 * @param {number} [props.elevation=1] - Paper elevation level
 *
 * @returns {JSX.Element}
 */
const TabsCardComponent = ({
  tabs = [],
  activeTab = 0,
  onTabChange,
  color = "#388e3c",
  animation = true,
  elevation = 1,
}) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

  /**
   * Styles configuration for tabs card layout
   */
  const tabStyles = {
    root: {
      borderRadius: 2,
      overflow: "hidden",
      background: "linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)",
      boxShadow: "0 4px 20px rgba(0, 0, 0, 0.08)",
      border: `1px solid ${color}15`,
      marginBottom: 3,
    },
    tabs: {
      "& .MuiTabs-indicator": {
        backgroundColor: color,
        height: 3,
        borderRadius: "2px 2px 0 0",
      },
      "& .MuiTab-root": {
        textTransform: "none",
        fontWeight: 600,
        fontSize: isMobile ? "0.8rem" : "0.9rem",
        minWidth: "auto",
        padding: isMobile ? "12px 16px" : "16px 24px",
        color: theme.palette.text.secondary,
        transition: "all 0.3s ease",
        "&:hover": {
          color: color,
          backgroundColor: `${color}08`,
        },
        "&.Mui-selected": {
          color: color,
          fontWeight: 700,
        },
      },
    },
    content: {
      padding: isMobile ? 2 : 3,
      minHeight: 200,
      position: "relative",
      "&::before": {
        content: '""',
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        height: 2,
        background: `linear-gradient(90deg, ${color}20, ${color}40, ${color}20)`,
      },
    },
  };

  /**
   * Handles tab change event
   *
   * @param {React.SyntheticEvent} event
   * @param {number} newValue - Selected tab index
   */
  const handleTabChange = (event, newValue) => {
    if (onTabChange) {
      onTabChange(newValue);
    }
  };

  return (
    <Paper sx={tabStyles.root} elevation={elevation}>
      <Tabs
        value={activeTab}
        onChange={handleTabChange}
        indicatorColor="primary"
        textColor="primary"
        variant={isMobile ? "scrollable" : "fullWidth"}
        scrollButtons={isMobile ? "auto" : false}
        sx={tabStyles.tabs}
      >
        {tabs.map((tab, index) => (
          <Tab
            key={index}
            label={isMobile && tab.mobileLabel ? tab.mobileLabel : tab.label}
            icon={tab.icon}
            iconPosition="start"
          />
        ))}
      </Tabs>

      <Box sx={tabStyles.content}>
        {tabs.map((tab, index) => (
          <Box key={index}>
            {activeTab === index && (
              <>
                {animation ? (
                  <Fade in={activeTab === index} timeout={500}>
                    <Box>
                      <Grow in={activeTab === index} timeout={300}>
                        <Box>{tab.content}</Box>
                      </Grow>
                    </Box>
                  </Fade>
                ) : (
                  tab.content
                )}
              </>
            )}
          </Box>
        ))}
      </Box>
    </Paper>
  );
};

export default TabsCardComponent;
