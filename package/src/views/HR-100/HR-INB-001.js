/**
 * @fileoverview  * This file builds the main Inbox page where users see their tasks.
 * It handles checking who the user is, asking the server for their specific 
 * roles, and securely unlocking that information.
 * 
 * @module src/pages/Inbox/Inbox
 * @author Rakshana
 * @date 27/10/2025
 * @version 1.0.0
 */

import React, { useState, useEffect, useCallback } from "react";
import Cookies from "js-cookie";
import InboxTable from "./HR-INB-002";
import {
  decryptData,
  encryptPayloadForGo,
  isWebCryptoSupported,
} from "src/components/Encryption/EncryptionKey";
import { HostName } from "src/assets/host/Host";

// A secret key used to verify our identity when talking to the server
const API_TOKEN = "HRFGVJISOVp1fncC";

/* ==============================================================================
 * SECTION 1: BROWSER MEMORY TOOLS (COOKIES)
 * These tools help the website "remember" things, like who is logged in
 * or which tab was last opened.
 * ============================================================================== */

// Reads a saved piece of information (Cookie)
const getCookie = (name) => {
  return Cookies.get(name);
};

// Saves a piece of information for a specific number of days
const setCookie = (name, value, days = 1) => {
  Cookies.set(name, value, { expires: days, path: '/' });
};

// Erases a piece of saved information
const deleteCookie = (name) => {
  Cookies.remove(name, { path: '/' });
};

/* ==============================================================================
 * SECTION 2: SECURITY & LOGIN HELPERS
 * Tools to check the user's ID and prepare secure messages.
 * ============================================================================== */

// Finds the user's name from various storage spots in the browser
const getLoginName = () =>
  sessionStorage.getItem("username") ||
  localStorage.getItem("username") ||
  getCookie("username");

