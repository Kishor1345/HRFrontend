/**
 * @fileoverview DocumentsMain.jsx
 * @description Dynamic employee folder → subfolders → files viewer component.
 *
 * @version 5.0.6
 *
 * @purpose
 * Provides a UI to fetch and display an employee's folders and files from the backend,
 * supports navigation between folders, previewing PDF/images, and downloading files.
 *
 * @details
 * - Loads a virtual root containing subfolders above file items.
 * - Handles encryption/decryption for API payloads/responses via helper functions.
 * - Supports PDF preview in a full-screen dialog and direct download for other files.
 * - Tracks folder history and breadcrumbs via simple arrays stored in component state.
 *
 * @usage
 * Import and use inside a parent container that passes `color` and `selectedEmployeeId`.
 *
 * Example:
 * ```
 * <DocumentsMain color="blue" selectedEmployeeId="EMP00123" />
 * ```
 *
 * @author Susmitha
 * @date 15-11-2025
 *
 * @notes
 * - Requires MUI components and icons.
 * - Requires helper modules:
 *   - src/components/Encryption/EncryptionKey -> encryptPayloadForGo, decryptData
 *   - src/components/Process/PreviewModal -> Preview (preview component)
 *   - src/components/ui/SideColorCard.js -> DependentSectionCard
 *   - src/components/ui/Button.js -> BackButton
 * - Cookie-based JWT/session tokens expected: "HRJwtToken" and "session_id"
 * - Endpoints used:
 *   - FetchEmployeeStructure: https://wftest1.iitm.ac.in:5555/FetchEmployeeStructure
 *   - FileDownload: https://wftest1.iitm.ac.in:5555/FileDownload
 *
 * @component
 * React functional component exporting default DocumentsMain.
 */

import React, { useState, useEffect } from "react"; // React and hooks import
import {
  Box, // MUI Box for layout
  Typography, // MUI Typography for text
  Grid, // MUI Grid for responsive layout
  CircularProgress, // MUI spinner
  Button, // MUI button
  Dialog, // MUI dialog base
  DialogContent, // MUI dialog content wrapper
} from "@mui/material"; // import Material UI components used by this file

import {
  Folder, // Icon representing folder
  Description, // Icon representing generic document
  Visibility, // Icon for view action button
  PictureAsPdf, // Icon for PDF files
  Image as ImageIcon, // Icon for image files (aliased as ImageIcon)
} from "@mui/icons-material"; // import Material UI icons used in UI

import DependentSectionCard from "src/components/ui/SideColorCard.js"; // custom card wrapper component
import Cookies from "js-cookie"; // cookie utility to read session and JWT tokens
import axios from "axios"; // axios for HTTP requests

import {
  encryptPayloadForGo, // helper to encrypt request payload
  decryptData, // helper to decrypt response payload
} from "src/components/Encryption/EncryptionKey"; // encryption helpers module

import Preview from "src/components/Process/PreviewModal"; // PDF/image preview component
import { BackButton } from "src/components/ui/Button.js"; // back button component for navigation

/**
 * DocumentsMain component
 *
 * @param {Object} props - Component props
 * @param {string} props.color - Theme color for card components
 * @param {string} props.selectedEmployeeId - Employee id to load documents for
 *
 * @returns {JSX.Element} Documents explorer UI
 */
