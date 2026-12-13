import React from 'react';
import { LegalScreen } from '@/features/legal/LegalScreen';
import { TERMS_OF_USE } from '@/content/legal';

export default function TermsScreen() {
  return <LegalScreen title="Termos de uso" sections={TERMS_OF_USE} />;
}
