/**
 * @fileoverview Utility hooks and helpers for generating and managing random UI colors.
 *
 * Provides:
 * - A reusable React hook for generating and updating colors
 * - A standalone dynamic color generator function
 * - A predefined color palette for reference
 * - A render-prop based Colors component for easy integration
 *
 * @module src/components/ui/Colors
 * @date 12/09/2025
 * @Author Rakshana
 * @since 1.0.0
 */

import { useState, useEffect } from "react";

/**
 * Custom hook for generating and managing random colors.
 *
 * Initializes with a default color and automatically generates
 * a random color on mount.
 *
 * @param {string} [defaultColor='#757575'] - Initial fallback color
 * @returns {{
 *   color: string,
 *   generateColor: Function
 * }}
 */
export const useColorGenerator = (defaultColor = "#757575") => {
  const [color, setColor] = useState(defaultColor);

  /**
   * Generates a random color from a predefined palette
   *
   * @returns {string} Generated color value
   */
  const generateColor = () => {
    const colors = [
      "#e91e63", // pink
      "#2196f3", // blue
      "#9c27b0", // purple
      "#ff9800", // orange
      "#4caf50", // green
      "#757575", // gray
    ];
    const randomColor = colors[Math.floor(Math.random() * colors.length)];
    setColor(randomColor);
    return randomColor;
  };

  useEffect(() => {
    generateColor();
  }, []);

  return { color, generateColor };
};

/**
 * Generates a random color without maintaining state.
 *
 * Useful for one-off color assignments where
 * relationship mapping is not required.
 *
 * @returns {string} Random color value
 */
export const getDynamicColor = () => {
  const colors = [
    "#e91e63", // pink
    "#2196f3", // blue
    "#9c27b0", // purple
    "#ff9800", // orange
    "#4caf50", // green
    "#757575", // gray
  ];
  return colors[Math.floor(Math.random() * colors.length)];
};

/**
 * Predefined color palette for consistent UI usage
 *
 * @type {Object.<string, string>}
 */
export const colorPalette = {
  pink: "#e91e63",
  blue: "#2196f3",
  purple: "#9c27b0",
  orange: "#ff9800",
  green: "#4caf50",
  gray: "#757575",
};

/**
 * Colors component using render props pattern.
 *
 * Provides generated color and a color change handler
 * to its child function.
 *
 * @param {Object} props
 * @param {Function} props.children - Render prop function
 * @param {Function} [props.onColorChange] - Callback triggered on color change
 *
 * @returns {JSX.Element|null}
 */
const Colors = ({ children, onColorChange }) => {
  const { color, generateColor } = useColorGenerator();

  /**
   * Handles color generation and notifies parent if needed
   */
  const handleColorChange = () => {
    const newColor = generateColor();
    if (onColorChange) {
      onColorChange(newColor);
    }
  };

  return children
    ? children({ color, generateColor: handleColorChange })
    : null;
};

export default Colors;
