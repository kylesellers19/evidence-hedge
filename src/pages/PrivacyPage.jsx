import React from 'react'
import { Link } from 'react-router-dom'
import {
  usePageTitle,
  CONTACT_EMAIL,
  COMPANY_LEGAL_NAME,
  COMPANY_ADDRESS_LINE,
  LEGAL,
} from '../components/layout/SiteLayout.jsx'
import { PrivacyDetails, Operator, UPDATED } from './LegalPage.jsx'

/**
 * Privacy policy: where a document and a visitor's details go, by itself at
 * /privacy. The list is the legal page's (PrivacyDetails in LegalPage.jsx),
 * so every statement still has to match what the code does; change the code
 * and change the list, and move UPDATED there.
 */
export default function PrivacyPage() {
  usePageTitle('Privacy policy')
  const mail = <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
  return (
    <main className="eh-page">
      <article className="eh-col eh-legal">
        <p className="eh-kicker">Legal</p>
        <h1 className="eh-hed">Privacy policy</h1>
        <p className="eh-dek">
          Where your document goes when Evidence Hedge reads it, and what the site learns about you.
        </p>
        <p className="eh-small">Last updated {UPDATED}.</p>

        <h2 id="details">Your document and your details</h2>
        <Operator />
        <PrivacyDetails />

        <h2 id="contact">Questions and changes</h2>
        <p>
          Write to {mail}, or by post to {COMPANY_LEGAL_NAME}, {COMPANY_ADDRESS_LINE}. We may change this
          policy, and the date at the top shows when we last did. The rest of the terms are on the{' '}
          <Link to={LEGAL.to}>{LEGAL.label.toLowerCase()}</Link> page.
        </p>
      </article>
    </main>
  )
}
