const moment = require('moment-timezone');

/**
 * Add months to a date safely, handling month boundaries
 * @param {Date|string} date - The base date
 * @param {number} months - Number of months to add
 * @returns {Date} New date with months added
 */
const addMonths = (date, months) => {
  return moment(date).add(months, 'months').toDate();
};

/**
 * Format date to DATEONLY format (YYYY-MM-DD)
 * @param {Date|string} date - The date to format
 * @returns {string} Formatted date string
 */
const formatDateOnly = (date) => {
  return moment(date).format('YYYY-MM-DD');
};

/**
 * Get today's date in DATEONLY format
 * @returns {string} Today's date string
 */
const getToday = () => {
  return formatDateOnly(new Date());
};

/**
 * Check if a subscription has been paused for more than 90 days
 * @param {Date|string} pausedAt - The date when subscription was paused
 * @returns {boolean} True if paused for more than 90 days
 */
const isPausedExceeding90Days = (pausedAt) => {
  if (!pausedAt) return false;
  const pausedDate = moment(pausedAt);
  const today = moment();
  const daysDiff = today.diff(pausedDate, 'days');
  return daysDiff > 90;
};

/**
 * Calculate next billing date based on frequency
 * @param {Date|string} fromDate - The base date (usually today)
 * @param {string} frequency - 'monthly' or 'quarterly'
 * @returns {Date} Next billing date
 */
const calculateNextBillingDate = (fromDate, frequency) => {
  const months = frequency === 'monthly' ? 1 : 3;
  return addMonths(fromDate, months);
};

module.exports = {
  addMonths,
  formatDateOnly,
  getToday,
  isPausedExceeding90Days,
  calculateNextBillingDate,
};
