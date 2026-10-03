# 05 · Project Plan, Team, Budget & Risks

> Starting point (October 2026): a working MVP in this repo. The plan goes from MVP to a funded pilot to v1.0, and builds toward **Heritage Month (September 2027)** as the launch moment.

## 1. Phases & timeline

| Phase | When | Goal | Key deliverables | Exit criteria |
|---|---|---|---|---|
| **0. Foundation** | Oct–Dec 2026 | Legal, partners, funding | NPC registration, POPIA Information Officer, 2–3 school MoUs, 1 cultural partner, 1–2 grant applications, ethics clearance (if a university partner) | Signed MoUs, seed funding confirmed |
| **1. Co-design** | Jan–Mar 2027 | Build *with* communities | 3 community workshops (one per pilot language), custodian councils formed, content verification of all starter phrases, consent scripts translated, UX tests with 30 youth and 15 elders | Councils active, all seed content verified, usability ≥ 80% task success |
| **2. Alpha** | Apr–Jun 2027 | Make it robust in the field | Capacitor Android build with Nearby Connections, teacher mode, 2 local hubs (Raspberry Pi), the first community language pack (for example Xitsonga) | 2 schools, 80 learners, crash-free sessions ≥ 99% |
| **3. Pilot** | Jul–Sep 2027 | Prove impact | 3 provinces, 6 schools, ~400 learners, a "Heritage Reporter" challenge, a **Heritage Day (24 Sep)** showcase | KPIs in [06](06-impact-measurement.md) met or learnings documented |
| **4. Evaluate & launch v1** | Oct–Dec 2027 | Publish and scale | Independent evaluation report, Play Store launch, open-source release, scale funding | Evaluation shows significant gains, 2 scale partners |
| **5. Scale** | 2028 → | National reach | All 12 languages, 50+ schools, provincial hubs, university and PanSALB partnerships | 25k MAU, 10k archive items, financial sustainability plan in place |

### Gantt (simplified)

```
                   2026        2027                                    2028
                   O N D   J F M   A M J   J A S   O N D   J F M ...
Foundation         ████
Co-design                  █████
Alpha build                        █████
Pilot                                      █████  ← Heritage Month
Evaluation/v1                                      █████
Scale                                                      ██████████→
```

## 2. Work breakdown (Phases 1–3)

**Product & engineering**
- Capacitor wrapper, Nearby Connections plugin, diff-sync ([03 §5.3](03-technical-architecture.md#53-diff-sync-protocol-for-v1-designed-not-yet-built))
- Signed custodian verifications (Ed25519), revocation list
- Teacher mode (class codes, assignments, CSV export)
- Community-pack → lesson pipeline (turn verified phrases into units)
- Video recording for SASL
- UI localisation framework, then the first 3 UI languages
- Postgres + object-storage migration path, rate limiting, admin dashboard
- Analytics: privacy-preserving, aggregated on device and uploaded opt-in

**Content & community**
- Verify and extend the starter phrasebook (6 languages × 16 → 60 phrases)
- 20 stories (10 from African Storybook CC-BY, 10 recorded locally with consent)
- 3 custodian councils. A custodian training guide
- Heritage Reporter training for youth: interview skills, consent, ethics

**Research & evaluation**
- Baseline and endline surveys, language assessments ([06](06-impact-measurement.md))
- Interviews and focus groups with elders, teachers and youth

## 3. Team

| Role | FTE (pilot year) | Responsibilities |
|---|---|---|
| Founder / Product lead | 1.0 | Vision, partnerships, fundraising, product decisions |
| Full-stack / mobile engineer | 1.0 | Client, Capacitor, sync, server |
| Engineer (part-time or intern) | 0.5 | Features, tests, content tooling |
| UX / visual designer | 0.4 | Research, UI, illustrations, accessibility |
| Community & linguistics coordinator | 1.0 | Councils, workshops, content verification, consent |
| Language consultants | 6 × short contracts | Verify and author content per language |
| M&E lead (contract) | 0.2 | Evaluation design, analysis, report |
| Advisors (pro bono) | – | Linguist (university or SADiLaR), POPIA attorney, traditional-leadership liaison, Deaf community representative |

## 4. Budget (indicative, ZAR, pilot year)

Two versions. The **Lean** version runs on founders plus student and volunteer effort. The **Full** version funds a proper team. *Figures are planning estimates. Get real quotes before you submit them.*

| Line item | Lean | Full |
|---|---:|---:|
| Product lead | 180,000 (stipend) | 720,000 |
| Engineering | 240,000 (1 PT + intern) | 1,000,000 |
| UX / design | 40,000 | 200,000 |
| Community & linguistics coordinator | 120,000 (PT) | 420,000 |
| Language consultants (6 languages) | 60,000 | 150,000 |
| Elder honoraria (≈ 200 sessions × R300) | 60,000 | 60,000 |
| Youth data and airtime support | 30,000 | 60,000 |
| Hardware: 6 hub kits, 20 loan phones | 25,000 | 60,000 |
| Hosting, domains, Play Store | 15,000 | 30,000 |
| Workshops, travel, catering | 60,000 | 150,000 |
| Legal (POPIA, IP, NPC) | 20,000 | 60,000 |
| Independent evaluation | 30,000 | 150,000 |
| Contingency (≈ 10%) | 88,000 | 306,000 |
| **Total** | **≈ R968,000** | **≈ R3,366,000** |

## 5. Milestones & funding gates

| # | Milestone | Date | Evidence |
|---|---|---|---|
| M1 | MVP complete (this repo) | Oct 2026 | Live demo, 22 passing tests |
| M2 | Partners signed, seed funding | Dec 2026 | MoUs, grant letter |
| M3 | Councils formed, content verified | Mar 2027 | Council minutes, verified phrasebook |
| M4 | Android alpha in 2 schools | Jun 2027 | Usage dashboard |
| M5 | Heritage Day showcase | 24 Sep 2027 | 1,000+ archive items, media coverage |
| M6 | Evaluation report and v1 launch | Dec 2027 | Published report, Play Store listing |

## 6. Risk register

| Risk | Likelihood | Impact | Mitigation | Owner |
|---|---|---|---|---|
| Low youth adoption | M | H | Co-design with youth, challenges tied to school marks, social sharing, influencer champions | Product |
| Elders distrust digital recording | M | H | Councils, consent scripts, Restricted level, grandchildren as recorders, show the elders the results | Community |
| Sacred knowledge leaks | L | Very high | Restricted level enforced in code, custodian moderation, training, takedown process | Community + Eng |
| Inaccurate content | M | M | Custodian verification, a visible "draft" status, easy correction | Linguistics |
| Low-end devices and storage limits | H | M | Opus at 32 kbps, size estimates before sharing, storage warnings, SD export | Eng |
| iOS limitations (no Nearby) | M | L | Most pilot users are on Android. iOS uses share sheet and AirDrop | Eng |
| Funding gap after the pilot | M | H | Diversified model ([07](07-funding-sustainability.md)), government and education contracts, open source | Founder |
| POPIA non-compliance | L | H | Checklist ([04 §6](04-data-governance-ethics.md#6-popia-operational-checklist)), legal review, minimal data | Founder |
| Team burnout or key-person risk | M | M | Documentation (this repo), tests, advisors, a realistic scope | Founder |
| Disputes over ownership of content | L | H | Clear governance, councils' authority, benefit-sharing policy | Council |

## 7. Ways of working

- 2-week sprints, with a demo to a youth panel every sprint during co-design.
- All content changes go through custodian verification. All code changes go through PR review with CI (`npm test`).
- Monthly report to partners. Quarterly transparency report (items, takedowns, moderation stats).
