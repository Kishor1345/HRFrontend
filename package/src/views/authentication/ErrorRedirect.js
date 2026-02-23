/**
 * @fileoverview Error Component for 404 Not Found page.
 * @module ErrorRedirect
 * @description A simple, centered page component to display a 404 "Page Not Found" error, 
 * featuring an image, descriptive text, and a button to navigate back to the home page.
 * @author Dinesh Ram G
 * @date 07/02/2026
 * @since 1.0.0
 * 
 * @imports
 * - Box, Container, Typography, Button: Material-UI components for layout and display.
 * - Link: React Router v6 component for navigation. (Note: The `Link` is imported from 'react-router', 
 *   but in modern React Router v6 it's usually imported from 'react-router-dom').
 * - ErrorImg: Static image asset for visual appeal.
 */
import { Box, Container, Typography, Button } from "@mui/material";
import { Link, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import ErrorImg from "src/assets/images/backgrounds/404-error-idea.gif";

/**
 * Error Functional Component.
 * Renders the 404 Not Found error page with auto redirect.
 */
const ErrorRedirect = () => {
    const navigate = useNavigate();
    const [seconds, setSeconds] = useState(5);

    useEffect(() => {
        // countdown timer
        const interval = setInterval(() => {
            setSeconds((prev) => prev - 1);
        }, 1000);

        // redirect after 5 seconds
        const timeout = setTimeout(() => {
            navigate("/auth/login", { replace: true });
        }, 5000);

        return () => {
            clearInterval(interval);
            clearTimeout(timeout);
        };
    }, [navigate]);

    return (
        <Box
            display="flex"
            flexDirection="column"
            height="100vh"
            textAlign="center"
            justifyContent="center"
        >
            {/* Countdown Message */}
            <Typography align="center" variant="h3" mb={4} color="red">
                Redirecting to login page in <strong>{seconds}</strong> seconds...
            </Typography>
            {/* Secondary Description */}
            <Typography align="center" variant="h4" mb={2}>
                Menu access denied: User attempted to access unauthorized path
            </Typography>

            <Container maxWidth="md">
                {/* 404 Error Image */}
                <img
                    src={ErrorImg}
                    alt="404"
                    style={{ width: "100%", maxWidth: "500px" }}
                />

                {/* Primary Error Message */}
                <Typography align="center" variant="h1" mb={2}>
                    Oops!!!
                </Typography>

                {/* Manual Navigation Button */}
                <Button
                    color="primary"
                    variant="contained"
                    component={Link}
                    to="/auth/login"
                    disableElevation
                >
                    Go to Login Now
                </Button>
            </Container>
        </Box>
    );
};

export default ErrorRedirect;
