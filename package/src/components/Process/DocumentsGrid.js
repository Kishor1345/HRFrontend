/**
 * @file DocumentGrid.js
 * @description
 * React component for displaying and managing document uploads in a table format.
 * UI redesigned to match the clean, minimal table design from the reference image.
 * @module DocumentGrid
 * @author Rakshana
 * @date 06/12/2025
 * @since 2.0.0
 */

import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  Stack,
  Typography,
  IconButton,
  Tooltip,
  Box,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  LinearProgress,
  Button,
  Skeleton,
  useMediaQuery,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  Alert,
  InputAdornment,
  TablePagination,
} from "@mui/material";
import {
  Close as CloseIcon,
  CloudUploadOutlined,
  Add as AddIcon,
  DescriptionOutlined,
  InsertDriveFileOutlined,
  Save as SaveIcon,
  Cancel as CancelIcon,
  DeleteForeverOutlined,
  CheckCircle,
  ErrorOutline,
  PendingActions,
} from "@mui/icons-material";
import TextSnippetOutlinedIcon from "@mui/icons-material/TextSnippetOutlined";
import { useTheme, alpha, styled } from "@mui/material/styles";
import FeedbackAlert from "src/components/ui/Alert2";
import {
  decryptData,
  validateJsonData,
  isWebCryptoSupported,
  encryptPayloadForGo,
} from "src/components/Encryption/EncryptionKey";

const API_URL = "https://wftest1.iitm.ac.in:5555/FetchDocdetails";
const FILE_DOWNLOAD_API = "https://wftest1.iitm.ac.in:5555/FileDownload";
const FILE_UPLOAD_API = "https://wftest1.iitm.ac.in:5555/FileUpload";

/**
 * Retrieves the employee ID from browser cookies.
 * @returns {string|null} The employee ID if found, otherwise null.
 */
const getEmpIdFromCookies = () => {
  if (typeof document === "undefined") return null;
  const cookies = document.cookie.split(";");
  for (let cookie of cookies) {
    const [name, value] = cookie.trim().split("=");
    if (name === "EmpId") {
      return decodeURIComponent(value);
    }
  }
  return null;
};

/**
 * Sorts documents by mandatory status first, then by document type alphabetically.
 * @param {Array<Object>} docs - Array of document objects.
 * @returns {Array<Object>} Sorted array of documents.
 */
const sortDocuments = (docs) => {
  return [...docs].sort((a, b) => {
    if (a.isMandatory && !b.isMandatory) return -1;
    if (!a.isMandatory && b.isMandatory) return 1;
    return a.documentType.localeCompare(b.documentType);
  });
};

/**
 * Validates a file against size and type constraints.
 * @param {File|null} file - The file to validate.
 * @param {string} allowedTypesStr - Comma-separated string of allowed file types (e.g., "pdf,image").
 * @param {number} maxSizeMB - Maximum file size in MB.
 * @returns {Object} Validation result with `valid` boolean and `msg` string.
 */
const validateFile = (file, allowedTypesStr, maxSizeMB) => {
  if (!file) return { valid: false, msg: "No file selected" };
  const fileSizeMB = file.size / (1024 * 1024);
  if (fileSizeMB > maxSizeMB) {
    return {
      valid: false,
      msg: `File exceeds maximum size of ${maxSizeMB} MB`,
    };
  }
  if (allowedTypesStr && allowedTypesStr !== "*") {
    const fileExt = file.name.split(".").pop().toLowerCase();
    const allowed = allowedTypesStr
      .toLowerCase()
      .split(",")
      .map((t) => t.trim().replace(".", ""));
    const isImage = file.type.startsWith("image/");
    if (allowed.includes("image") && isImage) return { valid: true };

    if (!allowed.includes(fileExt)) {
      return {
        valid: false,
        msg: `Invalid file type. Allowed: ${allowedTypesStr}`,
      };
    }
  }

  return { valid: true };
};

/**
 * Styled components matching the reference image
 */
const MinimalTableContainer = styled(TableContainer)(({ theme }) => ({
  borderRadius: 8,
  border: `1px solid ${theme.palette.divider}`,
  overflow: "hidden",
  boxShadow: "none",
  backgroundColor: theme.palette.background.paper,
}));

const MinimalTableHead = styled(TableHead, {
  shouldForwardProp: (prop) => prop !== "headerBgColor",
})(({ theme, headerBgColor }) => ({
  backgroundColor: headerBgColor || alpha(theme.palette.grey[50], 0.8),
  "& .MuiTableCell-root": {
    padding: theme.spacing(1.5, 2),
    fontSize: "0.8125rem",
    fontWeight: 600,
    color: "#fff",
    borderBottom: `1px solid ${theme.palette.divider}`,
    textTransform: "uppercase",
    letterSpacing: "0.5px",
    "&:first-of-type": {
      paddingLeft: theme.spacing(3),
    },
    "&:last-of-type": {
      paddingRight: theme.spacing(3),
    },
  },
}));

