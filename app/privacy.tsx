import React from 'react';
import { LegalScreen } from '@/features/legal/LegalScreen';
import { PRIVACY_POLICY } from '@/content/legal';

export default function PrivacyScreen() {
  return <LegalScreen title="Privacidade" sections={PRIVACY_POLICY} />;
}
