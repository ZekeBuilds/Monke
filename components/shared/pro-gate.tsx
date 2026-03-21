import React from 'react';

// App is paid — all users have full access. ProGate is a no-op pass-through.

interface ProGateProps {
  feature?: string;
  description?: string;
  perks?: string[];
  mode?: 'block' | 'banner';
  onUpgrade?: () => void;
  children: React.ReactNode;
}

export function ProGate({ children }: ProGateProps) {
  return <>{children}</>;
}
