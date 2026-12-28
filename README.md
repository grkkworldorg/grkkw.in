# grkkw.in — Holpen Academy

Marketing site for **Holpen Academy** (training & placement division of Holpen Enterprises Private Limited), with **ILP – Initial Learning Program** as the programme brand. Plain static HTML/CSS/JS, no build step, hosted on GitHub Pages. Moves to `academy.holpen.in` later (change `CNAME`, canonical URLs, `sitemap.xml`, `robots.txt`).

## Pages
| Path | What |
|---|---|
| `/` | Home: hero, programmes, tracks, how it works, what colleges receive, recent work (RKCE), student voices, pilot CTA, student portal promo, contact |
| `/ilp.html` | Programme detail: 8-week internship, workshops, projects |
| `/colleges.html` | Request form (pilot / free mock test). `?need=mock`, `?need=pilot`, `?need=internship` preselect an option |
| `/about.html` | Company, founder, trainers |
| `/verify.html` (also `/verify`) | Certificate verification by ID. `?id=...` auto-checks |
| `/privacy.html` | DPDP privacy notice (fill the `[PLACEHOLDERS]`) |

## Settings (`main.js`, top of file)
- `FORM_API`: Google Apps Script web app. The form sends `{action:"booking", p:{...}}`, the same format the old booking form used, so requests land in the existing "College Bookings" tab. New fields: `source`, `page`.
- `VERIFY_API`: empty until the placement portal exposes verification. When set, the page calls `GET VERIFY_API?id=ID` and expects
  `{"valid":true,"id","name","programme","college","period","issued"}` or `{"valid":false}`.
- `GTM_ID`: Google Tag Manager container (`GTM-TCXSSSND`, which feeds GA4 `G-84CQE7HJCY`). Loads only after the visitor accepts the cookie message, and never on `/verify`, whose URL holds a certificate ID. Do not also paste Google's snippet into the pages. Events sent: `generate_lead` (request form sent) and `contact_click` (`method`: email, phone, whatsapp). Never send form contents.

## Content rules
- No TCS affiliation or "official Microsoft training partner" claims. Disclaimer is in every footer.
- No invented stats, testimonials or logos. Testimonials come from the RKCE feedback form, consented rows only, first name only.
- Internships are a "training-cum-internship programme".
- `_proofs/` (raw photos, screenshots, feedback) is git-ignored. Never commit it.
