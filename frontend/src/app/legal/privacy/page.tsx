'use client';

import Link from 'next/link';
import PageWrapper from '@/components/PageWrapper';

const SECTIONS = [
  {
    title: '1. Overview',
    body: [
      'This Privacy Policy describes how KshetraNetra ("we", "us", or "the platform") collects, uses, stores, and shares information when you create an account or use our strategic simulation services.',
      'KshetraNetra is operated for professional, educational, and entertainment simulation purposes. By using the platform, you acknowledge the practices described here.',
    ],
  },
  {
    title: '2. Information We Collect',
    body: [
      'Account information: when you register, we collect your email address, a hashed password, an optional display name, your role, and the timestamp when you accepted the Terms of Service.',
      'Gameplay data: we store wargame sessions and turns linked to your account, including scenario selections, player decisions, generated scene content, resolved game state, session titles, outcomes, scores, and optional share tokens for sessions you choose to share.',
      'Scenario and simulation prompts: text you provide to create or customize scenarios, plus prompts and context sent to our game engine and AI systems to generate turns, briefings, images, and video clips.',
      'Technical and security data: we process your IP address for rate limiting on authentication and API endpoints. Our servers also record request metadata (HTTP method, path, response status, timing, and a request identifier) in access logs. When configured by the operator, error reports may be sent to Sentry and can include stack traces and request context.',
      'Provider configuration: if you or your platform administrator configure LLM, image, or video API keys in settings, those credentials are stored according to the deployment configuration. Hosted deployments are intended to use environment variables or a secret manager; local runtime-file persistence is disabled by default in production and is an explicit operator choice for development or a controlled single-tenant deployment.',
    ],
  },
  {
    title: '3. How We Use Your Information',
    body: [
      'Service delivery: to authenticate you, maintain your session, run wargame and simulation features, persist your game history, and generate AI-assisted content you request.',
      'Security and abuse prevention: to enforce rate limits, protect accounts from brute-force attempts, detect misuse, and maintain platform integrity.',
      'Operations and improvement: to troubleshoot errors, monitor performance, and improve reliability and quality of the simulation experience.',
      'We do not sell your personal information. We do not use third-party product analytics (such as PostHog) at this time.',
    ],
  },
  {
    title: '4. Data Retention',
    body: [
      'Account data is retained while your account remains active. If your account is suspended, terminated, or deleted, associated personal data will be removed or anonymized subject to any legal retention requirements.',
      'Gameplay history (sessions, turns, and related records) is stored in our database and retained until you delete applicable content, your account is deleted, or we remove it as part of routine data lifecycle management.',
      'Rate-limiting data derived from your IP address is kept only for short rolling windows (typically up to one minute per limit bucket) in memory or Redis.',
      'Server access logs are retained for a limited period for security and operations, then rotated or deleted according to hosting practices.',
      'Optional error monitoring data sent to Sentry is retained according to Sentry\'s service configuration and our project settings.',
    ],
  },
  {
    title: '5. Third-Party Service Providers',
    body: [
      'KshetraNetra uses external AI and media providers to generate simulation content. When you play or configure these features, relevant prompts, context, and generated requests may be transmitted to the provider selected in your deployment.',
      'Large language model providers may include Google Gemini, Groq, OpenRouter, OpenAI, Anthropic, Mistral, Together AI, NVIDIA, Ollama (self-hosted or remote), and other OpenAI-compatible endpoints configured by you or the platform operator.',
      'Image generation providers may include OpenAI, Google Imagen, Flux (via FAL), and Replicate. Video generation providers may include Google Veo, OpenAI Sora, and FAL.',
      'Each third-party provider processes data under its own terms and privacy policy. We recommend reviewing the policies of any provider whose API keys you supply. If you use a self-hosted provider (for example, Ollama on your own infrastructure), data may remain within your environment.',
      'When Sentry is enabled, error events may be processed by Sentry, Inc. according to our Sentry project configuration.',
    ],
  },
  {
    title: '6. Cookies and Similar Technologies',
    body: [
      'Authentication cookie: after you sign in, we set an HTTP-only session cookie named kshetra_token that stores your access token. It is used to keep you signed in, has a maximum age of seven days, uses SameSite=Lax, and is marked Secure in production environments.',
      'We do not currently set analytics, advertising, or non-essential tracking cookies.',
      'If we add product analytics or other non-essential cookies in the future, we will update this policy and, where required by law, obtain your consent before enabling them.',
    ],
  },
  {
    title: '7. Your Rights and Choices',
    body: [
      'You may stop using the platform at any time. You can sign out to clear the authentication cookie from your browser.',
      'Depending on your location, you may have rights to access, correct, export, or delete personal data we hold about you.',
      'Authenticated self-service endpoints are available for data export (GET /api/auth/export) and account deletion (DELETE /api/auth/account). Account deletion requires your password and confirmation and removes the account and associated personal records. If your deployment does not expose a settings control for these requests, contact us at support@kshetranetra.com.',
      'If you believe we have processed your information incorrectly, contact us and we will review your request within a reasonable timeframe.',
    ],
  },
  {
    title: '8. Security',
    body: [
      'Passwords are stored using one-way hashing (bcrypt). Session tokens are issued as signed JWTs and delivered via HTTP-only cookies where supported.',
      'API keys and provider credentials should be configured using environment variables in hosted deployments. Disk persistence of keys is optional and controlled by the operator.',
      'No method of transmission or storage is completely secure. We work to protect your information but cannot guarantee absolute security.',
    ],
  },
  {
    title: '9. Changes to This Policy',
    body: [
      'We may update this Privacy Policy from time to time. Material changes will be posted on this page with an updated effective date.',
      'Continued use of KshetraNetra after changes become effective constitutes acknowledgment of the revised policy.',
    ],
  },
];

export default function PrivacyPolicyPage() {
  return (
    <PageWrapper
      title="Privacy Policy"
      subtitle="What we collect, why, and how your data is handled"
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
          Questions about privacy? Contact{' '}
          <a href="mailto:support@kshetranetra.com" className="text-ink underline hover:text-body">
            support@kshetranetra.com
          </a>
          . See also our{' '}
          <Link href="/legal/terms" className="text-ink underline hover:text-body">
            Terms of Service
          </Link>{' '}
          . External datasets used by the platform are documented in{' '}
          <code className="text-ink/80">docs/DATA_SOURCES.md</code>.
        </p>
      </div>
    </PageWrapper>
  );
}
