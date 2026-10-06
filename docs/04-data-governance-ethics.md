# 04 · Data Governance, Ethics & Legal

> Heritage belongs to communities. DigiHeritage is the steward that looks after it, never the owner. This document explains how the app earns and keeps that trust.
>
> ⚠️ This is a product-design guide, **not legal advice**. Have a South African attorney who specialises in POPIA and IP review it before launch.

## 1. Guiding frameworks

| Framework | What we take from it |
|---|---|
| **POPIA**, Protection of Personal Information Act 4 of 2013 | Lawful processing, consent, minimality, security safeguards, data-subject rights, rules for children's data and special personal information |
| **Indigenous Knowledge Act**, Protection, Promotion, Development and Management of Indigenous Knowledge Act 6 of 2019 | Indigenous knowledge belongs to communities. Prior informed consent and benefit-sharing for commercial use. *Check the Act's commencement status and regulations with counsel* |
| **CARE Principles** for Indigenous Data Governance (Global Indigenous Data Alliance) | **C**ollective benefit, **A**uthority to control, **R**esponsibility, **E**thics |
| **Local Contexts TK Labels / Mukurtu** | Community-defined access protocols attached to each item ([Mukurtu TK FAQ](https://mukurtu.org/support/traditional-knowledge-labels-faq/)) |
| **Oral history best practice** | Informed consent, the right to withdraw, and attribution |

## 2. Consent model

### 2.1 Individual consent (POPIA)

- Before saving any recording, the recorder must confirm the speaker understood **what** is recorded, **who** can access it, and that they **can withdraw**. This is enforced in the UI.
- Best practice is *recorded verbal consent* at the start of the audio. Recorders are prompted to do this, and it suits oral cultures and low-literacy contexts better than signatures.
- The consent record stored with each item is `{ speakerConsented, recordedBy, date }`.
- **Withdrawal:** a speaker can ask the recorder to delete an item, or ask the server operator to take it down. See §5.

### 2.2 Children (under 18)

POPIA treats children's personal information specially. Processing it generally needs the consent of a *competent person* (a parent or guardian).

- Learners can use lessons and stories without giving any personal information. The app only keeps a nickname, locally.
- **Uploading** content in which a child is identifiable (their voice, their name) needs parent or guardian consent. School pilots collect this with paper or digital consent forms through the school, in the home language.
- v1 adds an under-18 flag at onboarding that disables server sync until a guardian code is entered.

### 2.3 Special personal information

Recordings can reveal **religious or philosophical beliefs** or **ethnic origin**, which POPIA treats as special personal information. We rely on explicit consent, keep the default access level at *Community* (not uploaded), and allow Public upload only after the recorder affirms consent.

### 2.4 Collective consent

Some knowledge belongs to a **community**, not an individual, even if one person tells it. For example:

- clan praises (izithakazelo / diboko), praise poetry about chiefs
- initiation knowledge (for example ulwaluko / lebollo), which is secret by custom and **must not be recorded**
- ancestral rituals, traditional healing and medicinal-plant knowledge
- songs owned by a particular family, clan or ceremony

For these, the **Restricted** or **Family** levels apply, and community-level permission comes from a recognised custodian council (see §3).

## 3. Custodianship & governance

### 3.1 Roles

| Role | Who | Powers |
|---|---|---|
| **Contributor** | Anyone | Record, set access, share, delete own items |
| **Custodian** | Elders, language practitioners and teachers nominated by the community | Verify accuracy, approve uploads for their language or region, request takedowns |
| **Custodian Council** (per language or region) | 5–9 custodians plus a youth representative, ideally including someone linked to traditional leadership and a PanSALB provincial language committee member | Set community protocols, appoint custodians, resolve disputes, approve research and partnership requests |
| **Steward** (DigiHeritage org) | The operating NPO | Runs the infrastructure, follows council decisions, publishes transparency reports |

In the MVP, "Custodian mode" is self-selected so the demo works. **In production, the council grants the role**, and verifications are cryptographically signed (see [architecture §7](03-technical-architecture.md#7-security--privacy)).

### 3.2 Access levels

| Level | Meaning | Technical enforcement |
|---|---|---|
| 🌍 Public | Anyone may hear it | P2P ✅, sync ✅ (consent required), moderation before it is visible |
| 🏘️ Community | For the community, shared person to person | P2P ✅, never uploaded |
| 👪 Family | Family knowledge | Stays on the device unless explicitly shared with family |
| 🔒 Restricted | Sacred or sensitive | Never leaves the device: not packed, synced or backed up, and rejected on import |

v1 adds TK-label-style notices such as "Seasonal: only play in winter", "Women only" or "Attribution: Dlamini family", configured by councils.

## 4. Data principles

1. **Device-first:** nothing leaves the phone unless the user acts.
2. **Minimum data:** no phone numbers, emails or GPS. Region means province only. Device IDs are random.
3. **No ads, no data sales, no profiling of minors.** Ever.
4. **No AI training on community content** without collective, informed, revocable consent and a benefit-sharing agreement approved by the relevant council.
5. **Attribution always:** the speaker, recorder and community are named (or "Anonymous" if they choose) wherever content appears.
6. **Commercial use** of community content (for example a publisher wants to print the folktales) needs council approval, with benefit-sharing that follows the IK Act.
7. **Open formats and exit rights:** a community can export its whole archive at any time (as `.dhpack` or JSON + audio) and leave.

## 5. Takedown & dispute process

1. Anyone can request removal from inside the app (v1) or by email or WhatsApp to the steward.
2. **Within 48 hours** the item is hidden from public sync (status → `pending`) while it is reviewed.
3. The custodian council for that language or region decides within 14 days. The speaker's own withdrawal request is honoured immediately with no review needed.
4. Decisions and reasons are logged in provenance and reported in aggregate each quarter.
5. Content already on peers' phones can't be force-deleted, because that is the nature of offline P2P. We publish a *revocation list* that apps apply on their next sync, and we say this honestly in onboarding and consent scripts.

## 6. POPIA operational checklist

- [ ] Register the Information Officer with the Information Regulator
- [ ] Privacy notice in all 11 spoken languages, plus a SASL video
- [ ] Record of processing activities (items, moderation logs, stats)
- [ ] Operator agreements with hosting providers. Prefer SA-region hosting. If data goes abroad, check the cross-border transfer rules
- [ ] Security safeguards: encryption at rest on the server, access logging for moderation, backups
- [ ] Breach response plan (notify the Regulator and affected people)
- [ ] Data-subject request process (access, correction, deletion)
- [ ] School pilot: guardian consent forms, an MoU with the school or district
- [ ] Ethics clearance if you partner with a university (for research outputs)

## 7. Consent script (template, to translate into each language)

> "I'm recording you for DigiHeritage, an app that helps young people learn our languages and remember our stories. This recording will be [shared only within our community / heard by anyone who uses the app]. You can stop at any time, skip any question, or ask me to delete it later. Do you agree to be recorded? Please say your name and today's date."
