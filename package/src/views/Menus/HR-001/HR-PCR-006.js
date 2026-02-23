/**
 * @file TextEdit.js
 * @fileoverview 
 * A rich text editor component based on React Quill and Quill Better Table.
 * Provides advanced text formatting, list management, and enhanced table support.
 * Customizes the standard Quill appearance with specific styling for office orders.
 * 
 * Key Features:
 * - Integration with quill-better-table for complex table operations.
 * - Read-only mode for viewing document content.
 * - Automatic conversion of ordered lists to unordered lists for specific template consistency.
 * - Responsive CSS for tables, code blocks, and blockquotes.
 * 
 * @module TextEdit
 * @version 1.0.0
 * @author Susmitha
 * @modifiedby Rovita
 * @modifiedon 21-11-2025
 */

import React, { useState, useEffect } from "react";
import ReactQuill, { Quill } from "react-quill-new";
import "react-quill-new/dist/quill.snow.css";
import QuillBetterTable from "quill-better-table";
import "quill-better-table/dist/quill-better-table.css";

/** 
 * Register the advanced table module with the Quill global instance.
 * The 'true' flag ensures the module is registered globally for all instances.
 */
Quill.register(
  {
    "modules/better-table": QuillBetterTable,
  },
  true
);

/**
 * TextEdit rich text editor component.
 * 
 * @param {Object} props - Component props.
 * @param {string} [props.value=""] - Initial HTML content for the editor.
 * @param {function} props.onChange - Callback executed whenever the content changes.
 * @param {boolean} [props.readOnly=false] - If true, disables editing and hides the toolbar.
 * @returns {JSX.Element} The rendered Rich Text Editor.
 */
