/**
 * @fileoverview CityMaster component for All City.
 * @module CityMaster
 * @author Rovita
 * @date 06/12/2025
 * @since 1.0.0
 */


import React, { useEffect, useState } from "react";
import Cookies from "js-cookie";
import { Autocomplete, TextField, CircularProgress } from "@mui/material";
import { encryptPayloadForGo, decryptData } from "src/components/Encryption/EncryptionKey";
import { HostName } from "src/assets/host/Host";

const API_URL = `${HostName}/CityMaster`;

const CitySelect = ({ 
  value, 
  onChange, 
  required = false, 
  countrycode = "", 
  stateid = "",
  stateName = ""
}) => {
  const [cities, setCities] = useState([]);
  const [loading, setLoading] = useState(false);

  const jwtToken = Cookies.get("HRToken");
  const sessionId = Cookies.get("session_id");

  useEffect(() => {
    if (!countrycode || !stateid) {
      setCities([]);
      return;
    }

    const fetchCities = async () => {
      setLoading(true);

      try {

        // Create payload - SAME FORMAT as StateMaster
        const payload = {
          token: "HRFGVJISOVp1fncC",
          P_id: sessionId,
          countrycode: countrycode,
          stateid: stateid,
        };

        // Encrypt the payload - SAME as StateMaster
        const encryptedPayload = await encryptPayloadForGo(payload);

        // Send with { Data: encryptedPayload } - SAME as StateMaster
        const requestBody = { Data: encryptedPayload };

        const response = await fetch(API_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${jwtToken}`,
          },
          body: JSON.stringify(requestBody),
        });

        if (!response.ok) {
          const errorText = await response.text();
          console.error("❌ API Error Response:", errorText);
          
          // Try plain JSON as fallback
          const plainResponse = await fetch(API_URL, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${jwtToken}`,
            },
            body: JSON.stringify(payload),
          });
          
          if (plainResponse.ok) {
            const plainData = await plainResponse.json();
                      const citiesArray = plainData?.Data || [];
            const formatted = citiesArray.map((city) => ({
              label: city.cityname,
              value: city.cityname,
              id: city.id,
            }));
            
            setCities(formatted);
          } else {
            const plainError = await plainResponse.text();
            console.error("❌ Plain JSON also failed:", plainError);
            setCities([]);
          }
          
          return;
        }

        // Process encrypted response
        const encryptedResp = await response.json();
        const encryptedData = encryptedResp?.Data;
        
        if (!encryptedData) {
          console.error("No Data field in encrypted response");
          setCities([]);
          return;
        }

        // Decrypt the response
        const decryptedValue = await decryptData(encryptedData);
        
        let parsedResponse;
        try {
          parsedResponse = typeof decryptedValue === "string" 
            ? JSON.parse(decryptedValue) 
            : decryptedValue;
        } catch (e) {
          console.error("Failed to parse decrypted data:", e);
          setCities([]);
          return;
        }

        // Extract cities array
        const citiesArray = parsedResponse?.Data || [];
               const formatted = citiesArray.map((city) => ({
          label: city.cityname,
          value: city.cityname,
          id: city.id,
        }));
        
        setCities(formatted);

      } catch (error) {
        console.error("🔥 Fetch error:", error);
        setCities([]);
      } finally {
        setLoading(false);
      }
    };

    fetchCities();
  }, [countrycode, stateid, sessionId, jwtToken, stateName]);

  return (
    <Autocomplete
      options={cities}
      value={cities.find((opt) => opt.value === value) || null}
      onChange={(e, newValue) =>
        onChange({
          target: {
            name: "city",
            value: newValue?.value || "",
            cityid: newValue?.id || "",
          },
        })
      }
      loading={loading}
      disableClearable
      sx={{
        "& .MuiOutlinedInput-notchedOutline": { borderColor: "#2A3547" },
        "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: "#2A3547" },
        "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
          borderColor: "#2A3547",
          borderWidth: "2px",
        },
      }}
      renderInput={(params) => (
        <TextField
          {...params}
          label="City"
          required={required}
          InputProps={{
            ...params.InputProps,
            endAdornment: (
              <>
                {loading ? <CircularProgress size={18} /> : null}
                {params.InputProps.endAdornment}
              </>
            ),
          }}
        />
      )}
      ListboxProps={{ style: { maxHeight: "200px" } }}
    />
  );
};

export default CitySelect;