const MinimalTableRow = styled(TableRow)(({ theme }) => ({
  "& .MuiTableCell-root": {
    padding: theme.spacing(2),
    fontSize: "0.875rem",
    color: theme.palette.text.primary,
    borderBottom: `1px solid ${theme.palette.divider}`,
    "&:first-of-type": {
      paddingLeft: theme.spacing(3),
    },
    "&:last-of-type": {
      paddingRight: theme.spacing(3),
    },
  },
  "&:hover": {
    backgroundColor: alpha(theme.palette.grey[50], 0.5),
  },
  "&:last-child .MuiTableCell-root": {
    borderBottom: "none",
  },
}));

const StatusBadge = styled(Box, {
  shouldForwardProp: (prop) => prop !== "status",
})(({ theme, status }) => ({
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  padding: theme.spacing(0.25, 1),
  borderRadius: 12,
  fontSize: "0.75rem",
  fontWeight: 500,
  height: 24,
  minWidth: 80,
  ...(status === "uploaded" && {
    backgroundColor: alpha(theme.palette.success.main, 0.1),
    color: theme.palette.success.dark,
    border: `1px solid ${alpha(theme.palette.success.main, 0.2)}`,
  }),
  ...(status === "pending" && {
    backgroundColor: alpha(theme.palette.warning.main, 0.1),
    color: theme.palette.warning.dark,
    border: `1px solid ${alpha(theme.palette.warning.main, 0.2)}`,
  }),
  ...(status === "missing" && {
    backgroundColor: alpha(theme.palette.error.main, 0.1),
    color: theme.palette.error.dark,
    border: `1px solid ${alpha(theme.palette.error.main, 0.2)}`,
  }),
  ...(status === "failed" && {
    backgroundColor: alpha(theme.palette.error.main, 0.1),
    color: theme.palette.error.dark,
    border: `1px solid ${alpha(theme.palette.error.main, 0.2)}`,
  }),
}));

const CompactUploadZone = styled(Box)(
  ({ theme, hasFile, isDragging, disabled }) => ({
    border: `1px dashed ${
      disabled
        ? theme.palette.action.disabled
        : isDragging
        ? theme.palette.primary.main
        : hasFile
        ? theme.palette.success.main
        : theme.palette.divider
    }`,
    borderRadius: 6,
    padding: theme.spacing(1),
    backgroundColor: hasFile
      ? alpha(theme.palette.success.main, 0.02)
      : alpha(theme.palette.background.paper, 0.5),
    cursor: disabled ? "not-allowed" : hasFile ? "default" : "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    minHeight: 40,
    width: "100%",
    transition: "all 0.2s ease",
    opacity: disabled ? 0.5 : 1,
    "&:hover": !disabled &&
      !hasFile && {
        borderColor: theme.palette.primary.main,
        backgroundColor: alpha(theme.palette.primary.main, 0.02),
      },
  })
);

/**
 * UploadAction component for handling file selection, drag-and-drop, and validation.
 * @component
 */