const DocumentsMain = ({ color, selectedEmployeeId }) => {
  const [currentFolder, setCurrentFolder] = useState(null); // holds the currently displayed folder object
  const [path, setPath] = useState([]); // breadcrumb-like path as array of folder names/ids
  const [loading, setLoading] = useState(false); // loading state during API calls
  const [folderHistory, setFolderHistory] = useState([]); // stack of visited folders for back navigation
  const [viewingFile, setViewingFile] = useState(null); // filename currently being opened/viewed (to disable buttons)
  const [previewDialog, setPreviewDialog] = useState({
    // state for preview dialog
    open: false, // whether preview dialog is open
    file: null, // file metadata being previewed
    fileUrl: null, // object URL for the previewed file blob
    fileType: null, // 'pdf' | 'image' | 'other'
  });

  const [imageDialog, setImageDialog] = useState({
    // placeholder image dialog state (kept if needed)
    open: false, // whether image dialog is open
    imageUrl: null, // object URL for image blob (if used separately)
    fileName: null, // filename for image
  });

  const session_id = Cookies.get("session_id"); // read session id cookie for API payloads

  // Use selectedEmployeeId prop as active employee id
  const employeeId = selectedEmployeeId; // alias for clarity in function calls

  // Effect to reload folders when employeeId prop changes
  useEffect(() => {
    if (employeeId) {
      loadEmployeeFolders(); // call loader when employeeId is defined/changes
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [employeeId]); // dependency is employeeId

  /* ==========================================================
        FETCH EMPLOYEE FOLDERS FROM API
  ========================================================== */

  /**
   * loadEmployeeFolders
   *
   * Fetches folder structure for the currently selected employee,
   * decrypts and parses the API response, and populates `currentFolder`,
   * `path`, and `folderHistory` states.
   *
   * @async
   * @returns {Promise<void>}
   */
  const loadEmployeeFolders = async () => {
    try {
      setLoading(true); // mark loading state true at start of fetch

      // Reset previous state to avoid mixing previous employee data
      setCurrentFolder(null); // clear current folder
      setPath([]); // clear breadcrumb path
      setFolderHistory([]); // clear folder history stack

      const jwtToken = Cookies.get("HRJwtToken"); // read JWT token cookie for authorization header

      // Prepare API payload according to backend expectation
      const payload = {
        token: "HRFGVJISOVp1fncC", // static token required by backend
        P_id: session_id, // session id
        employeeId, // employee id to fetch structure for
      };

      console.log("📤 Fetching documents for employee:", employeeId); // debug log for fetch start

      const encryptedPayload = await encryptPayloadForGo(payload); // encrypt payload for API

      // call backend endpoint with encrypted payload
      const response = await axios.post(
        "https://wftest1.iitm.ac.in:5555/FetchEmployeeStructure", // endpoint URL
        { Data: encryptedPayload }, // body shape expected by backend
        {
          headers: {
            "Content-Type": "application/json", // content type header
            Authorization: `Bearer ${jwtToken}`, // jwt auth header if available
          },
        }
      );

      // Decrypt response payload using helper
      const decryptedData = await decryptData(response.data.Data);
      console.log("Decrypted Data:", decryptedData); // log decrypted raw data for debugging

      // Parse the decrypted data safely to JSON if it is a JSON string
      let apiData;
      try {
        apiData = JSON.parse(decryptedData); // attempt JSON parse
      } catch (parseError) {
        console.error("JSON Parse Error:", parseError); // log parse error
        if (typeof decryptedData === "object") {
          apiData = decryptedData; // if already object, accept it
        } else {
          throw new Error("Invalid JSON response"); // otherwise throw to be caught below
        }
      }

      console.log("API Response Data:", apiData); // log final API data structure

      // If API returns a Data.folders array, convert into internal folder structure
      if (apiData.Data && apiData.Data.folders) {
        const foldersList = apiData.Data.folders; // raw folders array from API

        // Create subfolders array to populate virtual root folder
        const subfolders = []; // will hold transformed folder objects

        // iterate over each folder object returned by API
        foldersList.forEach((folderObj, index) => {
          const folderName = folderObj.folderName || `Folder ${index + 1}`; // fallback name if missing

          // Skip empty folder names (defensive)
          if (!folderName.trim()) return; // continue to next iteration if name empty

          // Construct a folder object matching the UI structure
          const subfolder = {
            id: `${employeeId}-${folderName}`, // unique id composed of employeeId and folderName
            name: folderName, // folder display name
            type: "folder", // type identifier
            path: `/${employeeId}/${folderName}`, // path representation
            files:
              folderObj.files?.map((file, fIndex) => ({
                // map backend file entries into UI file objects
                id: file.file_name || `file-${fIndex}`, // file id fallback
                name: file.file_name, // file name property from backend
                path: file.file_path, // full path as returned by backend
                type: "file", // type identifier
              })) || [], // default to empty array if no files
            folders: [], // nested folders not currently provided; leave empty
            fileCount: folderObj.fileCount || 0, // optional file count from API
          };

          subfolders.push(subfolder); // add subfolder to list
        });

        // Create a virtual root that wraps these subfolders for easier UI rendering
        const virtualRoot = {
          id: employeeId, // id of root is employee id
          name: employeeId, // display root name as employee id
          type: "folder", // root is a folder in UI terms
          path: `/${employeeId}`, // root path representation
          files: [], // root-level files (none here)
          folders: subfolders, // attach the subfolders created above
          isRoot: true, // flag to indicate this is root-level
        };

        setCurrentFolder(virtualRoot); // set current folder to virtual root
        setPath([employeeId]); // set breadcrumb path starting at root
        setFolderHistory([virtualRoot]); // initialize history with root as first visited
      } else {
        // If API didn't provide folders, construct an empty root anyway
        const emptyRoot = {
          id: employeeId, // id is employee id
          name: employeeId, // display name
          type: "folder", // type folder
          path: `/${employeeId}`, // path
          files: [], // no files
          folders: [], // no subfolders
          isRoot: true, // root flag
        };
        setCurrentFolder(emptyRoot); // assign empty root to state
        setPath([employeeId]); // breadcrumb with single root
        setFolderHistory([emptyRoot]); // history initialized with root
      }
    } catch (err) {
      console.error("Error loading employee folders:", err); // log any errors during fetch/parsing
    } finally {
      setLoading(false); // ensure loading is set to false at end
    }
  };

  /* ==========================================================
        GET FILE TYPE
  ========================================================== */

  /**
   * getFileType
   *
   * Determine file type by extension to support different UI actions.
   *
   * @param {string} fileName - name of the file including extension
   * @returns {'pdf'|'image'|'other'} fileType
   */
  const getFileType = (fileName) => {
    if (!fileName) return "other"; // if no filename, treat as other

    const extension = fileName.split(".").pop().toLowerCase(); // extract extension lowercased

    if (extension === "pdf") {
      return "pdf"; // pdf file type
    } else if (
      ["jpg", "jpeg", "png", "gif", "bmp", "webp", "svg"].includes(extension) // common image extensions
    ) {
      return "image"; // image type
    } else {
      return "other"; // fallback type for anything else
    }
  };

  /* ==========================================================
        OPEN A SUBFOLDER
  ========================================================== */

  /**
   * openFolder
   *
   * Pushes folder to history and sets it as current folder.
   *
   * @param {Object} folder - folder object to open
   */
  const openFolder = (folder) => {
    setFolderHistory((prev) => [...prev, folder]); // push folder onto history stack
    setCurrentFolder(folder); // set current folder state to the clicked folder
    setPath((prev) => [...prev, folder.name]); // append folder name to breadcrumb path
  };

  /* ==========================================================
        GO BACK
  ========================================================== */

  /**
   * goBack
   *
   * Navigates back to the previous folder using folderHistory.
   */
  const goBack = () => {
    if (folderHistory.length <= 1) return; // if at root or no previous, do nothing

    const newHistory = folderHistory.slice(0, -1); // remove last element
    const previous = newHistory[newHistory.length - 1]; // previous folder becomes last of newHistory

    setCurrentFolder(previous); // set previous as current folder
    setFolderHistory(newHistory); // update history without last

    const newPath = [...path]; // copy current path array
    newPath.pop(); // remove last breadcrumb element
    setPath(newPath); // update state with trimmed path
  };

  /* ==========================================================
        DOWNLOAD FILE (For non-PDF files)
  ========================================================== */

  /**
   * downloadFile
   *
   * Requests file blob from backend and triggers browser download.
   *
   * @param {Object} file - file object containing name and path
   * @returns {Promise<void>}
   */
  const downloadFile = async (file) => {
    try {
      setViewingFile(file.name); // mark this file as being viewed/downloading to disable UI

      const jwtToken = Cookies.get("HRJwtToken"); // read JWT token for request headers

      const fileName = file.name || file.file_name; // determine filename from available keys
      const filePath = file.path || file.file_path; // determine path from available keys

      // Extract directory path (remove filename) for backend payload
      let folderPath = filePath; // start with filePath
      if (filePath) {
        const pathParts = filePath.split("/"); // split by slash
        if (pathParts.length > 1) {
          pathParts.pop(); // drop filename portion
          folderPath = pathParts.join("/"); // re-join to form folder path
        }
      }

      const payloadToEncrypt = {
        token: "HRFGVJISOVp1fncC", // static token required by backend
        P_id: session_id, // session id for authorization context
        file_name: fileName, // filename to fetch
        file_path: folderPath, // folder path where file is stored
      };

      const encryptedPayload = await encryptPayloadForGo(payloadToEncrypt); // encrypt payload for API

      const requestBody = { Data: encryptedPayload }; // shape expected by backend

      // call file download endpoint; expect blob response
      const response = await axios.post(
        "https://wftest1.iitm.ac.in:5555/FileDownload", // download endpoint
        requestBody, // encrypted body
        {
          responseType: "blob", // important: return a blob for downloads
          headers: {
            "Content-Type": "application/json", // content type header
            Authorization: `Bearer ${jwtToken}`, // send JWT token
          },
        }
      );

      // Create blob from response data
      const blob = new Blob([response.data]); // wrap response data into Blob
      const url = window.URL.createObjectURL(blob); // create object URL from blob
      const link = document.createElement("a"); // create temporary anchor element
      link.href = url; // set href to object URL
      link.setAttribute("download", fileName); // instruct browser to download with given filename
      document.body.appendChild(link); // append anchor to DOM
      link.click(); // trigger click to start download
      link.remove(); // remove anchor from DOM
      window.URL.revokeObjectURL(url); // revoke created object URL to free memory
    } catch (err) {
      console.error("File download error:", err); // log error for debugging
      alert("Failed to download file. Please try again."); // notify user with alert
    } finally {
      setViewingFile(null); // reset viewingFile state to re-enable UI
    }
  };

  /* ==========================================================
        HANDLE FILE VIEW - For PDF files only (and images)
  ========================================================== */

  /**
   * handleViewFile
   *
   * Downloads file blob from backend and either previews PDFs/images or
   * triggers download for other file types.
   *
   * @param {Object} file - file object probably containing file_name/file_path
   * @returns {Promise<void>}
   */
  const handleViewFile = async (file) => {
    try {
      setViewingFile(file.name); // disable UI for this filename while processing

      const jwtToken = Cookies.get("HRJwtToken"); // read JWT token for auth

      const fileName = file.name || file.file_name; // determine file name to request
      const filePath = file.path || file.file_path; // determine path to request
      const fileType = getFileType(fileName); // infer file type for subsequent handling

      // Extract directory path (remove filename) similar to downloadFile
      let folderPath = filePath;
      if (filePath) {
        const pathParts = filePath.split("/");
        if (pathParts.length > 1) {
          pathParts.pop();
          folderPath = pathParts.join("/");
        }
      }

      const payloadToEncrypt = {
        token: "HRFGVJISOVp1fncC", // static token
        P_id: session_id, // session id
        file_name: fileName, // filename to fetch
        file_path: folderPath, // folder path
      };

      const encryptedPayload = await encryptPayloadForGo(payloadToEncrypt); // encrypt request payload

      const requestBody = { Data: encryptedPayload }; // expected body shape for API

      // Request file as blob from backend
      const response = await axios.post(
        "https://wftest1.iitm.ac.in:5555/FileDownload", // download endpoint
        requestBody, // body
        {
          responseType: "blob", // ask axios for a blob response
          headers: {
            "Content-Type": "application/json", // header
            Authorization: `Bearer ${jwtToken}`, // jwt header
          },
        }
      );

      // FIX: Explicitly set MIME type for PDF to ensure Chrome renders it correctly
      let blob;
      if (fileType === "pdf") {
        // Force content type to 'application/pdf' since some backends may return generic blob types
        blob = new Blob([response.data], { type: "application/pdf" });
      } else {
        // For images and other types, create a blob without forcing the type
        blob = new Blob([response.data]);
      }

      // Generate object URL for preview or download
      const fileUrl = window.URL.createObjectURL(blob);

      // If PDF or image, open preview dialog; otherwise start download
      if (fileType === "pdf" || fileType === "image") {
        setPreviewDialog({
          open: true, // show preview dialog
          file: file, // file metadata
          fileUrl: fileUrl, // object URL for preview content
          fileType: fileType, // type for Preview component to render appropriately
        });
      } else {
        // For other file types, trigger download directly using object URL
        const link = document.createElement("a"); // create anchor
        link.href = fileUrl; // set to object URL
        link.setAttribute("download", fileName); // set filename for download
        document.body.appendChild(link); // append to DOM
        link.click(); // trigger download
        link.remove(); // clean up anchor
        window.URL.revokeObjectURL(fileUrl); // revoke URL to free memory
      }
    } catch (err) {
      console.error("File view error:", err); // log error
      alert("Failed to open file. Please try again."); // user-facing error
    } finally {
      setViewingFile(null); // reset viewing status
    }
  };

  /* ==========================================================
        CLOSE PREVIEW DIALOG
  ========================================================== */

  /**
   * handleClosePreview
   *
   * Close the preview dialog and revoke object URL to free resources.
   */
  const handleClosePreview = () => {
    if (previewDialog.fileUrl) {
      window.URL.revokeObjectURL(previewDialog.fileUrl); // revoke the blob URL if present
    }
    setPreviewDialog({
      open: false, // close dialog
      file: null, // clear file
      fileUrl: null, // clear URL
      fileType: null, // clear type
    });
  };

  /* ==========================================================
        CLOSE IMAGE DIALOG
  ========================================================== */

  /**
   * handleCloseImageDialog
   *
   * Close image dialog and revoke associated object URL.
   */
  const handleCloseImageDialog = () => {
    if (imageDialog.imageUrl) {
      window.URL.revokeObjectURL(imageDialog.imageUrl); // revoke image blob URL
    }
    setImageDialog({
      open: false, // set closed
      imageUrl: null, // clear URL
      fileName: null, // clear file name
    });
  };

  /* ==========================================================
        GET FILE ICON
  ========================================================== */

  /**
   * getFileIcon
   *
   * Returns a JSX icon component appropriate for the given filename.
   *
   * @param {string} fileName - file name to infer icon
   * @returns {JSX.Element} Icon element
   */
  const getFileIcon = (fileName) => {
    if (!fileName) return <Description sx={{ fontSize: 55, color: "#555" }} />; // default doc icon if no name

    const fileType = getFileType(fileName); // determine type via extension

    if (fileType === "pdf") {
      return <PictureAsPdf sx={{ fontSize: 55, color: "#f44336" }} />; // red PDF icon
    } else if (fileType === "image") {
      return <ImageIcon sx={{ fontSize: 55, color: "#4caf50" }} />; // green image icon
    } else {
      return <Description sx={{ fontSize: 55, color: "#2196f3" }} />; // blue generic doc icon
    }
  };

  /* ==========================================================
        GET FILE ACTION BUTTON
  ========================================================== */

  /**
   * getFileActionButton
   *
   * Renders action button for a file that either previews or downloads it.
   *
   * @param {Object} file - file object metadata
   * @returns {JSX.Element} button element
   */
  const getFileActionButton = (file) => {
    const fileName = file.name || file.file_name; // determine displayed filename
    const fileType = getFileType(fileName); // compute file type for conditional behavior
    const isViewing = viewingFile === fileName; // whether this file is currently being processed

    // For PDF show view/popup; for others we share same button which triggers view handler
    if (fileType === "pdf") {
      return (
        <Button
          size="small" // small size button
          variant="contained" // raised contained button style
          color="primary" // primary color theme
          startIcon={
            isViewing ? <CircularProgress size={16} /> : <Visibility /> // spinner while opening else visibility icon
          }
          onClick={() => handleViewFile(file)} // on click call view handler
          disabled={isViewing} // disable button while processing
          sx={{
            flex: 1, // allow button to flex inside layout box
            minWidth: "80px", // minimum width
          }}
        >
          {isViewing ? "Opening..." : "View"} {/* dynamic label */}
        </Button>
      );
    } else {
      // For images / other types share the same UI; handleViewFile will decide preview vs download
      return (
        <Button
          size="small"
          variant="contained"
          color="primary"
          startIcon={
            isViewing ? <CircularProgress size={16} /> : <Visibility /> // spinner or visibility icon
          }
          onClick={() => handleViewFile(file)} // call view handler (handles images + others)
          disabled={isViewing} // disable while processing
          sx={{
            flex: 1,
            minWidth: "80px",
          }}
        >
          {isViewing ? "Opening..." : "View"} {/* dynamic label */}
        </Button>
      );
    }
  };

  /* ==========================================================
        UI CONTENT RENDER
  ========================================================== */

  /**
   * renderContent
   *
   * Returns the main content area depending on loading state and data presence.
   *
   * @returns {JSX.Element} content JSX
   */
  const renderContent = () => {
    if (loading) {
      return (
        <Box sx={{ textAlign: "center", py: 4 }}>
          {" "}
          {/* centered loader container */}
          <CircularProgress /> {/* spinner */}
          <Typography sx={{ mt: 2 }}>
            Loading documents for {employeeId}...{" "}
            {/* loading message with employee id */}
          </Typography>
        </Box>
      );
    }

    if (!currentFolder) {
      return (
        <Box sx={{ textAlign: "center", py: 4 }}>
          {" "}
          {/* empty state when no folder loaded */}
          <Typography>No Documents Available for: {employeeId}</Typography>
        </Box>
      );
    }

    return (
      <>
        <Grid container spacing={3}>
          {" "}
          {/* grid container for folders/files */}
          {/* SHOW SUBFOLDERS DIRECTLY */}
          {currentFolder.folders?.map(
            (
              folder // iterate over currentFolder.folders if present
            ) => (
              <Grid item xs={6} sm={4} md={3} key={folder.id}>
                {" "}
                {/* responsive grid item with unique key */}
                <Box
                  onClick={() => openFolder(folder)} // clicking folder opens it
                  sx={{
                    p: 2, // padding
                    textAlign: "center", // center text
                    cursor: "pointer", // pointer cursor to indicate clickability
                    borderRadius: 2, // rounded corners
                    minHeight: "150px", // minimum height for visual balance
                    display: "flex", // flex layout for vertical centering
                    flexDirection: "column", // column direction so icon on top then name
                    justifyContent: "center", // center vertically
                    alignItems: "center", // center horizontally
                    "&:hover": {
                      background: "#f0f7ff", // gentle hover background
                      boxShadow: 1.5, // small raise on hover
                      transform: "translateY(-1px)", // lift on hover
                      borderColor: "#e6f3ffff", // subtle border color change on hover
                    },
                  }}
                >
                  <Folder sx={{ fontSize: 100, color: "#fbbc04" }} />{" "}
                  {/* folder icon */}
                  <Typography
                    sx={{
                      mt: 1, // margin top
                      fontWeight: 600, // bolder font weight
                      fontSize: "0.95rem", // slightly larger font
                      textAlign: "center", // center align the folder name
                    }}
                  >
                    {folder.name} {/* displayed folder name */}
                  </Typography>
                </Box>
              </Grid>
            )
          )}
          {/* SHOW FILES IN CURRENT FOLDER */}
          {currentFolder.files?.map((file) => {
            // iterate over files in current folder
            const fileName = file.name || file.file_name; // determine filename for display and operations

            return (
              <Grid item xs={6} sm={4} md={3} key={file.id}>
                {" "}
                {/* grid item per file with key */}
                <Box
                  sx={{
                    p: 2, // padding
                    textAlign: "center", // center content
                    borderRadius: 2, // rounded corners
                    border: "1px solid #e0e0e0", // subtle border
                    minHeight: "180px", // maintain min height for consistent card size
                    display: "flex", // flex layout to space out icon/name/button
                    flexDirection: "column", // stack vertically
                    justifyContent: "space-between", // make sure icon, name, actions are spaced
                    alignItems: "center", // center horizontally
                  }}
                >
                  {getFileIcon(fileName)} {/* icon based on file extension */}
                  <Typography
                    sx={{
                      mt: 1, // top margin
                      mb: 2, // bottom margin
                      fontWeight: 500, // medium weight
                      fontSize: "0.85rem", // smaller font
                      maxWidth: "100%", // prevent overflow
                      overflow: "hidden", // hide overflow
                      textOverflow: "ellipsis", // show ellipsis for long names
                      whiteSpace: "nowrap", // single-line truncation
                    }}
                    title={fileName} // show full filename on hover
                  >
                    {fileName} {/* displayed filename */}
                  </Typography>
                  <Box
                    sx={{
                      display: "flex", // horizontal layout for buttons
                      gap: 1, // gap between buttons
                      width: "100%", // full width container for balanced alignment
                      justifyContent: "center", // center buttons horizontally
                    }}
                  >
                    {getFileActionButton(file)}{" "}
                    {/* render file action button */}
                  </Box>
                </Box>
              </Grid>
            );
          })}
          {/* EMPTY STATE - Only show if no folders AND no files */}
          {(!currentFolder.folders || currentFolder.folders.length === 0) &&
            (!currentFolder.files || currentFolder.files.length === 0) && ( // condition: no folders AND no files
              <Grid item xs={12}>
                <Box
                  sx={{
                    textAlign: "center", // center content
                    py: 8, // vertical padding for empty state visual
                  }}
                >
                  <Folder sx={{ fontSize: 155, color: "#fbbc04", mb: 2 }} />{" "}
                  {/* large folder icon */}
                  <Typography variant="h6" color="text.secondary">
                    No documents found for {employeeId} {/* empty message */}
                  </Typography>
                </Box>
              </Grid>
            )}
        </Grid>

        {/* PDF PREVIEW DIALOG - Only for PDF files */}
        {previewDialog.open && ( // conditional render of dialog only when previewDialog.open is true
          <Dialog
            open={previewDialog.open} // control open state
            onClose={handleClosePreview} // close handler
            maxWidth="lg" // large max width
            fullWidth // take full width up to maxWidth
            fullScreen // show fullScreen for better readability on small devices (keeps consistent behavior)
          >
            <DialogContent sx={{ p: 0 }}>
              {" "}
              {/* dialog content with zero padding to let preview fill space */}
              <Preview
                onBack={handleClosePreview} // callback to close preview when back pressed inside Preview component
                fileUrl={previewDialog.fileUrl} // pass object URL for preview
                fileType={previewDialog.fileType} // pass file type to help Preview decide rendering approach
              />
            </DialogContent>
          </Dialog>
        )}
      </>
    );
  };

  // render main component JSX
  return (
    <Box p={3}>
      {" "}
      {/* padding around the card */}
      <DependentSectionCard color={color}>
        {" "}
        {/* colored card wrapper using provided color prop */}
        <Box display="flex" alignItems="center" mb={2}>
          {" "}
          {/* header row for back button */}
          {/* Show back button if we're not at root */}
          {path.length > 1 && <BackButton onClick={goBack} />}{" "}
          {/* display BackButton only if path depth > 1 */}
        </Box>
        {renderContent()}{" "}
        {/* main content container returned from renderContent() */}
      </DependentSectionCard>
    </Box>
  );
};

export default DocumentsMain; // export component as default
