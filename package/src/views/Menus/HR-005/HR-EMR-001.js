/**
 * @fileoverview Module Rights Management UI
 * @module ModuleRights
 *
 * @description
 * This module provides a complete UI to manage role-based menu/module access.
 * Features include:
 * - Fetching roles and menus via encrypted APIs
 * - Displaying role-menu mapping in a dynamic table
 * - Assigning and revoking menu access for a role
 * - Persisting changes to backend
 * - Exporting role-module mapping to Excel
 *
 * Security:
 * - Uses JWT token and session ID from browser cookies
 * - All API payloads are encrypted before transmission
 *
 * @author
 * Dinesh Ram G
 *
 * @version 1.0.0
 * @since 06-12-2025
 */

import React, { useState, useEffect } from "react";
import { Grid, Card, Box } from "@mui/material";
import Swal from "sweetalert2";
import Cookies from "js-cookie";

import { slideUpFade } from "src/components/ui/InfoCards";
import CommonDataTable from "../../../components/ui/TableWithExcel";
import { SubmitButton } from "../../../components/ui/Button";
import HeaderSection from "../../../components/Process/HeaderSection";
import SearchableSelect from "../../../components/ui/SearchableSelect";
import MultiSearchableSelect from "../../../components/ui/MultiSearchableSelect";
import { HostName } from "../../../assets/host/Host"
import {
  decryptData,
  encryptPayloadForGo,
} from "src/components/Encryption/EncryptionKey";

/**
 * ModuleRights Component
 *
 * @returns {JSX.Element} Role-module rights management UI
 */