const UploadAction = ({
  onFileSelect,
  selectedFile,
  onError,
  compact = false,
  allowedTypes = "pdf",
  maxSizeMB = 5,
  disabled = false,
}) => {
  const [uploading, setUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef(null);

  const hasFile = !!selectedFile;
  const fileName = selectedFile ? selectedFile.name : "";
  const acceptString = allowedTypes
    ? allowedTypes
        .split(",")
        .map((t) => (t.trim().startsWith(".") ? t : `.${t}`))
        .join(",")
    : "*";

  const handleFileSelect = (file) => {
    if (disabled || !file) return;
    setUploading(true);
    const validation = validateFile(file, allowedTypes, maxSizeMB);
    if (!validation.valid) {
      if (onError) onError(validation.msg);
      setUploading(false);
      return;
    }

    setTimeout(() => {
      onFileSelect(file);
      setUploading(false);
    }, 600);
  };

  const handleRemove = (e) => {
    e.stopPropagation();
    if (disabled) return;
    onFileSelect(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const handleDragOver = (e) => {
    if (disabled) return;
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    if (disabled) return;
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    if (disabled) return;
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const droppedFile = e.dataTransfer.files[0];
      handleFileSelect(droppedFile);
      e.dataTransfer.clearData();
    }
  };

  const handleClick = () => {
    if (disabled) return;
    if (!hasFile && inputRef.current) {
      inputRef.current.click();
    }
  };

  return (
    <CompactUploadZone
      onClick={handleClick}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      hasFile={hasFile}
      isDragging={isDragging}
      disabled={disabled}
    >
      <input
        ref={inputRef}
        type="file"
        hidden
        accept={acceptString}
        onChange={(e) => handleFileSelect(e.target.files[0])}
        disabled={disabled}
      />
      {uploading && (
        <LinearProgress
          sx={{ position: "absolute", top: 0, left: 0, right: 0, height: 2 }}
        />
      )}

      {hasFile ? (
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          spacing={1}
          sx={{ width: "100%" }}
        >
          <Stack
            direction="row"
            alignItems="center"
            spacing={1}
            sx={{ overflow: "hidden", flex: 1 }}
          >
            <InsertDriveFileOutlined sx={{ fontSize: 16, opacity: 0.7 }} />
            <Typography
              variant="caption"
              noWrap
              sx={{ fontSize: "0.75rem", flex: 1 }}
            >
              {fileName}
            </Typography>
          </Stack>
          <IconButton
            size="small"
            onClick={handleRemove}
            sx={{ p: 0.25, ml: 0.5 }}
            disabled={disabled}
          >
            <CloseIcon sx={{ fontSize: 16 }} />
          </IconButton>
        </Stack>
      ) : (
        <Stack direction="row" spacing={0.5} alignItems="center">
          <CloudUploadOutlined sx={{ fontSize: 16, opacity: 0.6 }} />
          <Typography variant="caption" sx={{ fontSize: "0.75rem" }}>
            {disabled ? "Read Only" : "Upload"}
          </Typography>
        </Stack>
      )}
    </CompactUploadZone>
  );
};

/**
 * DocumentGrid main component with UI matching the reference image.
 * @component
 */
const DocumentGrid = ({
  color = "#1976d2",
  apiPayload,
  onSubmitStateChange,
  compact = false,
  showHeader = true,
}) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const [loading, setLoading] = useState(true);
  const [documents, setDocuments] = useState([]);
  const [availableDocTypes, setAvailableDocTypes] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitProgress, setSubmitProgress] = useState(0);

  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewData, setPreviewData] = useState({
    url: null,
    type: null,
    name: "",
  });

  const [isAdding, setIsAdding] = useState(false);
  const [newDocName, setNewDocName] = useState("");
  const [newDocFile, setNewDocFile] = useState(null);
  const [selectedAvailableDoc, setSelectedAvailableDoc] = useState(null);

  const [toast, setToast] = useState({
    open: false,
    message: "",
    severity: "info",
  });

  const showToast = useCallback(
    (message, severity = "info") => setToast({ open: true, message, severity }),
    []
  );

  const handleCloseToast = useCallback(
    () => setToast((prev) => ({ ...prev, open: false })),
    []
  );

  const pendingCount = documents.filter((d) => d.status === "pending").length;
  const hasPending = pendingCount > 0;
  const missingMandatoryDocs = documents.filter(
    (d) => d.isMandatory && (d.status === "missing" || !d.file)
  );
  const isMissingMandatory = missingMandatoryDocs.length > 0;
  const isSubmitDisabled = isSubmitting || !hasPending || isMissingMandatory;
  const filteredDocuments = documents.filter((doc) =>
    doc.documentType.toLowerCase().includes(searchQuery.toLowerCase())
  );
  const paginatedDocuments = filteredDocuments.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage
  );

  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  /**
   * Handles batch upload of pending documents.
   */
  const handleBatchUpload = useCallback(async () => {
    if (!apiPayload) {
      showToast("Missing API Payload", "error");
      return;
    }

    const pendingDocs = documents.filter(
      (doc) => doc.rawFile instanceof File && doc.status === "pending"
    );
    if (pendingDocs.length === 0) {
      showToast("No pending documents to upload", "info");
      return;
    }

    setIsSubmitting(true);
    setSubmitProgress(0);

    const employeeId =
      getEmpIdFromCookies() ||
      apiPayload.employee_id ||
      apiPayload.empid ||
      apiPayload.P_id ||
      "unknown";

    try {
      const uploadPromises = pendingDocs.map(async (doc, index) => {
        if (doc.documentReadWrite === 1) {
          return { ...doc, status: "uploaded" };
        }

        const { CurrentActivity, ...restPayload } = apiPayload;

        const uploadPayload = {
          ...restPayload,
          token: "HRFGVJISOVp1fncC",
          category: "ongoing",
        };

        const formData = new FormData();
        let finalFileName = doc.file.name;

        if (doc.isOtherDocument || doc.fileNameFormat) {
          const originalExt = doc.file.name.split(".").pop();
          let nameBase;

          if (doc.isOtherDocument) {
            const docName = doc.documentType
              .toLowerCase()
              .replace(/\s+/g, "_")
              .replace(/_+/g, "_")
              .replace(/[^a-z0-9_]/g, "");
            nameBase = `${docName}_${employeeId}`;
          } else {
            nameBase = doc.fileNameFormat.replace(/<[^>]*>/, employeeId);
          }

          finalFileName = `${nameBase}.${originalExt}`;
        }

        formData.append("file", doc.rawFile, finalFileName);

        const encryptedPayload = await encryptPayloadForGo(uploadPayload);
        formData.append("Data", encryptedPayload);

        const response = await fetch(FILE_UPLOAD_API, {
          method: "POST",
          body: formData,
        });

        if (!response.ok) {
          throw new Error(
            `Upload failed for ${doc.documentType}: ${response.statusText}`
          );
        }

        const encryptedResponse = await response.json();
        const decryptedData = await decryptData(encryptedResponse?.Data);
        const parsedData = validateJsonData(decryptedData)
          ? decryptedData
          : JSON.parse(decryptedData);

        let uploadedFilePath = "";
        let uploadedFileName = finalFileName;

        if (
          parsedData.Data &&
          parsedData.Data.files &&
          parsedData.Data.files.length > 0
        ) {
          uploadedFilePath = parsedData.Data.files[0].file_path || "";
          uploadedFileName =
            parsedData.Data.files[0].file_name || finalFileName;
        } else {
          uploadedFilePath = parsedData.Data.file_path || "";
          uploadedFileName = parsedData.Data.file_name || finalFileName;
        }

        return {
          ...doc,
          filePath: uploadedFilePath,
          file: { name: uploadedFileName },
          status: "uploaded",
          uploadDate: new Date().toLocaleDateString("en-GB"),
        };
      });

      const results = await Promise.allSettled(uploadPromises);

      let successCount = 0;
      const updatedDocs = documents.map((doc) => {
        const pendingIndex = pendingDocs.findIndex((p) => p.id === doc.id);
        if (pendingIndex !== -1) {
          const result = results[pendingIndex];
          if (result.status === "fulfilled") {
            successCount++;
            return result.value;
          } else {
            return { ...doc, status: "failed" };
          }
        }
        return doc;
      });

      setDocuments(updatedDocs);
      setSubmitProgress(100);

      if (successCount === pendingDocs.length) {
        showToast(`Successfully uploaded ${successCount} documents`, "success");
      } else {
        showToast(
          `Uploaded ${successCount}/${pendingDocs.length} documents. Check console for errors.`,
          "warning"
        );
      }
    } catch (err) {
      showToast("Batch upload failed", "error");
    } finally {
      setIsSubmitting(false);
      setTimeout(() => setSubmitProgress(0), 1000);
    }
  }, [
    apiPayload,
    documents,
    showToast,
    setDocuments,
    setSubmitProgress,
    setIsSubmitting,
  ]);
  useEffect(() => {
    if (onSubmitStateChange) {
      onSubmitStateChange({
        onClick: handleBatchUpload,
        disabled: isSubmitDisabled,
        isSubmitting,
        pendingCount,
      });
    }
  }, [isSubmitDisabled, isSubmitting, pendingCount]);

  /**
   * Fetches documents from API.
   */
  useEffect(() => {
    const controller = new AbortController();
    const signal = controller.signal;

    const fetchDocuments = async () => {
      if (!apiPayload) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        if (!isWebCryptoSupported())
          throw new Error("Encryption not supported in this browser");

        const encryptedPayload = await encryptPayloadForGo(apiPayload);

        const response = await fetch(API_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ Data: encryptedPayload }),
          signal: signal,
        });

        if (!response.ok) {
          throw new Error(`API Error: ${response.statusText}`);
        }

        const encryptedResponse = await response.json();
        const decryptedData = await decryptData(encryptedResponse?.Data);
        const parsedData = validateJsonData(decryptedData)
          ? decryptedData
          : JSON.parse(decryptedData);

        const records = parsedData.Data.Records || [];

        if (!signal.aborted) {
          const tableDocs = [];
          const dropdownDocs = [];

          records.forEach((r, index) => {
            const hasFile = r.document_name && r.document_path;
            const isMandatory = r.is_mandatory === 1;
            const documentReadWrite = r.document_read_write;

            if (hasFile || isMandatory) {
              tableDocs.push({
                id: `doc-${index}-${Date.now()}`,
                documentType: r.doc_type,
                file: hasFile ? { name: r.document_name } : null,
                rawFile: null,
                filePath: hasFile ? r.document_path : null,
                uploadDate: hasFile
                  ? new Date().toLocaleDateString("en-GB")
                  : null,
                status: hasFile ? "uploaded" : "missing",
                isMandatory: isMandatory,
                documentReadWrite: documentReadWrite,
                fileNameFormat: r.file_name_format,
                isPhoto: r.allowed_file_types?.includes("image") || false,
                allowedFileTypes: r.allowed_file_types,
                maxSizeMB: r.doc_size_mb || 5,
              });
            } else if (documentReadWrite === 2) {
              dropdownDocs.push({
                doc_type: r.doc_type,
                is_mandatory: r.is_mandatory,
                file_name_format: r.file_name_format,
                isPhoto: r.allowed_file_types?.includes("image") || false,
                allowed_file_types: r.allowed_file_types,
                doc_size_mb: r.doc_size_mb || 5,
              });
            }
          });
          const sortedTableDocs = sortDocuments(tableDocs);

          setDocuments(sortedTableDocs);
          setAvailableDocTypes(dropdownDocs);
        }
      } catch (err) {
        if (err.name === "AbortError") return;

        if (!signal.aborted) {
          showToast(err.message || "Failed to load documents", "error");
        }
      } finally {
        if (!signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchDocuments();
    return () => {
      controller.abort();
    };
  }, [JSON.stringify(apiPayload), showToast]);

  /**
   * Handles previewing a document file.
   */
  const handlePreview = async (doc) => {
    if (doc.rawFile instanceof File) {
      const objectUrl = URL.createObjectURL(doc.rawFile);
      setPreviewData({
        url: objectUrl,
        type: doc.documentType,
        name: doc.rawFile.name,
      });
      setPreviewOpen(true);
      return;
    }

    if (!apiPayload || !doc.filePath) {
      showToast("Unable to preview file", "error");
      return;
    }

    setPreviewLoading(true);
    try {
      const directoryPath = doc.filePath.replace(`/${doc.file.name}`, "");
      const downloadPayload = {
        token: "HRFGVJISOVp1fncC",
        P_id: apiPayload.P_id,
        file_name: doc.file.name,
        file_path: directoryPath,
      };

      const encryptedPayload = await encryptPayloadForGo(downloadPayload);

      const response = await fetch(FILE_DOWNLOAD_API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ Data: encryptedPayload }),
      });

      if (!response.ok) throw new Error("Download failed");

      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);

      setPreviewData({
        url: objectUrl,
        type: doc.documentType,
        name: doc.file.name,
      });
      setPreviewOpen(true);
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleClosePreview = () => {
    setPreviewOpen(false);
    if (previewData.url) URL.revokeObjectURL(previewData.url);
    setPreviewData({ url: null, type: null, name: "" });
  };

  const handleAddRow = () => {
    setIsAdding(true);
    setNewDocName("");
    setNewDocFile(null);
    setSelectedAvailableDoc(null);
  };

  const handleCancelAdd = () => {
    setIsAdding(false);
    setNewDocName("");
    setNewDocFile(null);
    setSelectedAvailableDoc(null);
  };

  const handleCategoryChange = (event) => {
    const value = event.target.value;

    if (value === "Others") {
      setNewDocName("");
      setSelectedAvailableDoc({
        doc_type: "Others",
        file_name_format: "others_<employee_id>",
        is_mandatory: 0,
        document_read_write: 2,
        isPhoto: false,
        allowed_file_types: "pdf",
        doc_size_mb: 5,
      });
    } else {
      const selectedObj = availableDocTypes.find((d) => d.doc_type === value);
      setNewDocName(value);
      setSelectedAvailableDoc(selectedObj);
      setNewDocFile(null);
    }
  };

  const handleCustomNameChange = (event) => {
    setNewDocName(event.target.value.trim() || "");
  };

  const handleSaveNewDoc = () => {
    if (selectedAvailableDoc?.doc_type === "Other") {
      if (!newDocName.trim()) {
        showToast("Please enter a document name", "error");
        return;
      }
    } else {
      if (!newDocName.trim()) {
        showToast("Please specify a document name", "error");
        return;
      }
    }

    if (!newDocFile) {
      showToast("Please upload the document file", "error");
      return;
    }
    const isOtherDocument = selectedAvailableDoc?.doc_type === "Other";

    const newDoc = {
      id: Date.now(),
      documentType: newDocName,
      file: newDocFile,
      rawFile: newDocFile,
      uploadDate: new Date().toLocaleDateString("en-GB"),
      status: "pending",
      filePath: null,
      isMandatory: selectedAvailableDoc?.is_mandatory === 1,
      documentReadWrite: 2,
      fileNameFormat: isOtherDocument
        ? "others_<employee_id>"
        : selectedAvailableDoc?.file_name_format,
      isPhoto: selectedAvailableDoc?.isPhoto,
      allowedFileTypes: selectedAvailableDoc?.allowed_file_types,
      maxSizeMB: selectedAvailableDoc?.doc_size_mb,
      isOtherDocument: isOtherDocument, // Add this flag to identify "Other" documents
    };

    const updatedDocs = sortDocuments([...documents, newDoc]);
    setDocuments(updatedDocs);
    if (!isOtherDocument) {
      setAvailableDocTypes((prev) =>
        prev.filter((d) => d.doc_type !== newDocName)
      );
    }

    handleCancelAdd();
    showToast("Document added (Pending Submit)", "success");
  };

  const handleRemoveRow = (rowId) => {
    const docToRemove = documents.find((d) => d.id === rowId);

    if (docToRemove && docToRemove.documentReadWrite === 1) {
      showToast("Cannot remove a read-only document.", "error");
      return;
    }

    if (window.confirm("Are you sure you want to remove this document?")) {
      setDocuments(documents.filter((d) => d.id !== rowId));

      if (docToRemove && docToRemove.documentType !== "Others") {
        const restoredAvailable = {
          doc_type: docToRemove.documentType,
          is_mandatory: docToRemove.isMandatory ? 1 : 0,
          file_name_format: docToRemove.fileNameFormat,
          isPhoto: docToRemove.isPhoto,
          allowed_file_types: docToRemove.allowedFileTypes,
          doc_size_mb: docToRemove.maxSizeMB,
        };

        const exists = availableDocTypes.some(
          (d) => d.doc_type === restoredAvailable.doc_type
        );
        if (!exists) {
          setAvailableDocTypes((prev) =>
            [...prev, restoredAvailable].sort((a, b) =>
              a.doc_type.localeCompare(b.doc_type)
            )
          );
        }
      }

      showToast("Document removed", "success");
    }
  };

  const handleDirectUpload = useCallback(
    (file, rowData) => {
      if (rowData.documentReadWrite === 1) {
        showToast(
          "This document is read-only and cannot be modified.",
          "error"
        );
        return;
      }

      if (file === null) {
        setTimeout(() => {
          const updatedDocs = documents.map((doc) => {
            if (doc.id === rowData.id) {
              return {
                ...doc,
                file: null,
                rawFile: null,
                status: "missing",
                uploadDate: null,
              };
            }
            return doc;
          });
          setDocuments(sortDocuments(updatedDocs));
          showToast(`Removed file for ${rowData.documentType}`, "info");
        }, 800);
        return;
      }

      if (!file) return;
      setTimeout(() => {
        const updatedDocs = documents.map((doc) => {
          if (doc.id === rowData.id) {
            return {
              ...doc,
              file: { name: file.name },
              rawFile: file,
              status: "pending",
              uploadDate: new Date().toLocaleDateString("en-GB"),
            };
          }
          return doc;
        });
        setDocuments(sortDocuments(updatedDocs));
        showToast(`Added ${rowData.documentType} for upload`, "success");
      }, 800);
    },
    [documents, showToast]
  );

  if (loading)
    return (
      <Box sx={{ width: "100%", p: isMobile ? 2 : 4 }}>
        <Paper sx={{ p: 2, borderRadius: 2 }}>
          <Skeleton variant="rectangular" height={400} />
        </Paper>
      </Box>
    );

  const isAddButtonDisabled =
    isAdding || isSubmitting || availableDocTypes.length === 0;

  return (
    <Box sx={{ width: "100%" }}>
      <FeedbackAlert
        open={toast.open}
        message={toast.message}
        severity={toast.severity}
        onClose={handleCloseToast}
      />

      {/* Header Section - Similar to reference image */}
      {showHeader && (
        <Box sx={{ mb: 3 }}>
          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="center"
            sx={{ mb: 2 }}
          >
            <Typography variant="h6" fontWeight={600}>
              Documents
            </Typography>
            <Button
              variant="contained"
              onClick={handleAddRow}
              disabled={isAddButtonDisabled}
              size="small"
              sx={{
                textTransform: "none",
                fontWeight: 500,
                borderRadius: 1,
                px: 2,
                background: color,
              }}
            >
              Add Document
            </Button>
          </Stack>
        </Box>
      )}

      {/* Main Table */}
      <MinimalTableContainer>
        <Table>
          <MinimalTableHead headerBgColor={color}>
            <TableRow>
              <TableCell width="35%" align="left">
                Document Name
              </TableCell>
              <TableCell width="15%" align="center">
                Status
              </TableCell>
              <TableCell width="25%" align="left">
                File Information
              </TableCell>
              <TableCell width="25%" align="center">
                Actions
              </TableCell>
            </TableRow>
          </MinimalTableHead>
          <TableBody>
            {paginatedDocuments.length === 0 && !isAdding ? (
              <MinimalTableRow>
                <TableCell colSpan={4} align="center" sx={{ py: 4 }}>
                  <Typography color="text.secondary">
                    No documents found
                  </Typography>
                </TableCell>
              </MinimalTableRow>
            ) : (
              paginatedDocuments.map((row) => {
                const isReadOnly = row.documentReadWrite === 1;
                const statusIcon = {
                  uploaded: <CheckCircle sx={{ fontSize: 14 }} />,
                  pending: <PendingActions sx={{ fontSize: 14 }} />,
                  missing: <ErrorOutline sx={{ fontSize: 14 }} />,
                }[row.status];

                return (
                  <MinimalTableRow key={row.id}>
                    <TableCell>
                      <Stack direction="row" alignItems="center" spacing={1.5}>
                        <DescriptionOutlined
                          sx={{ fontSize: 20, opacity: 0.7 }}
                        />
                        <Box>
                          <Typography variant="body2" fontWeight={500}>
                            {row.documentType}
                            {row.isMandatory && (
                              <Typography
                                component="span"
                                color="error"
                                sx={{ ml: 0.5 }}
                              >
                                *
                              </Typography>
                            )}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            Max: {row.maxSizeMB || 5}MB • Type:{" "}
                            {row.allowedFileTypes || "*"}
                            {isReadOnly && (
                              <Typography
                                component="span"
                                sx={{
                                  ml: 1,
                                  color: theme.palette.info.main,
                                  fontSize: "0.75rem",
                                }}
                              >
                                • Read Only
                              </Typography>
                            )}
                          </Typography>
                        </Box>
                      </Stack>
                    </TableCell>

                    <TableCell align="center">
                      <StatusBadge status={row.status}>
                        {row.status === "missing"
                          ? "Required"
                          : row.status === "uploaded"
                          ? "Uploaded"
                          : row.status === "pending"
                          ? "Pending"
                          : "Failed"}
                      </StatusBadge>
                    </TableCell>

                    <TableCell>
                      {row.status === "missing" ? (
                        <Typography
                          variant="body2"
                          color="text.secondary"
                          fontStyle="italic"
                        >
                          No file uploaded
                        </Typography>
                      ) : (
                        <Stack spacing={0.5}>
                          <Typography variant="body2" fontWeight={500}>
                            {row.file?.name || "Unknown File"}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {row.status === "pending"
                              ? "Pending Submit"
                              : row.uploadDate}
                          </Typography>
                        </Stack>
                      )}
                    </TableCell>

                    <TableCell align="center">
                      <Stack
                        direction="row"
                        spacing={1}
                        justifyContent="center"
                        alignItems="center"
                      >
                        <Box sx={{ width: 140 }}>
                          <UploadAction
                            allowedTypes={row.allowedFileTypes}
                            maxSizeMB={row.maxSizeMB}
                            selectedFile={row.file}
                            onError={(msg) => showToast(msg, "error")}
                            onFileSelect={(file) =>
                              handleDirectUpload(file, row)
                            }
                            disabled={isReadOnly || isSubmitting}
                          />
                        </Box>

                        {row.status !== "missing" &&
                          row.status !== "failed" && (
                            <Tooltip title="Preview">
                              <IconButton
                                size="small"
                                onClick={() => handlePreview(row)}
                                disabled={previewLoading}
                                sx={{ color: theme.palette.text.secondary }}
                              >
                                <TextSnippetOutlinedIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          )}

                        {!row.isMandatory && !isReadOnly && (
                          <Tooltip title="Remove">
                            <IconButton
                              size="small"
                              onClick={() => handleRemoveRow(row.id)}
                              disabled={isSubmitting}
                              sx={{ color: theme.palette.error.main }}
                            >
                              <DeleteForeverOutlined fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                      </Stack>
                    </TableCell>
                  </MinimalTableRow>
                );
              })
            )}

            {/* Add New Document Row */}
            {isAdding && (
              <MinimalTableRow
                sx={{ bgcolor: alpha(theme.palette.primary.main, 0.02) }}
              >
                <TableCell>
                  <Stack direction="row" spacing={1.5} alignItems="center">
                    <FormControl size="small" sx={{ minWidth: 180 }}>
                      <Select
                        value={
                          selectedAvailableDoc?.doc_type === "Others"
                            ? "Others"
                            : newDocName
                        }
                        onChange={handleCategoryChange}
                        displayEmpty
                        disabled={isSubmitting}
                        sx={{ fontSize: "0.875rem" }}
                      >
                        <MenuItem value="" disabled>
                          Select Document
                        </MenuItem>
                        {availableDocTypes.map((item) => (
                          <MenuItem key={item.doc_type} value={item.doc_type}>
                            {item.doc_type}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>

                    {selectedAvailableDoc?.doc_type === "Others" && (
                      <TextField
                        size="small"
                        placeholder="Document Name"
                        value={newDocName === "Others" ? "" : newDocName}
                        onChange={handleCustomNameChange}
                        disabled={isSubmitting}
                        sx={{ minWidth: 150 }}
                      />
                    )}
                  </Stack>
                </TableCell>

                <TableCell align="center">
                  <StatusBadge status="pending">New</StatusBadge>
                </TableCell>

                <TableCell>
                  {newDocFile ? (
                    <Typography variant="body2" fontWeight={500}>
                      {newDocFile.name}
                    </Typography>
                  ) : (
                    <Typography
                      variant="body2"
                      color="text.secondary"
                      fontStyle="italic"
                    >
                      Select file
                    </Typography>
                  )}
                </TableCell>

                <TableCell align="center">
                  <Stack
                    direction="row"
                    spacing={1}
                    justifyContent="center"
                    alignItems="center"
                  >
                    <Box sx={{ width: 140 }}>
                      <UploadAction
                        allowedTypes={selectedAvailableDoc?.allowed_file_types}
                        maxSizeMB={selectedAvailableDoc?.doc_size_mb}
                        selectedFile={newDocFile}
                        onError={(msg) => showToast(msg, "error")}
                        onFileSelect={(file) => setNewDocFile(file)}
                        disabled={isSubmitting}
                      />
                    </Box>

                    <Tooltip title="Save">
                      <IconButton
                        size="small"
                        color="success"
                        onClick={handleSaveNewDoc}
                        disabled={!newDocName || !newDocFile || isSubmitting}
                      >
                        <SaveIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>

                    <Tooltip title="Cancel">
                      <IconButton
                        size="small"
                        color="error"
                        onClick={handleCancelAdd}
                        disabled={isSubmitting}
                      >
                        <CancelIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </Stack>
                </TableCell>
              </MinimalTableRow>
            )}
          </TableBody>
        </Table>
      </MinimalTableContainer>

      {/* Pagination - Exactly like reference image */}
      <TablePagination
        component="div"
        count={filteredDocuments.length}
        page={page}
        onPageChange={handleChangePage}
        rowsPerPage={rowsPerPage}
        onRowsPerPageChange={handleChangeRowsPerPage}
        rowsPerPageOptions={[5, 10, 25]}
        sx={{
          borderTop: `1px solid ${theme.palette.divider}`,
          "& .MuiTablePagination-toolbar": {
            minHeight: 52,
          },
          "& .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows":
            {
              fontSize: "0.875rem",
            },
        }}
      />

      {/* Progress Indicator */}
      {isSubmitting && (
        <Box sx={{ mt: 2 }}>
          <LinearProgress
            variant="determinate"
            value={submitProgress}
            sx={{ borderRadius: 1, height: 6 }}
          />
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ mt: 0.5, display: "block" }}
          >
            Uploading {pendingCount} documents... {submitProgress}%
          </Typography>
        </Box>
      )}

      {/* Preview Dialog */}
      <Dialog
        open={previewOpen}
        onClose={handleClosePreview}
        maxWidth="md"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: 2,
            maxHeight: "90vh",
          },
        }}
      >
        <DialogTitle sx={{ pb: 1 }}>
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
          >
            <Typography variant="h6" fontWeight={600}>
              Document Preview
            </Typography>
            <IconButton onClick={handleClosePreview} size="small">
              <CloseIcon />
            </IconButton>
          </Stack>
        </DialogTitle>

        <DialogContent sx={{ p: 0, overflow: "hidden" }}>
          {previewData.url ? (
            <Box
              component="iframe"
              src={previewData.url}
              title="PDF Preview"
              sx={{
                width: "100%",
                height: "75vh",
                border: "none",
                bgcolor: alpha(theme.palette.common.black, 0.02),
              }}
            />
          ) : (
            <Box
              display="flex"
              justifyContent="center"
              alignItems="center"
              height="400px"
            >
              <CircularProgress />
            </Box>
          )}
        </DialogContent>
      </Dialog>
    </Box>
  );
};

export default DocumentGrid;
