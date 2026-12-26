const MAX_FOLDER_NAME_LENGTH = 50;
const MAX_LIST_NAME_LENGTH = 50;
const INVALID_NAME_PATTERN = /[\\/\u0000-\u001f\u007f]/;

const normalizeName = (value, label, maxLength) => {
  if (typeof value !== 'string') {
    return { error: `${label} must be a string` };
  }

  const trimmed = value.trim();
  if (trimmed === '') {
    return { error: `${label} is required` };
  }

  if (trimmed.length > maxLength) {
    return { error: `${label} must be ${maxLength} characters or fewer` };
  }

  if (INVALID_NAME_PATTERN.test(trimmed)) {
    return { error: `${label} cannot contain slashes or control characters` };
  }

  return { name: trimmed, error: null };
};

// Validate an optional/required array of folder name segments (unlimited depth).
const normalizeFolderPath = (value, { required = false } = {}) => {
  if (value === undefined) {
    return { path: [], error: required ? 'folderPath is required' : null };
  }

  if (!Array.isArray(value)) {
    return { error: 'folderPath must be an array of folder names' };
  }

  if (required && value.length === 0) {
    return { error: 'folderPath must contain at least one folder name' };
  }

  const path = [];
  for (const segment of value) {
    const result = normalizeName(segment, 'Folder name', MAX_FOLDER_NAME_LENGTH);
    if (result.error) {
      return { error: result.error };
    }
    path.push(result.name);
  }

  return { path, error: null };
};

const normalizeTodoListName = (value, { required = false } = {}) => {
  if (value === undefined) {
    return { name: '', error: required ? 'Todo list name is required' : null };
  }

  if (typeof value === 'string' && value.trim() === '' && !required) {
    return { name: '', error: null };
  }

  return normalizeName(value, 'Todo list name', MAX_LIST_NAME_LENGTH);
};

const normalizeFolderName = (value) => normalizeName(value, 'Folder name', MAX_FOLDER_NAME_LENGTH);

const pathKey = (path) => JSON.stringify(path.map((segment) => String(segment).toLowerCase()));

const pathStartsWith = (path, prefix) =>
  path.length >= prefix.length && prefix.every((segment, index) => path[index] === segment);

// Match every task/list whose folderPath starts with the exact folder prefix.
const buildFolderPrefixFilter = (path) => {
  const filter = {};
  path.forEach((segment, index) => {
    filter[`folderPath.${index}`] = segment;
  });
  return filter;
};

const buildPathPrefixFilter = (field, path) => {
  const filter = {};
  path.forEach((segment, index) => {
    filter[`${field}.${index}`] = segment;
  });
  return filter;
};

module.exports = {
  MAX_FOLDER_NAME_LENGTH,
  MAX_LIST_NAME_LENGTH,
  normalizeFolderPath,
  normalizeTodoListName,
  normalizeFolderName,
  pathKey,
  pathStartsWith,
  buildFolderPrefixFilter,
  buildPathPrefixFilter,
};
