export const ARENCIA_ERP: {
  enabled: boolean;
  apiUrl: string;
  sheetUrl: string;
  adminErpUrl: string;
} = {
  enabled: true,
  apiUrl:
    'https://script.google.com/macros/s/AKfycbwFZrhEPfYsDLasXRNNAglHEU0nX8OuB2MAOExKISYqiXg7H3dGrZJO9wpabEy9hqa0/exec',
  sheetUrl:
    'https://script.google.com/macros/s/AKfycbxCoyNOdY5o9KiGg_DNy8tFJFSN6FbORmF8kMUSELSoAIWt10aqdywQljlBgDlvOPQ/exec',
  adminErpUrl: 'https://lagarderobe39-commits.github.io/arencia-cod/admin.html',
};

export function isTestMode(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return new URLSearchParams(window.location.search).get('testmode') === '1';
  } catch {
    return false;
  }
}
