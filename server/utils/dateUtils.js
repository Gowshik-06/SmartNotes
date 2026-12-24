const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * True when value is a valid calendar date string in YYYY-MM-DD format.
 * Uses UTC components so calendar dates never shift across timezones.
 */
const isValidDateString = (value) => {
  if (typeof value !== 'string' || !DATE_ONLY_PATTERN.test(value)) {
    return false;
  }

  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
};

// Allow empty string (cleared/optional) or a real YYYY-MM-DD calendar date
const validateOptionalDate = (value, label) => {
  if (typeof value !== 'string') {
    return `${label} must be a valid YYYY-MM-DD date string`;
  }

  const trimmed = value.trim();
  if (trimmed === '') {
    return null;
  }

  if (!isValidDateString(trimmed)) {
    return `${label} must be a valid date in YYYY-MM-DD format`;
  }

  return null;
};

// Build a MongoDB range filter for a date-only string field when startDate/endDate are supplied
const buildDateRangeFilter = (field, startDate, endDate) => {
  const hasStart = startDate !== undefined && String(startDate).trim() !== '';
  const hasEnd = endDate !== undefined && String(endDate).trim() !== '';

  if (!hasStart && !hasEnd) {
    return { filter: null, error: null };
  }

  const start = hasStart ? String(startDate).trim() : '';
  const end = hasEnd ? String(endDate).trim() : '';

  if (hasStart && (typeof startDate !== 'string' || !isValidDateString(start))) {
    return { filter: null, error: 'startDate must be a valid date in YYYY-MM-DD format' };
  }

  if (hasEnd && (typeof endDate !== 'string' || !isValidDateString(end))) {
    return { filter: null, error: 'endDate must be a valid date in YYYY-MM-DD format' };
  }

  if (hasStart && hasEnd && start > end) {
    return { filter: null, error: 'startDate cannot be after endDate' };
  }

  const condition = { $ne: '' };
  if (hasStart) condition.$gte = start;
  if (hasEnd) condition.$lte = end;

  return { filter: { [field]: condition }, error: null };
};

module.exports = {
  isValidDateString,
  validateOptionalDate,
  buildDateRangeFilter,
};
