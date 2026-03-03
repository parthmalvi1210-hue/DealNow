// Email validation
const validateEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

// Password validation: 12 characters OR (alphabet + 1 symbol)
const validatePassword = (password) => {
  // Must be at least 12 characters OR contain alphabet + symbol
  const hasAlphabet = /[a-zA-Z]/.test(password);
  const hasSymbol = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password);
  const isLongEnough = password.length >= 12;
  
  // Valid if: 12+ chars OR (has alphabet AND has symbol AND at least 6 chars)
  if (isLongEnough) return true;
  if (hasAlphabet && hasSymbol && password.length >= 6) return true;
  
  return false;
};

// Get password error message
const getPasswordErrorMessage = (password) => {
  if (password.length < 6) {
    return 'Password must be at least 6 characters';
  }
  
  const hasAlphabet = /[a-zA-Z]/.test(password);
  const hasSymbol = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password);
  
  if (password.length < 12) {
    if (!hasAlphabet) return 'Password must contain at least one letter';
    if (!hasSymbol) return 'Password must contain at least one symbol (!@#$%^&* etc)';
    return 'Password needs 12 characters OR (letters + symbols)';
  }
  
  return '';
};

module.exports = {
  validateEmail,
  validatePassword,
  getPasswordErrorMessage
};
