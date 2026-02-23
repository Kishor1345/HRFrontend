/**
 * @fileoverview PurposeofVisit dropdown component using ComboValueMaster.
 * @module PurposeofVisit
 * @author Rovita
 * @date 06/12/2025
 * @since 2.0.1
 */

import React, { useEffect, useState } from "react";
import Cookies from "js-cookie";
import { Autocomplete, TextField, CircularProgress } from "@mui/material";
import {
  encryptPayloadForGo,
  decryptData,
} from "src/components/Encryption/EncryptionKey";
import { HostName } from "src/assets/host/Host";

// 1. UPDATE API URL
const API_URL = `${HostName}/ComboValueMaster`;

const PurposeOfVisitSelect = ({ value, onChange, required = false }) => {
  const [purposeList, setPurposeList] = useState([]);
  const [loading, setLoading] = useState(false);

  // Get cookies inside the component body
  const jwtToken = Cookies.get("HRToken");
  const sessionId = Cookies.get("session_id");

  useEffect(() => {
    const fetchData = async () => {
      // Safety check: ensure tokens exist before calling
      if (!jwtToken || !sessionId) {
        console.warn("Missing HRToken or session_id. API call skipped.");
        return;
      }

      setLoading(true);
      try {
        // 2. NEW PAYLOAD STRUCTURE
        const rawPayload = {
          P_id: sessionId,
          comboname: "Purpose of Visit", // Required by new API
          token: "HRFGVJISOVp1fncC",
        };

        const encryptedPayload = await encryptPayloadForGo(rawPayload);

        const response = await fetch(API_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${jwtToken}`,
          },
          body: JSON.stringify({ Data: encryptedPayload }),
        });

        if (!response.ok) {
          throw new Error(`API Error: ${response.status}`);
        }

        const encryptedResp = await response.json();
        const encryptedData = encryptedResp?.Data;

        // Decrypt
        const decryptedValue = await decryptData(encryptedData);

        const parsed =
          typeof decryptedValue === "string"
            ? JSON.parse(decryptedValue)
            : decryptedValue;

        // 3. UPDATED RESPONSE MAPPING
        // The API response shows "Data" is the array directly (no .Records)
        const dataArray = Array.isArray(parsed?.Data)
          ? parsed.Data
          : parsed?.Data?.Records || [];

        const formattedOptions = dataArray.map((item) => ({
          label: item.combovalue,
          value: item.combovalue,
          id: item.id,
        }));

        setPurposeList(formattedOptions || []);
      } catch (error) {
        console.error("Error fetching purpose of visit:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [jwtToken, sessionId]); // Dependency ensures this runs when cookies are loaded

  return (
    <Autocomplete
      options={purposeList}
      value={purposeList.find((opt) => opt.value === value) || null}
      disableClearable
      loading={loading}
      onChange={(e, newValue) =>
        onChange({
          target: {
            name: "purpose_of_visit",
            value: newValue?.value || "",
            id: newValue?.id || "",
          },
        })
      }
      sx={{
        "& .MuiOutlinedInput-notchedOutline": {
          borderColor: "#2A3547",
        },
        "&:hover .MuiOutlinedInput-notchedOutline": {
          borderColor: "#2A3547",
        },
        "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
          borderColor: "#2A3547",
          borderWidth: "2px",
        },
      }}
      renderInput={(params) => (
        <TextField
          {...params}
          label="Purpose of Visit"
          required={required}
          InputProps={{
            ...params.InputProps,
            endAdornment: (
              <>
                {loading && <CircularProgress size={18} />}
                {params.InputProps.endAdornment}
              </>
            ),
          }}
        />
      )}
      ListboxProps={{
        style: {
          maxHeight: "200px",
        },
      }}
    />
  );
};

export default PurposeOfVisitSelect;