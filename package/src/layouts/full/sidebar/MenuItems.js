// /**
//  * @fileoverview Menuitems Configuration.
//  * @module Menuitems
//  * @description Defines the structure and content for the application's main sidebar navigation menu.
//  * Each item includes a unique ID, display title, Tabler Icon component, and the target URL path.
//  * @author Rakshana
//  * @date 01/11/2025
//  * @since 1.0.0
//  * @imports
//  * - uniqueId: Utility from lodash to generate unique identifiers.
//  * - Tabler Icons: A collection of React components for icons.
//  */
// import { uniqueId } from "lodash";

// import {
//   IconLayoutDashboard,
//   IconCheckbox,
//   IconNotes,
//   IconMailSpark,
//   IconBrandOffice,
//   IconUserPlus,
//   IconUser,
//   IconLock
// } from "@tabler/icons-react";

// /**
//  * @typedef {Object} MenuItem
//  * @property {string} id - Unique identifier for the menu item.
//  * @property {string} title - The display text for the menu item.
//  * @property {React.ComponentType} icon - The React component for the icon.
//  * @property {string} href - The target URL path for the link.
//  */

// /**
//  * @constant {MenuItem[]} Menuitems
//  * @description Array of objects representing the navigation links in the sidebar.
//  */
// const Menuitems = [
//   {
//     id: uniqueId(),
//     title: "Dashboard",
//     icon: IconLayoutDashboard,
//     href: "/dashboard",
//   },

//   {
//     id: uniqueId(),
//     title: "Inbox",
//     icon: IconMailSpark,
//     href: "/inbox",
//   },
//   {
//     id: uniqueId(),
//     title: "Task Summary",
//     icon: IconNotes,
//     href: "/TaskSummary",
//   },

//   {
//     id: uniqueId(),
//     title: "Components",
//     icon: IconCheckbox,
//     href: "/Components",
//   },

//   {
//     id: uniqueId(),
//     title: "Office Order",
//     icon: IconBrandOffice,
//     href: "/OfficeOrder",
//   },
//   {
//     id: uniqueId(),
//     title: "Employee E-File",
//     icon: IconUserPlus,
//     href: "/EmployeeEFile",
//   },
//   {
//     id: uniqueId(),
//     title: "Staff Additional Details",
//     icon: IconUser,
//     href: "/StaffAdditionalDetails",
//   },
//   {
//     id: uniqueId(),
//     title: "Apply for NOC",
//     icon: IconUserPlus,
//     href: "/Noc",
//   },
//   {
//     id: uniqueId(),
//     title: "Module Rights",
//     icon: IconLock,
//     href: "/modulerights",
//   },
// ];

// export default Menuitems;


import { uniqueId } from "lodash";
import Cookies from "js-cookie"; // Import Cookies for dynamic payload

import {
  IconLayoutDashboard,
  IconCheckbox,
  IconNotes,
  IconMailSpark,
  IconBrandOffice,
  IconUserPlus,
  IconAlertCircle,

} from "@tabler/icons-react";

// Assuming these functions are correctly imported from your local path
import {
  encryptPayloadForGo,
  decryptData,
} from "src/components/Encryption/EncryptionKey";


// --- Set the full URL for the API endpoint (as requested, but use relative /MenuMaster 
//     if you encounter network errors) ---
const API_ENDPOINT = "https://wftest1.iitm.ac.in:5555/MenuMaster";
const API_TOKEN = "HRFGVJISOVp1fncC";

// --- Icon Map ---
const IconMap = {
  Dashboard: IconLayoutDashboard,
  Inbox: IconMailSpark,
  "Task Summary": IconNotes,
  Components: IconCheckbox,
  "Office Order": IconBrandOffice,
  "Employee E-File": IconUserPlus,
  "NOC": IconUserPlus,
  Default: IconLayoutDashboard,
};

/**
 * @typedef {Object} MenuItem
 * @property {string} id
 * @property {string} title
 * @property {React.ComponentType} icon
 * @property {string} href
 */

