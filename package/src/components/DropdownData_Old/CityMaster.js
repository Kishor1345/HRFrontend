// import React, { useEffect, useState } from "react";
// import Cookies from "js-cookie";
// import { Autocomplete, TextField, CircularProgress } from "@mui/material";
// import { encryptPayloadForGo, decryptData } from "src/components/Encryption/EncryptionKey";

// const API_URL = "https://wftest1.iitm.ac.in:3000/CityMaster";

// const CitySelect = ({ value, onChange, required = false, countrycode = "", stateid = "" }) => {
//   const [cities, setCities] = useState([]);
//   const [loading, setLoading] = useState(false);

//   const jwtToken = Cookies.get("HRToken");
//   const sessionId = Cookies.get("session_id");

//   useEffect(() => {
//     if (!countrycode || !stateid) {
//       setCities([]);
//       return;
//     }

//     const fetchCities = async () => {
//       setLoading(true);

//       try {
//         // Prepare payload as per API requirements
//         const payload = {
//           token: "HRFGVJISOVp1fncC",
//           P_id: sessionId,
//           countrycode: countrycode,
//           stateid: stateid,
//         };

//         console.log("CityMaster Request Payload (plain):", payload);

//         // Encrypt the payload
//         const encryptedPayload = await encryptPayloadForGo(payload);
//         console.log("CityMaster Encrypted Payload:", encryptedPayload);

//         // Try different request formats
//         const requestBody = { Data: encryptedPayload };
//         console.log("CityMaster Request Body:", requestBody);

//         const response = await fetch(API_URL, {
//           method: "POST",
//           headers: {
//             "Content-Type": "application/json",
//             Authorization: `Bearer ${jwtToken}`,
//           },
//           body: JSON.stringify(requestBody),
//         });

//         console.log("CityMaster Response Status:", response.status, response.statusText);

//         if (!response.ok) {
//           const errorText = await response.text();
//           console.error("CityMaster API Error Response:", errorText);
//           throw new Error(`API responded with status: ${response.status} - ${errorText}`);
//         }

//         const responseData = await response.json();
//         console.log("CityMaster API Response Data:", responseData);

//         // Check for different response formats
//         let encryptedData = null;
        
//         if (responseData?.Data) {
//           encryptedData = responseData.Data;
//         } else if (responseData?.data) {
//           encryptedData = responseData.data;
//         } else if (typeof responseData === "string") {
//           // Sometimes the API might return the encrypted string directly
//           encryptedData = responseData;
//         } else {
//           // Check if the response is already decrypted
//           console.log("Checking if response is already decrypted:", responseData);
//           if (responseData?.Data && Array.isArray(responseData.Data)) {
//             // Response might already be decrypted
//             const formatted = responseData.Data.map((city) => ({
//               label: city.cityname,
//               value: city.cityname,
//               id: city.id,
//             }));
//             console.log("Direct formatted cities:", formatted);
//             setCities(formatted);
//             setLoading(false);
//             return;
//           }
//           throw new Error("No encrypted data found in response");
//         }

//         console.log("CityMaster Encrypted Data to decrypt:", encryptedData);

//         // Decrypt the response
//         const decryptedStr = await decryptData(encryptedData);
//         console.log("CityMaster Decrypted String:", decryptedStr);
        
//         let parsedResponse;
//         try {
//           parsedResponse = typeof decryptedStr === "string" 
//             ? JSON.parse(decryptedStr) 
//             : decryptedStr;
//         } catch (e) {
//           console.error("Failed to parse decrypted data:", e);
//           console.log("Raw decrypted string that failed to parse:", decryptedStr);
//           throw new Error("Failed to parse response data");
//         }

//         console.log("CityMaster Parsed Response:", parsedResponse);

//         // Extract cities array - check different possible structures
//         let citiesArray = [];
        
//         if (Array.isArray(parsedResponse?.Data)) {
//           citiesArray = parsedResponse.Data;
//         } else if (Array.isArray(parsedResponse)) {
//           citiesArray = parsedResponse;
//         } else if (parsedResponse?.Records && Array.isArray(parsedResponse.Records)) {
//           citiesArray = parsedResponse.Records;
//         } else if (parsedResponse?.data && Array.isArray(parsedResponse.data)) {
//           citiesArray = parsedResponse.data;
//         }
        
//         console.log("Extracted cities array:", citiesArray);

//         // Format for Autocomplete
//         const formatted = citiesArray.map((city) => ({
//           label: city.cityname || city.label || city.value || "",
//           value: city.cityname || city.value || city.label || "",
//           id: city.id || city.cityid || "",
//         })).filter(city => city.label); // Filter out empty labels

