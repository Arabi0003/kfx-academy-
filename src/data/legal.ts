export interface LegalSection {
  heading: string;
  body: string[];
}

export interface LegalDoc {
  title: string;
  eyebrow: string;
  lede: string;
  path: string;
  description: string;
  review: string;
  sections: LegalSection[];
}

export const LEGAL_UPDATED = '18 December 2026';

const CONTACT_LINE = 'You can reach us on WhatsApp at +234 706 899 4740 or on Telegram at t.me/KFKELITE. A dedicated email address will be added here when it is available.';

export const PRIVACY: LegalDoc = {
  title: 'Privacy Policy',
  eyebrow: 'Legal',
  lede: 'How KFX Elite Trading Academy handles personal information.',
  path: '/privacy',
  description: 'How KFX Elite Trading Academy collects, uses and protects personal information on this website.',
  review: 'Review needed: the legal entity name, registered address, data controller details, retention periods and the data protection law that applies to you must be confirmed by the founder and a qualified legal adviser before this policy is treated as final.',
  sections: [
    {
      heading: '1. Who we are',
      body: [
        'KFX Elite Trading Academy ("KFX", "we", "us") is a trading education academy and community founded by Abubakar Abdullahi Balami, known as Khalifa. This policy explains how this website handles personal information.',
      ],
    },
    {
      heading: '2. Information we collect',
      body: [
        'Contact form information. The contact form asks for your name, an optional email address, a topic and your message. This form does not send anything to our servers. It prepares a message that you choose to deliver yourself through WhatsApp or Telegram, or to copy. We receive the information only if you send it.',
        'Messages you send us directly. If you message us on WhatsApp or Telegram, we see your phone number or username and the content of the conversation.',
        'Account information. Login and sign up are being prepared but are not active yet. When accounts are activated we expect to collect your name, email address and password. Passwords are handled by the authentication provider and are not visible to us.',
        'Technical information. Our hosting provider records standard server logs, such as IP address, browser type, the pages requested and the time of the request.',
      ],
    },
    {
      heading: '3. How we use information',
      body: [
        'We use information to answer your enquiries, to provide education and community services, to operate and secure the website, to manage accounts once they are active, to improve our content, and to meet legal obligations. We do not sell personal information.',
      ],
    },
    {
      heading: '4. Cookies and browser storage',
      body: [
        'This website does not currently use advertising cookies or analytics tracking. It uses your browser storage for essential features: a session flag that stops the opening animation from replaying during a visit and, once accounts are active, a saved login session. You can clear this at any time in your browser settings. If analytics are added in the future, this policy will be updated first.',
      ],
    },
    {
      heading: '5. Third-party services',
      body: [
        'The website is delivered through Google Firebase Hosting. Authentication and account data will be handled by Supabase once it is activated. When you follow links to WhatsApp, Telegram, TikTok, X or Instagram, those services collect information under their own policies. We do not control how they use it.',
      ],
    },
    {
      heading: '6. Data protection',
      body: [
        'We take reasonable steps to protect information, including serving the website over HTTPS, keeping secret keys out of the website code and limiting access to account data. No internet service can be guaranteed to be completely secure.',
      ],
    },
    {
      heading: '7. Data retention',
      body: [
        'We keep enquiry messages for as long as needed to respond and to keep reasonable records. Account data is kept while your account is active and is deleted or anonymised after you ask us to close it, unless the law requires us to keep it. The exact retention periods are to be confirmed by the founder.',
      ],
    },
    {
      heading: '8. Your rights',
      body: [
        'Depending on where you live, you may have the right to access, correct or delete your personal information, to restrict or object to certain uses, and to withdraw consent. Contact us to make a request and we will respond within a reasonable time.',
      ],
    },
    {
      heading: '9. Children',
      body: ['The academy is intended for adults. We do not knowingly collect personal information from anyone under 18.'],
    },
    {
      heading: '10. International processing',
      body: [
        'Our service providers may process information outside Nigeria. The founder should confirm the obligations that apply, for example under the Nigeria Data Protection Act 2023, with a qualified legal adviser.',
      ],
    },
    {
      heading: '11. Changes to this policy',
      body: ['We may update this policy from time to time. The date at the top of this page shows when it was last changed.'],
    },
    {
      heading: '12. Contact for privacy enquiries',
      body: [CONTACT_LINE],
    },
  ],
};