export const MenuItems = async () => {
  // 1. DYNAMICALLY CONSTRUCT THE REQUEST PAYLOAD using Cookies
  const P_id = Cookies.get("session_id");
  let RoleNamesRaw = Cookies.get("userRole");
  const HRToken = Cookies.get("HRToken");

  // Clean RoleNames: ensure it's a string, remove quotes, trim spaces
  let dynamicRoleNames = "";
  if (RoleNamesRaw) {
    dynamicRoleNames = String(RoleNamesRaw).replace(/"/g, "").trim();
  }

  // Use a nullish coalescing operator to ensure a string is always used
  const dynamicP_id = P_id ?? "";

  // --- MODIFICATION: Gracefully handle missing essential data on initial load ---
  if (!dynamicP_id || !dynamicRoleNames || !HRToken) {
    console.warn(
      "🛑 Menu Fetch Skipped: Essential cookies (session_id, selectedRole, or HRToken) were missing on initial load.",
      { session_id: dynamicP_id, userRole: dynamicRoleNames, HRToken: HRToken ? "found" : "missing" }
    );
    // Return an empty array. The menu will load upon successful refresh/redirect.
    return [];
  }

  console.log("✅ Menu payload cookies:", { session_id: dynamicP_id, userRole: dynamicRoleNames, HRToken: "found" });

  // --- Renamed P_id key to session_id to satisfy encryptPayloadForGo ---
  const REQUEST_PAYLOAD = {
    token: API_TOKEN,
    session_id: dynamicP_id,
    RoleNames: dynamicRoleNames, // Passing the cleaned string value
  };

  console.log("🔹 API Endpoint:", API_ENDPOINT);
  console.log("🔹 Request Payload (Unencrypted, *before* passing to encryptPayloadForGo):", REQUEST_PAYLOAD);

  try {
    // 1. ENCRYPT the REQUEST_PAYLOAD
    const encryptedString = await encryptPayloadForGo(REQUEST_PAYLOAD);

    // 2. Wrap the encrypted string in the structure the API expects
    const ENCRYPTED_BODY = {
      Data: encryptedString,
    };

    console.log("🔹 Encrypted Request Body (to be sent):", ENCRYPTED_BODY);

    // 3. Perform the fetch request
    const response = await fetch(API_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${HRToken}`, // HRToken is guaranteed to be present here
      },
      body: JSON.stringify(ENCRYPTED_BODY),
    });

    // Check for HTTP errors (e.g., 404, 500)
    if (!response.ok) {
      console.error(`🔴 API HTTP Error: ${response.status} ${response.statusText}`);
      throw new Error(`HTTP error! status: ${response.status} ${response.statusText}`);
    }

    // The API's response is expected to be a JSON object containing encrypted data
    const encryptedResponse = await response.json();

    if (!encryptedResponse || !encryptedResponse.Data) {
      console.error("API response is invalid or missing encrypted data.");
      throw new Error("Invalid API response format from fetch.");
    }

    // 4. DECRYPT the response data
    const decryptedData = await decryptData(encryptedResponse.Data);
    if (
      decryptedData.Status !== 200 ||
      !decryptedData.Data ||
      !decryptedData.Data.Records ||
      !Array.isArray(decryptedData.Data.Records)
    ) {
      console.error("Decrypted data indicates an error or missing/invalid records:", decryptedData);
      throw new Error("Failed to retrieve menu records from decrypted data.");
    }
    
    const records = decryptedData.Data.Records;
    const allowedRoutes  = records.map((item) => item.path)
    Cookies.set("allowed_routes", JSON.stringify(allowedRoutes));

    const dynamicMenuitems = records
      .filter((record) => record.is_enabled === 1 && record.is_active === 1)
      .sort((a, b) => a.display_order - b.display_order)
      .map((record) => {
        const title = record.menu;
        const href = record.path;
        const IconComponent = IconMap[title] || IconMap.Default;

        return {
          id: uniqueId(`menu-${record.id}-`),
          title: title,
          icon: IconComponent,
          href: href,
        };
      });

    return dynamicMenuitems;
  } catch (error) {
    console.error("🔴 API Menu Fetch FAILED:", error);

    return [
      {
        id: uniqueId(),
        title: "API Error (Check Console)",
        icon: IconAlertCircle,
        href: "/error-menu-load",
      },
    ];
  }
};

export default MenuItems;