// Prepares the "Security Pass" (Headers) to show the server we are allowed in
const getAuthHeaders = async () => {
  const encryptedToken = getCookie("HRToken");
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${encryptedToken}`,
  };
};

/* ==============================================================================
 * SECTION 3: LAYOUT CONTAINER
 * A simple wrapper to make sure the page takes up the full screen size.
 * ============================================================================== */
const PageContainer = ({ children }) => (
  <div style={{ width: "100%", height: "100vh", overflow: "hidden" }}>
    {children}
  </div>
);

/* ==============================================================================
 * SECTION 4: MAIN INBOX COMPONENT
 * This is the brain of the page.
 * ============================================================================== */
const Inbox = () => {
  // --- Screen State Variables (The "Short-term Memory" of the page) ---
  const [activeTab, setActiveTab] = useState(0);      // Which tab is currently open?
  const [roleData, setRoleData] = useState([]);       // List of roles (e.g., Manager, HR) fetched from server
  const [loading, setLoading] = useState(false);      // Is the computer currently thinking/loading?
  const [error, setError] = useState(null);           // Did something go wrong?
  const [showMobileMenu, setShowMobileMenu] = useState(false); // Is the menu open on a phone?
  const [searchValue, setSearchValue] = useState(''); // What is the user typing in the search box?

  // Check if the screen size is small (like a phone or tablet)
  const isMobile = window.innerWidth <= 768;

  /* ----------------------------------------------------------------------------
   * PROCESS: GET DATA FROM SERVER
   * This function talks to the database to find out what roles the user has.
   * It uses high-level security (Encryption) to protect the data during travel.
   * ---------------------------------------------------------------------------- */
  const fetchRoleData = useCallback(async () => {
    // Step 1: Check if the browser supports our security tools
    if (!isWebCryptoSupported()) {
      setError("Web Crypto API not supported in this browser");
      return;
    }

    setLoading(true); // Turn on the "Loading..." indicator
    setError(null);   // Clear any previous error messages

    try {
      // Step 2: Gather user details
      const loginName = getLoginName();
      const sessionId = getCookie("session_id");
      const headers = await getAuthHeaders();

      // Step 3: Prepare the message to send
      const requestBody = {
        token: API_TOKEN,
        UserName: loginName,
        P_id: sessionId,
      };

      // Step 4: Lock the message in a secure box (Encryption) so hackers can't read it
      const encryptedPayload = await encryptPayloadForGo(requestBody);

      // Step 5: Send the locked box to the server
      const response = await fetch(`${HostName}/Defaultrole`, {
        method: "POST",
        headers: headers,
        body: JSON.stringify({ Data: encryptedPayload }),
      });

      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

      // Step 6: Receive the locked answer from the server
      const encryptedResponse = await response.json();

      if (!encryptedResponse.Data) {
        throw new Error("No encrypted data received from API");
      }

      // Step 7: Unlock the answer (Decryption) to read the data
      let decryptedData;
      let parsedData;

      try {
        decryptedData = await decryptData(encryptedResponse.Data);

        // Ensure the unlocked data is in a readable list format (JSON)
        if (typeof decryptedData === "string") {
          try {
            parsedData = JSON.parse(decryptedData);
          } catch (parseError) {
            throw new Error("Invalid JSON format in decrypted data");
          }
        } else {
          parsedData = decryptedData;
        }

      } catch (decryptError) {
        throw new Error("Decryption failed. Invalid response data.");
      }

      // Step 8: Read the unlocked data and update the screen
      const status = parsedData.Status || parsedData.status || parsedData.code;
      const data = parsedData.Data || parsedData.data || parsedData.records;

      // If the server says "Success" (Code 200)
      if (status === 200 && data) {
        const availableRoles = data.Records || data.records || [];
        setRoleData(availableRoles);

        // Check if we remember which tab the user was on last time
        const savedRole = getCookie("selectedRole");

        if (savedRole && availableRoles.some((r) => r.RoleName === savedRole)) {
          // If we remember a role, open that tab
          const roleIndex = availableRoles.findIndex(
            (r) => r.RoleName === savedRole
          );
          setActiveTab(roleIndex + 1);
        } else if (availableRoles.length > 0) {
          // Otherwise, default to the first role in the list
          const defaultRole = availableRoles[0].RoleName;
          setActiveTab(1);
          setCookie("selectedRole", defaultRole);
        } else {
          // If no roles, go to the default "All Task" view
          setActiveTab(0);
          deleteCookie("selectedRole");
        }
      } else {
        throw new Error(parsedData.message || "Failed to fetch role data");
      }
    } catch (err) {
      // If anything went wrong above, show the error message
      setError(err.message);
    } finally {
      setLoading(false); // Turn off the "Loading..." indicator
    }
  }, []);

  // Run the data fetch process immediately when this page loads
  useEffect(() => {
    fetchRoleData();
  }, [fetchRoleData]);

  /* ----------------------------------------------------------------------------
   * PROCESS: BUILD TABS
   * Create the list of buttons (Tabs) displayed at the top.
   * ---------------------------------------------------------------------------- */
  const tabs = [
    { name: "All Task", icon: "🗂️", count: 0 }, // First tab is always "All Task"
    // Add a tab for every role we found in the database
    ...roleData.map((role) => ({
      name: role.RoleName,
      icon: "📋",
      count: 0,
    })),
  ];

  /* ----------------------------------------------------------------------------
   * INTERACTION: CLICKING A TAB
   * What happens when the user clicks a specific tab button.
   * ---------------------------------------------------------------------------- */
  const handleTabClick = (index, tabName) => {
    setActiveTab(index); // Switch the view
    if (isMobile) setShowMobileMenu(false); // Close the menu if on mobile

    // Remember the user's choice for next time
    if (index !== 0) {
      deleteCookie("selectedRole");
      setCookie("selectedRole", tabName);
    } else {
      deleteCookie("selectedRole");
    }
  };

  /* ==============================================================================
   * SECTION 5: DRAW THE SCREEN (RENDER)
   * This part describes what the user actually sees on the screen.
   * ============================================================================== */
  return (
    <PageContainer>
      <div
        style={{
          background: "white",
          height: "100vh",
          display: "flex",
          flexDirection: "column",
        }}
      >
        {/* --- Top Header Area --- */}
        <div
          style={{
            background: "white",
            borderBottom: "1px solid rgba(229, 231, 235, 0.8)",
            padding: "0 16px",
            flexShrink: 0,
          }}
        >
          {/* Mobile View: Show Hamburger Menu and Search Bar */}
          {isMobile && (
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "12px 0",
              }}
            >
              <button
                onClick={() => setShowMobileMenu(!showMobileMenu)}
                style={{
                  background: "none",
                  border: "none",
                  fontSize: "12px",
                  cursor: "pointer",
                }}
              >
                {/* Toggle between Menu icon (☰) and Close icon (✕) */}
                {showMobileMenu ? "✕" : "☰"}
              </button>
              <input
                type="search"
                placeholder="Search tasks..."
                value={searchValue}
                onChange={(e) => setSearchValue(e.target.value)}
                style={{
                  padding: "8px 12px",
                  border: "1px solid #d1d5db",
                  borderRadius: "6px",
                  fontSize: "14px",
                  width: "120px",
                  outline: "none",
                }}
              />
            </div>
          )}

          {/* Tab Navigation Area */}
          {loading ? (
            <div style={{ padding: "12px 16px" }}>Loading...</div>
          ) : error ? (
            <div style={{ color: "red", padding: "12px 16px" }}>{error}</div>
          ) : (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                padding: "12px 16px",
                // Adjust layout if on mobile and menu is open
                ...(isMobile && showMobileMenu
                  ? {
                    flexDirection: "column",
                    position: "absolute",
                    top: "100%",
                    left: 0,
                    right: 0,
                    background: "white",
                    zIndex: 100,
                  }
                  : {}),
              }}
            >
              {/* The List of Tabs/Buttons */}
              <div
                style={{
                  display: "flex",
                  overflowX: "auto",
                  flex: 1,
                  ...(isMobile && showMobileMenu
                    ? { flexDirection: "column", overflowX: "visible", flex: "none" }
                    : {}),
                }}
              >
                {tabs.map((tab, index) => (
                  <button
                    key={index}
                    onClick={() => handleTabClick(index, tab.name)}
                    style={{
                      background: "none",
                      border: "none",
                      padding: isMobile && showMobileMenu ? "16px 20px" : "12px 16px",
                      fontSize: "13px",
                      fontWeight: "600",
                      cursor: "pointer",
                      // Highlight the active tab with blue
                      borderBottom:
                        activeTab === index
                          ? "3px solid #20639b"
                          : "3px solid transparent",
                      color: activeTab === index ? "#20639b" : "#6B7280",
                      transition: "all 0.3s ease",
                      whiteSpace: "nowrap",
                    }}
                  >
                    <span style={{ fontSize: "16px", marginRight: "5px" }}>
                      {tab.icon}
                    </span>
                    {tab.name}
                    {/* Show a notification badge if count > 0 */}
                    {tab.count > 0 && (
                      <span
                        style={{
                          marginLeft: "8px",
                          background:
                            activeTab === index
                              ? "linear-gradient(135deg, #20639b, #764ba2)"
                              : "#9CA3AF",
                          color: "white",
                          fontSize: "10px",
                          fontWeight: "700",
                          padding: "2px 6px",
                          borderRadius: "10px",
                          minWidth: "16px",
                          textAlign: "center",
                        }}
                      >
                        {tab.count}
                      </span>
                    )}
                  </button>
                ))}
              </div>

              {/* Desktop View: Search Bar (Hidden on Mobile here) */}
              {!isMobile && (
                <input
                  type="search"
                  placeholder="Search"
                  value={searchValue}
                  onChange={(e) => setSearchValue(e.target.value)}
                  style={{
                    marginLeft: "16px",
                    padding: "8px 12px",
                    border: "1px solid #d1d5db",
                    borderRadius: "6px",
                    fontSize: "14px",
                    width: "250px",
                    outline: "none",
                  }}
                />
              )}
            </div>
          )}
        </div>

        {/* --- Main Content: The Table of Tasks --- */}
        {/* Only show the table if we are done loading and have no errors */}
        {!loading && !error && <InboxTable activeRole={tabs[activeTab]?.name} searchValue={searchValue} />}
      </div>
    </PageContainer>
  );
};

export default Inbox;