export const TERMS: LegalDoc = {
  title: 'Terms and Conditions',
  eyebrow: 'Legal',
  lede: 'The rules for using this website and the academy community.',
  path: '/terms',
  description: 'The terms that apply when you use the KFX Elite Trading Academy website, content and community.',
  review: 'Review needed: the governing law, the jurisdiction for disputes and the limits of liability must be confirmed by the founder and a qualified legal adviser before these terms are treated as final.',
  sections: [
    {
      heading: '1. Acceptance of these terms',
      body: ['By using this website you agree to these terms. If you do not agree, please do not use the website.'],
    },
    {
      heading: '2. Use of the website',
      body: [
        'You may use the website for lawful, personal purposes. You must not attempt to disrupt it, gain unauthorised access to it, copy it in bulk, or use it to send spam or harmful material.',
      ],
    },
    {
      heading: '3. Educational content',
      body: [
        'Everything on this website, including lessons, market insights, methodology explanations and free signals, is provided for education and information only. It is not personalised financial, investment, legal or tax advice. See the Financial Risk Disclaimer for details.',
      ],
    },
    {
      heading: '4. Free signals',
      body: [
        'Free trading signals shared through our Telegram community are educational observations. They are not instructions to trade and carry no guarantee of any outcome. You alone decide whether and how to act on them.',
      ],
    },
    {
      heading: '5. Accounts',
      body: [
        'Account registration is being prepared and is not active yet. When it is active you must give accurate information, keep your password private and tell us if you believe your account has been compromised. We may suspend accounts that break these terms.',
      ],
    },
    {
      heading: '6. Community participation',
      body: [
        'Our Telegram community works only when members treat each other with respect. Do not harass others, impersonate anyone, post spam, share unlawful material or promote unrelated schemes. Administrators may remove content or members who break these rules.',
      ],
    },
    {
      heading: '7. Intellectual property',
      body: [
        'The KFX name, logo, lessons, graphics and written content belong to KFX Elite Trading Academy or its founder unless stated otherwise. You may not copy, sell or republish them without written permission. Names and marks of other companies belong to their owners.',
      ],
    },
    {
      heading: '8. External links and partner names',
      body: [
        'This website links to third-party websites and mentions companies such as HFM Markets, Exness Ltd. and FundedNext. These are shown for information only. Their appearance does not mean endorsement, sponsorship or an exclusive relationship. We are not responsible for third-party content or services.',
      ],
    },
    {
      heading: '9. Service availability',
      body: ['We aim to keep the website available but do not promise that it will always be uninterrupted or error free. We may change or remove content at any time.'],
    },
    {
      heading: '10. Limitation of liability',
      body: [
        'To the fullest extent permitted by law, KFX Elite Trading Academy and its founder are not liable for any loss, including trading losses, arising from your use of the website or reliance on its content. Nothing in these terms limits liability that cannot be limited by law.',
      ],
    },
    {
      heading: '11. Changes to these terms',
      body: ['We may update these terms. Continuing to use the website after a change means you accept the updated terms.'],
    },
    {
      heading: '12. Governing law',
      body: ['The governing law and the courts that will handle disputes are to be confirmed by the founder, for example the laws of the Federal Republic of Nigeria, with a qualified legal adviser.'],
    },
    {
      heading: '13. Contact',
      body: [CONTACT_LINE],
    },
  ],
};

export const RISK: LegalDoc = {
  title: 'Financial Risk Disclaimer',
  eyebrow: 'Legal',
  lede: 'Please read this before using any trading information on this website.',
  path: '/risk-disclaimer',
  description: 'Forex and leveraged trading carry substantial risk. Read the KFX Elite Trading Academy financial risk disclaimer.',
  review: 'Review needed: confirm with a qualified legal adviser whether any additional risk wording or regulatory statement is required where your audience lives.',
  sections: [
    {
      heading: '1. Trading involves substantial risk',
      body: ['Forex and other leveraged financial trading carry a high level of risk and are not suitable for everyone. You can lose some or all of the money you trade with, and in some cases more than you deposit.'],
    },
    {
      heading: '2. Leverage',
      body: ['Leverage magnifies both gains and losses. A small market movement can have a large effect on your account.'],
    },
    {
      heading: '3. Past performance',
      body: ['Past performance does not guarantee future results. Any example, chart or result you see, here or elsewhere, describes what happened in the past and says nothing certain about what will happen next.'],
    },
    {
      heading: '4. No guarantees',
      body: ['KFX Elite Trading Academy does not guarantee profits, income or the success of any method, signal, lesson or mentorship. Trading signals and educational information must not be treated as guaranteed investment returns.'],
    },
    {
      heading: '5. Education, not advice',
      body: ['All content is general education and information. It does not take your financial situation, goals or risk tolerance into account and is not personalised financial, investment, legal or tax advice. Speak to a qualified, licensed professional before making financial decisions.'],
    },
    {
      heading: '6. Your responsibility',
      body: ['You are solely responsible for your trading decisions and their results. Only trade with money you can afford to lose, and never borrow money to trade.'],
    },
    {
      heading: '7. Practise first',
      body: ['Beginners should practise on a demo account before risking real money, and should keep risk on each trade small.'],
    },
    {
      heading: '8. Third-party platforms and prop firms',
      body: ['Brokers, proprietary trading firms and other platforms mentioned on this website have their own terms, fees and rules. Challenge or evaluation programmes usually involve fees and strict conditions. Read them carefully. Mentioning a company is not an endorsement.'],
    },
    {
      heading: '9. Regulatory status',
      body: ['KFX Elite Trading Academy is an educational brand. It does not hold client funds, manage trading accounts or provide regulated investment advice. This website does not claim any financial licence or registration. The founder should confirm and, where required, state any registration status accurately.'],
    },
  ],
};
