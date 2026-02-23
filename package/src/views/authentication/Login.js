/**
 * @file Login2.js
 * @author Susmitha
 * @date 19-12-2025
 *
 * @description
 * This file defines the main Login page component for the HR Module.
 * It provides a full-page login layout with a gradient animated background
 * and integrates the authentication login screen component.
 *
 * The page uses Material UI components for layout and styling and wraps
 * the login content inside a reusable PageContainer for consistent metadata
 * handling such as page title and description.
 *
 * @purpose
 * - Display the login screen for the HR Module
 * - Apply IIT Madras–styled gradient background animation
 * - Maintain a clean and reusable layout structure
 */

// Import React library to create functional components
import React from "react";

// Import Material UI components for layout and structure
import { Box } from "@mui/material";

// Import the LoginScreen component which contains the authentication UI
import LoginScreen from "src/views/authentication/auth/AuthLogin";

// Import PageContainer for wrapping the page with title and meta description
import PageContainer from "src/components/container/PageContainer";

/**
 * Login2 Component
 *
 * @component
 * @returns {JSX.Element} The rendered login page UI
 *
 * @description
 * This functional component renders the main login page.
 * It applies a full viewport height layout with an animated
 * radial gradient background and embeds the LoginScreen component.
 */
const Login2 = () => {
  // Return the JSX structure of the Login page
  return (
    // PageContainer provides page title and meta description
    <PageContainer title="HR Module" description="this is Login page">
      {/* Box component acts as the main wrapper with full-page styling */}
      <Box
        sx={{
          // Ensures the page occupies the full viewport height
          minHeight: "100vh",

          // Sets a light background color for the page
          backgroundColor: "#f5f7fa",

          // Enables absolute positioning for pseudo-elements
          position: "relative",

          // Prevents overflow caused by background animations
          overflow: "hidden",

          // Creates a pseudo-element for animated gradient background
          "&:before": {
            // Required content property for pseudo-element rendering
            content: '""',

            // Positions the gradient overlay absolutely
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,

            // Defines a radial gradient background
            background: "radial-gradient(#d2f1df, #d3d7fa, #bad8f4)",

            // Enlarges background size for smooth animation
            backgroundSize: "400% 400%",

            // Applies gradient animation
            animation: "gradient 15s ease infinite",

            // Controls transparency of the gradient layer
            opacity: "0.3",

            // Places gradient behind main content
            zIndex: 0,
          },
        }}
      >
        {/* Inline style block for defining keyframe animation */}
        <style>
          {`
          /* Keyframes for smooth gradient animation */
          @keyframes gradient {
            0% { background-position: 0% 50%; }
            50% { background-position: 100% 50%; }
            100% { background-position: 0% 50%; }
          }
        `}
        </style>

        {/* Renders the actual login screen UI */}
        <LoginScreen />
      </Box>
    </PageContainer>
  );
};

// Export the Login2 component as default for use in routing
export default Login2;
