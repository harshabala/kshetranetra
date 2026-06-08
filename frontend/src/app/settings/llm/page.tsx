import { redirect } from 'next/navigation';

export default function LLMSettingsPage() {
  redirect('/settings/simulation?tab=simulation');
}