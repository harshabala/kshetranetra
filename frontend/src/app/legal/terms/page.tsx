'use client';

import Link from 'next/link';
import PageWrapper from '@/components/PageWrapper';

const SECTIONS = [
  {
    title: '1. Acceptance of Terms',
    body: [
      'By creating an account or using KshetraNetra, you agree to these Terms of Service. If you do not agree, do not register or use the platform.',
      'You must be at least 18 years old to use KshetraNetra. By registering, you represent that you meet this age requirement.',
    ],
  },
  {
    title: '2. Acceptable Use',
    body: [
      'KshetraNetra is a strategic simulation and analysis platform. You agree to use it only for lawful, professional, and educational purposes.',
      'You may not harass, threaten, or abuse other users or platform staff.',
      'You may not use the platform to plan, facilitate, or incite real-world violence, harm, or illegal activity.',
      'You may not attempt to misuse AI features to generate harmful instructions, disinformation campaigns, or content intended to deceive in real-world operational contexts.',
      'You may not probe, disrupt, or overload platform systems, scrape data at scale without authorization, or circumvent access controls.',
    ],
  },
  {
    title: '3. AI-Generated Content Disclaimer',
    body: [
      'KshetraNetra uses large language models and other automated systems to generate scenarios, briefings, analyses, and other outputs.',
      'All AI-generated content is fictional, illustrative, and for simulation purposes only. It is not intelligence reporting, legal advice, medical advice, financial advice, or operational guidance.',
      'You are responsible for independently verifying any information before relying on it in real-world decisions.',
      'Model outputs may be incomplete, outdated, biased, or incorrect even when presented with high confidence.',
    ],
  },
  {
    title: '4. No Warranty',
    body: [
      'KshetraNetra is provided on an "as is" and "as available" basis without warranties of any kind, whether express or implied.',
      'We do not warrant uninterrupted availability, error-free operation, or fitness for any particular purpose.',
    ],
  },
  {
    title: '5. Limitation of Liability',
    body: [
      'To the fullest extent permitted by law, KshetraNetra and its operators will not be liable for indirect, incidental, special, consequential, or punitive damages arising from your use of the platform.',
      'Our total liability for any claim related to the service is limited to the greater of (a) amounts you paid us in the twelve months before the claim or (b) one hundred U.S. dollars.',
      'Nothing in these terms limits liability where such limitation is prohibited by applicable law.',
    ],
  },
  {
    title: '6. Account Suspension and Termination',
    body: [
      'We may suspend or terminate your account at any time if you violate these terms, pose a security risk, or misuse platform capabilities.',
      'You may stop using the service at any time. Upon termination, your right to access the platform ends immediately, subject to any data retention required by law.',
    ],
  },
  {
    title: '7. Changes to These Terms',
    body: [
      'We may update these Terms of Service from time to time. Material changes will be posted on this page with an updated effective date.',
      'Continued use of KshetraNetra after changes become effective constitutes acceptance of the revised terms.',
    ],
  },
];

export default function TermsOfServicePage() {
  return (
    <PageWrapper
      title="Terms of Service"
      subtitle="Acceptable use, AI disclaimers, and account policies"
    >
      <div className="max-w-3xl space-y-10 pb-16">
        <p className="font-mono text-caption-mono-sm uppercase tracking-caption-mono-sm text-body-mid">
          Effective date: June 9, 2026
        </p>

        {SECTIONS.map((section) => (
          <section key={section.title} className="space-y-3 border-b border-hairline pb-8">
            <h2 className="font-sans text-display-xs text-ink">{section.title}</h2>
            <div className="space-y-3">
              {section.body.map((paragraph) => (
                <p key={paragraph} className="font-sans text-body-sm text-body leading-relaxed">
                  {paragraph}
                </p>
              ))}
            </div>
          </section>
        ))}

        <p className="font-sans text-body-sm text-body-mid">
          Questions about these terms? Contact your platform administrator. See also our{' '}
          <Link href="/legal/privacy" className="text-ink underline hover:text-body">
            Privacy Policy
          </Link>
          .
        </p>
      </div>
    </PageWrapper>
  );
}