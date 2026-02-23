
/**
 * @fileoverview Task Mapping Utilities
 * @description
 * Provides utility functions and color constants for transforming raw API task data into 
 * standardized objects used by the TaskCards and TaskDialog components. Includes 
 * normalization for status descriptions, priority levels, and person-related data 
 * (assignees/initiators).
 *
 * @author Rakshana
 * @version 1.1
 * @date 11-12-2025
 */

/**
 * Mapping of task status descriptions to their respective hex color codes.
 * @constant
 * @type {Object<string, string>}
 */
const statusColorMap = {
    'Completed': '#10b981', 
    'On Going': '#3b82f6', 
    'Saved as Draft': '#6b7280', 
    'Deleted': '#CD2C58', 
    'Cancelled': '#CD2C58', 
    'Pending': '#f59e0b', 
    'ongoing': '#3b82f6', 
};

/**
 * Mapping of priority levels to their respective hex color codes.
 * Used for badge backgrounds and card borders.
 * @constant
 * @type {Object<string, string>}
 */
export const priorityColorMap = {
    'critical': '#dc2626', 
    'high': '#ea580c', 
    'normal': '#2563eb',
};

/**
 * Helper function to create a standardized person object (Assignee or Initiator).
 * Ensures consistency in object structure and provides 'N/A' fallbacks.
 * 
 * @param {string} name - The person's full name.
 * @param {string} role - The person's designation or role.
 * @param {string} [department='N/A'] - The person's department.
 * @returns {Object} {name, role, department}
 */
const createAssignee = (name, role, department = 'N/A') => ({
    name: name || 'N/A', 
    role: role || 'N/A', 
    department: department || 'N/A',
});

/**
 * Transforms a raw API task object into a standardized structure expected by Task UI components.
 * Normalizes field names, maps colors based on status, formats elapsed time, and 
 * constructs nested person objects.
 * 
 * @function
 * @param {Object} apiTask - Raw task data from the backend API.
 * @param {string} [apiTask.task_status_desc] - Description of current status.
 * @param {string} [apiTask.priority_desc] - Priority level string.
 * @param {string} [apiTask.pending] - Name of the person the task is currently with.
 * @param {number|string} [apiTask.elapsed_days] - Number of days since task initiation.
 * @param {string} [apiTask.order_no] - Reference number (fallback options provided).
 * @returns {Object} A standardized task object ready for UI rendering.
 */
export const mapApiTaskToTaskCard = (apiTask) => {
    const statusDesc = apiTask.task_status_desc;
    const priorityDesc = (apiTask.priority_desc || 'normal').toLowerCase(); 
    const statusColor = statusColorMap[statusDesc] || statusColorMap[statusDesc.toLowerCase()] || '#6b7280'; 
    
    const assigneeName = apiTask.pending; 
    const elapsedDays = apiTask.elapsed_days !== undefined && apiTask.elapsed_days !== null 
                        ? `${apiTask.elapsed_days} Days` 
                        : 'N/A';
    
    const lastUpdateDate = apiTask.updated_on || undefined;

    return {
        process_id: apiTask.process_id,
        task_id: apiTask.task_id, 
        order_no: apiTask.order_no || apiTask.OfficeOrderNo || apiTask.reference_no || null,
        id: apiTask.task_id,
        title: apiTask.process_name,
        priority: priorityDesc, 
        status: statusDesc,
        statusColor: statusColor,
        bgColor: `${statusColor}15`, // Appends 15 (hex) for ~8% opacity background
        borderColor: statusColor,
        initiated: apiTask.initiated_on,
        
        completedDate: lastUpdateDate, 
        deletedDate: lastUpdateDate, 
        
        employeeId: apiTask.employee_id,
        dateOfAppointment: apiTask.date_of_appointment,
        assignee: createAssignee(assigneeName, 'N/A'), 
        initiator: createAssignee(apiTask.initiated_name, 'Initiator', 'N/A'),
        
        elapsed: elapsedDays, 
        rating: 5, // Placeholder/Default rating value
    };
};

/**
 * Simple getter for the status color configuration.
 * @returns {Object} The statusColorMap constant.
 */
export const getStatusColorMap = () => statusColorMap;