const ModuleRights = () => {
  /* ------------------------------------------------------------------
   * State Management
   * ------------------------------------------------------------------ */

  /** @type {string} Selected role name */
  const [role, setRole] = useState("");

  /** @type {Array<Object>} Selected menu modules for save/update */
  const [selected, setSelected] = useState([]);

  /** @type {boolean} Validation flag for role dropdown */
  const [roleError, setRoleError] = useState(false);

  /** @type {[boolean, Function]} Validation flag for menu selection */
  const [menuError, setMenuError] = useState(false);

  /** @type {[string, Function]} Search text for role dropdown */
  const [roleSearch, setRoleSearch] = useState("");

  /** @type {[string, Function]} Search text for menu dropdown */
  const [menuSearch, setMenuSearch] = useState("");

  /** @type {[Array<Object>, Function]} Dynamic table column configuration */
  const [columns, setColumns] = useState([]);

  /** @type {[Array<Object>, Function]} Table row data */
  const [rows, setRows] = useState([]);

  /** @type {[Array<Object>, Function]} List of roles fetched from API */
  const [roleList, setRolesList] = useState([]);

  /** @type {[Array<Object>, Function]} Menu list for dropdown */
  const [menu, setMenu] = useState([]);

  /** @type {[Array<Object>, Function]} Menu list used for table rendering */
  const [menuTable, setMenuTable] = useState([]);

  /* ------------------------------------------------------------------
   * Auth & Session Details
   * ------------------------------------------------------------------ */

  /** @type {string} Session ID from cookies */
  const sessionId = Cookies.get("session_id");

  /** @type {string} JWT token from cookies */
  const jwtToken = Cookies.get("HRToken");

  /** @type {string} Logged-in user ID */
  const userId = Cookies.get("EmpId");


  /* ------------------------------------------------------------------
   * API End Points
   * ------------------------------------------------------------------ */

  const ALL_ROLES_API = `${HostName}/ALLRoles`;
  const ALL_MENUS_API = `${HostName}/ALLMenus`;
  const SAVE_UPDATE_API = `${HostName}/EfileInsertandUpdate`;
  /* ------------------------------------------------------------------
   * API Calls
   * ------------------------------------------------------------------ */

  /**
   * Fetches all available roles from backend
   *
   * @async
   * @returns {Promise<void>}
   */
  const fetchRoles = async () => {
    const rawPayload = {
      token: "HRFGVJISOVp1fncC",
      P_id: sessionId,
    };

    const encryptedPayload = await encryptPayloadForGo(rawPayload);

    const response = await fetch(ALL_ROLES_API,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ Data: encryptedPayload }),
      }
    );

    const encryptedResponse = await response.json();
    const decryptedObj = await decryptData(encryptedResponse.Data);

    setRolesList(decryptedObj.Data || []);
  };

  /**
   * Fetches menu data
   *
   * @async
   * @param {number} arg
   * 1 → Fetch menus for ALL roles (table view)
   * 2 → Fetch menus for selected role
   * @returns {Promise<void>}
   */
  const fetchMenus = async (arg) => {
    const rawPayload = {
      token: "HRFGVJISOVp1fncC",
      P_id: sessionId,
      role_name: arg === 1 ? "ALL" : role,
    };

    const encryptedPayload = await encryptPayloadForGo(rawPayload);

    const response = await fetch(ALL_MENUS_API,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ Data: encryptedPayload }),
      }
    );

    const encryptedResponse = await response.json();
    const decryptedObj = await decryptData(encryptedResponse.Data);
    const menuList = decryptedObj.Data || [];

    if (arg === 1) {
      buildTableForAllRoles(menuList);
    } else {
      setMenu(menuList);
      setMenuTable(menuList);
    }

    setSelected(
      menuList
        .filter((m) => m.module_status === "YES")
        .map((m) => ({
          module_id: m.module_id,
          module_name: m.module_name,
        }))
    );

    setMenuError(false);
  };

  /* ------------------------------------------------------------------
   * Lifecycle Hooks
   * ------------------------------------------------------------------ */

  /**
   * Initial load:
   * - Fetch roles
   * - Fetch all role-menu mappings
   */
  useEffect(() => {
    fetchRoles();
    fetchMenus(1);
  }, []);

  /**
   * Fetch menus when role changes
   */
  useEffect(() => {
    if (role) fetchMenus(2);
  }, [role]);

  /**
   * Rebuild table when menu data or role changes
   */
  useEffect(() => {
    if (menuTable.length > 0) {
      buildTableForSingleRole();
    }
  }, [menuTable, role]);

  /* ------------------------------------------------------------------
   * Table Builders
   * ------------------------------------------------------------------ */

  /**
   * Builds table showing ALL roles vs ALL modules
   *
   * @param {Array<Object>} data Role-wise module mapping
   */
  const buildTableForAllRoles = (data) => {
    if (!data?.length) return;

    const allModules = Array.from(
      new Set(data.flatMap((r) => r.modules.map((m) => m.module_name)))
    );

    const tableColumns = [
      { id: "sno", label: "S.No" },
      { id: "role", label: "Role" },
      ...allModules.map((name) => ({
        id: name,
        label: name,
        align: "center",
      })),
    ];

    const tableRows = data.map((roleData, index) => {
      const row = { sno: index + 1, role: roleData.role_name };

      allModules.forEach((m) => (row[m] = "NO"));
      roleData.modules.forEach(
        (m) => (row[m.module_name] = m.module_status)
      );

      return row;
    });

    setColumns(tableColumns);
    setRows(tableRows);
  };

  /**
   * Builds table for a SINGLE selected role
   */
  const buildTableForSingleRole = () => {
    const tableColumns = [
      { id: "sno", label: "S.No", align: "center" },
      { id: "role", label: "Role" },
      ...menuTable.map((m) => ({
        id: m.module_name,
        label: m.module_name,
        align: "center",
      })),
    ];

    const row = { sno: 1, role };
    menuTable.forEach(
      (m) => (row[m.module_name] = m.module_status)
    );

    setColumns(tableColumns);
    setRows([row]);
  };

  /* ------------------------------------------------------------------
   * Save / Update
   * ------------------------------------------------------------------ */

  /**
   * Saves or updates role-module permissions
   *
   * @async
   * @returns {Promise<void>}
   */
  const callSaveAndUpdateAPI = async () => {
    if (!role) {
      setRoleError(true);
      return;
    }

    const module_ids = selected.map((m) => m.module_id).join(",");

    const rawPayload = {
      token: "HRFGVJISOVp1fncC",
      P_id: sessionId,
      role_name: role,
      module_id: module_ids,
      user_id: userId,
    };

    try {
      const encryptedPayload = await encryptPayloadForGo(rawPayload);

      const response = await fetch(SAVE_UPDATE_API, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ Data: encryptedPayload }),
      }
      );

      if (!response.ok) {
        throw new Error("API Error");
      }

      const responseData = await response.json();
      await decryptData(responseData.Data);

      Swal.fire({
        title: "Saved!",
        text: "Rights have been successfully assigned.",
        icon: "success",
        timer: 3000,
        showConfirmButton: false,
      });

      fetchMenus(2);
    } catch (error) {
      Swal.fire({
        title: "Error",
        text: "Failed to save module rights",
        icon: "error",
      });
    }
  };

  /* ------------------------------------------------------------------
   * UI
   * ------------------------------------------------------------------ */

  return (
    <>
      {/* Main Container */}
      <Card
        elevation={9}
        sx={{
          mt: 4,
          width: "100%",
          padding: "100px",
          paddingTop: "10px",
          animation: `${slideUpFade} 0.8s ease-out`,
        }}
      >
        <HeaderSection processId="5" showEfileButton={false} />

        <Box sx={{ px: 3 }}>
          {/* Role & Menu Selection */}
          <Grid
            container
            justifyContent="space-evenly"
            alignItems="center"
            sx={{ p: 2, mb: 6, mt: 3 }}
          >
            {/* Role Dropdown */}
            <Grid sx={{ width: "300px" }}>
              <SearchableSelect
                label="Role"
                value={role}
                onSelect={(val) => {
                  setRole(val);
                  setRoleError(false);
                }}
                onClear={() => {
                  setRole("");
                  fetchMenus(1);
                }}
                error={roleError}
                errorMessage="Please select a role"
                items={roleList}
                searchText={roleSearch}
                onSearchChange={setRoleSearch}
                getValueKey={(item) => item.rolename}
                getDisplayLabel={(item) => item.rolename}
              />
            </Grid>

            {/* Menu Multi Select */}
            <Grid sx={{ width: "300px" }}>
              <MultiSearchableSelect
                label="Menus"
                disabled={!role}
                selectedItems={selected}
                items={menu}
                error={menuError}
                searchText={menuSearch}
                onSearchChange={setMenuSearch}
                onToggle={(item, isChecked) => {
                  const newStatus = isChecked ? "NO" : "YES";

                  // Update menu status
                  setMenu((prev) =>
                    prev.map((obj) =>
                      obj.module_id === item.module_id
                        ? { ...obj, module_status: newStatus }
                        : obj
                    )
                  );

                  // Update selected list
                  if (!isChecked) {
                    setSelected((prev) => [...prev, item]);
                  } else {
                    setSelected((prev) =>
                      prev.filter((x) => x.module_id !== item.module_id)
                    );
                  }
                }}
                getValueKey={(item) => item.module_id}
                getDisplayLabel={(item) => item.module_name}
                getCheckedStatus={(item) => item.module_status === "YES"}
                clearBtn={false}
              />
            </Grid>

            {/* Save Button */}
            <Grid>
              <SubmitButton variant="contained" onClick={callSaveAndUpdateAPI}>
                Save
              </SubmitButton>
            </Grid>
          </Grid>

          {/* Rights Table */}
          <CommonDataTable
            columns={columns}
            data={rows}
            searchable
            exportExcel
            excelFileName="module_rights"
            headerColor="#258beb"
          />
        </Box>
      </Card>
    </>
  );
};

export default ModuleRights;
