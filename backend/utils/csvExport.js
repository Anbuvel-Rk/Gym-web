const { Parser } = require('json2csv');

/**
 * Convert an array of objects to CSV string.
 * @param {Array} data - Array of objects
 * @param {Array} fields - Field names for CSV columns
 * @returns {string} CSV formatted string
 */
function exportCSV(data, fields) {
  try {
    const parser = new Parser({ fields });
    return parser.parse(data);
  } catch (err) {
    console.error('CSV Export Error:', err);
    return '';
  }
}

module.exports = exportCSV;