//         console.log("Formatted Cities:", formatted);
//         setCities(formatted);

//       } catch (error) {
//         console.error("City Master Error:", error);
//         setCities([]);
//       } finally {
//         setLoading(false);
//       }
//     };

//     fetchCities();
//   }, [countrycode, stateid, sessionId, jwtToken]);

//   const handleChange = (e, newValue) => {
//     console.log("City Selected:", {
//       label: newValue?.label,
//       value: newValue?.value,
//       id: newValue?.id
//     });
    
//     onChange({
//       target: {
//         name: "city",
//         value: newValue?.value || "",
//         cityid: newValue?.id || "",
//       },
//     });
//   };

//   return (
//     <Autocomplete
//       options={cities}
//       value={cities.find((opt) => opt.value === value) || null}
//       onChange={handleChange}
//       loading={loading}
//       disableClearable
//       sx={{
//         "& .MuiOutlinedInput-notchedOutline": { borderColor: "#2A3547" },
//         "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: "#2A3547" },
//         "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
//           borderColor: "#2A3547",
//           borderWidth: "2px",
//         },
//       }}
//       renderInput={(params) => (
//         <TextField
//           {...params}
//           required={required}
//           label="City"
//           InputProps={{
//             ...params.InputProps,
//             endAdornment: (
//               <>
//                 {loading ? <CircularProgress size={18} /> : null}
//                 {params.InputProps.endAdornment}
//               </>
//             ),
//           }}
//           helperText={
//             loading 
//               ? "Loading cities..." 
//               : !countrycode 
//                 ? "Select country first" 
//                 : !stateid 
//                   ? "Select state first" 
//                   : cities.length === 0 
//                     ? "No cities found for selected state" 
//                     : ""
//           }
//         />
//       )}
//       ListboxProps={{ 
//         style: { 
//           maxHeight: "200px",
//           overflow: "auto"
//         } 
//       }}
//     />
//   );
// };

// export default CitySelect;








import React, { useEffect, useState } from "react";
import Cookies from "js-cookie";
import { Autocomplete, TextField, CircularProgress } from "@mui/material";
import { encryptPayloadForGo, decryptData } from "src/components/Encryption/EncryptionKey";

const API_URL = "https://wftest1.iitm.ac.in:3000/CityMaster";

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
        console.log("🔍 CityMaster Input:", { 
          countrycode, 
          stateid, 
          sessionId,
          stateName 
        });

        // Create payload - SAME FORMAT as StateMaster
        const payload = {
          token: "HRFGVJISOVp1fncC",
          P_id: sessionId,
          countrycode: countrycode,
          stateid: stateid,
        };

        console.log("📤 CityMaster Plain Payload:", payload);

        // Encrypt the payload - SAME as StateMaster
        const encryptedPayload = await encryptPayloadForGo(payload);
        console.log("🔐 Encrypted Payload:", encryptedPayload);

        // Send with { Data: encryptedPayload } - SAME as StateMaster
        const requestBody = { Data: encryptedPayload };
        console.log("📦 Request Body:", requestBody);

        const response = await fetch(API_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${jwtToken}`,
          },
          body: JSON.stringify(requestBody),
        });

        console.log("📥 Response status:", response.status);

        if (!response.ok) {
          const errorText = await response.text();
          console.error("❌ API Error Response:", errorText);
          
          // Try plain JSON as fallback
          console.log("🔄 Trying plain JSON as fallback...");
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
            console.log("✅ Plain JSON Response:", plainData);
            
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
        console.log("📄 Encrypted Response:", encryptedResp);

        const encryptedData = encryptedResp?.Data;
        
        if (!encryptedData) {
          console.error("No Data field in encrypted response");
          setCities([]);
          return;
        }

        // Decrypt the response
        const decryptedValue = await decryptData(encryptedData);
        console.log("🔓 Decrypted Value:", decryptedValue);
        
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

        console.log("📊 Parsed Response:", parsedResponse);

        // Extract cities array
        const citiesArray = parsedResponse?.Data || [];
        console.log(`🏙️ ${citiesArray.length} cities found for state: ${stateName}`);
        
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
          helperText={
            loading 
              ? "Loading cities..." 
              : cities.length === 0 
                ? `No cities found for ${stateName || "selected state"}` 
                : `${cities.length} cities available`
          }
        />
      )}
      ListboxProps={{ style: { maxHeight: "200px" } }}
    />
  );
};

export default CitySelect;