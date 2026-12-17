import React from "react";

export function MicrosoftIcon({ className = "w-5 h-5" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <rect x="2" y="2" width="9" height="9" fill="#F25022" />
      <rect x="13" y="2" width="9" height="9" fill="#7FBA00" />
      <rect x="2" y="13" width="9" height="9" fill="#00A4EF" />
      <rect x="13" y="13" width="9" height="9" fill="#FFB900" />
    </svg>
  );
}

export function AppleIcon({ className = "w-5 h-5" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M16.36 12.78c.02 2.4 2.1 3.2 2.13 3.21-.02.05-.34 1.16-1.1 2.3-.66.98-1.35 1.95-2.44 1.97-1.06.02-1.4-.63-2.62-.63-1.2 0-1.6.61-2.6.65-1.05.04-1.85-1.05-2.51-2.03-1.37-1.98-2.42-5.6-1.01-8.04.7-1.21 1.94-1.98 3.3-2 1.02-.02 1.98.69 2.6.69.63 0 1.8-.85 3.04-.72.52.02 1.97.21 2.9 1.58-.08.05-1.73 1.01-1.69 3.02zM14.4 5.8c.55-.66.92-1.58.82-2.5-.79.03-1.74.52-2.31 1.18-.51.58-.95 1.52-.83 2.42.88.07 1.77-.45 2.32-1.1z" />
    </svg>
  );
}

export function FacebookIcon({ className = "w-5 h-5" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="#1877F2" aria-hidden="true">
      <path d="M22 12a10 10 0 1 0-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.5 1.49-3.89 3.77-3.89 1.09 0 2.23.2 2.23.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.45 2.89h-2.33v6.99A10 10 0 0 0 22 12z" />
    </svg>
  );
}