const TextEdit = ({ value = "", onChange, readOnly = false }) => {
  /** 
   * @type {[string, React.Dispatch<React.SetStateAction<string>>]} 
   * Internal state to manage the current HTML string within the editor.
   */
  const [editorContent, setEditorContent] = useState(value);
  
  /**
   * Effect to sync the internal state whenever the external 'value' prop updates.
   * Ensures the editor remains controlled by the parent component.
   */
  useEffect(() => {
    setEditorContent(value);
  }, [value]);
  
  /** 
   * @type {Object} modules - Quill module configuration.
   * Defines toolbar buttons, table behavior, and keyboard shortcuts.
   */
  const modules = readOnly
    ? {} // Disable modules when read-only to prevent interactions
    : {
        toolbar: [
          [{ font: [] }, { size: [] }],
          ["bold", "italic", "underline", "strike"],
          [{ color: [] }, { background: [] }],
          [{ align: [] }],
          [{ list: "bullet" }, { list: "ordered" }],
          ["blockquote", "code-block"],
          ["link", "image"],
          ["clean"],
          ["table"], // Add table button to toolbar
        ],
        "better-table": {
          operationMenu: {
            items: {
              unmergeCells: {
                text: "Unmerge cells",
              },
            },
          },
        },
        keyboard: {
          bindings: QuillBetterTable.keyboardBindings,
        },
        clipboard: {
          matchVisual: false, // Prevents spurious whitespace when pasting from Word/Excel
        },
      };

  /** Dynamically assigned CSS class based on read-only state */
  const quillClassName = readOnly ? "custom-quill custom-quill-readonly" : "custom-quill";

  return (
    <div>
      {/* 
          Scoped CSS Injection 
          Customizes Quill containers, toolbars, and specific HTML tags 
          to match institutional branding (Inter/system fonts, specific table borders).
      */}
      <style>{`
        .custom-quill {
          border: 1px solid #d1d5db;
          border-radius: 8px;
          overflow: hidden;
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        }
        .custom-quill-readonly {
          background-color: #f9fafb;
        }
        .custom-quill .ql-container {
          border: none;
          min-height: 250px;
          max-height: 500px;
          overflow-y: auto;
        }
        .custom-quill .ql-editor {
          min-height: 250px;
          max-height: 500px;
          padding: 12px 15px;
          font-size: 14px;
          line-height: 1.5;
          color: #374151;
        }
        .custom-quill-readonly .ql-editor {
          background-color: #f9fafb;
          cursor: default;
        }
        .custom-quill .ql-editor.ql-blank::before {
          color: #9ca3af;
          font-style: italic;
        }
        .custom-quill .ql-toolbar {
          border: none;
          border-bottom: 1px solid #d1d5db;
          background-color: #f9fafb;
        }
        .custom-quill-readonly .ql-toolbar {
          display: none; /* Hide toolbar when read-only */
        }
        
        /* List styles override for consistency */
        .custom-quill .ql-editor ul, 
        .custom-quill .ql-editor ol {
          padding-left: 1.5em !important;
          margin-top: 5px !important;
          margin-bottom: 5px !important;
        }
        .custom-quill .ql-editor ul {
          list-style-type: disc !important;
        }
        .custom-quill .ql-editor ol {
          list-style-type: decimal !important;
        }
        .custom-quill .ql-editor li {
          margin-bottom: 4px;
        }

        /* Enhanced table styles with better-table support */
        .custom-quill .ql-editor table {
          border-collapse: collapse !important;
          width: 100% !important;
          table-layout: auto !important;
          margin: 1em 0 !important;
          font-size: 14px;
        }
        
        .custom-quill .ql-editor table th,
        .custom-quill .ql-editor table td {
          border: 1px solid #d1d5db !important;
          padding: 10px 12px !important;
          text-align: left !important;
          vertical-align: top !important;
          word-wrap: break-word !important;
          min-width: 80px !important;
          background-color: #ffffff !important;
        }
        
        .custom-quill .ql-editor table th {
          font-weight: 600 !important;
          background-color: #f3f4f6 !important;
          color: #374151 !important;
          border-color: #d1d5db !important;
          text-align: center !important;
        }

        /* Force center alignment for header row */
        .custom-quill .ql-editor table tr:first-child th,
        .custom-quill .ql-editor table tr:first-child td {
          text-align: center !important;
        }
        
        .custom-quill .ql-editor table thead {
          background-color: #f3f4f6 !important;
        }
        
        .custom-quill .ql-editor table tbody td {
          background-color: #ffffff !important;
          color: #374151 !important;
        }
        
        .custom-quill .ql-editor table tr {
          border: none !important;
        }
        
        .custom-quill .ql-editor table tr:nth-child(even) td {
          background-color: #f9fafb !important;
        }
        
        /* Link styles */
        .custom-quill .ql-editor a {
          color: #3b82f6 !important;
          text-decoration: none !important;
        }
        .custom-quill .ql-editor a:hover {
          text-decoration: underline !important;
        }
        
        /* Blockquote and code block appearance */
        .custom-quill .ql-editor blockquote {
          border-left: 4px solid #d1d5db !important;
          margin: 1em 0 !important;
          padding-left: 1em !important;
          background-color: #f9fafb !important;
          font-style: italic !important;
        }
        
        .custom-quill .ql-editor code {
          background-color: #f3f4f6 !important;
          padding: 2px 4px !important;
          border-radius: 3px !important;
          font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace !important;
        }
        
        .custom-quill .ql-editor pre {
          background-color: #1f2937 !important;
          color: #f9fafb !important;
          padding: 1em !important;
          border-radius: 6px !important;
          overflow-x: auto !important;
        }
        
        /* Image styles */
        .custom-quill .ql-editor img {
          max-width: 100% !important;
          height: auto !important;
          border-radius: 4px !important;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1) !important;
        }
      `}</style>

      {/* 
          Main Quill Editor Component 
          Uses 'snow' theme. Handles change events and performs a regex replacement 
          to enforce bulleted lists over numbered lists if required by the application.
      */}
      <ReactQuill
        theme="snow"
        value={editorContent}
        onChange={(content) => {
          setEditorContent(content);  
          let correctedContent = content;
          
          /** Enforcement logic: Convert all Ordered Lists to Unordered Lists */
          if (correctedContent.includes('<ol>')) {
            correctedContent = correctedContent.replace(/<ol>/g, '<ul>').replace(/<\/ol>/g, '</ul>');
          }
          
          onChange(correctedContent);
        }}
        readOnly={readOnly}
        className={quillClassName}
        modules={modules}
        placeholder={readOnly ? "" : "Type your content here..."}
      />
    </div>
  );
};

export default TextEdit;