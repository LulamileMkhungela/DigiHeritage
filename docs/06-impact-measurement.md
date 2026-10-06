# 06 · Impact Measurement (M&E)

## 1. Theory of change

```
INPUTS            ACTIVITIES                 OUTPUTS                    OUTCOMES (6–12 mo)               IMPACT (3–5 yrs)
─────────         ──────────────             ────────────               ──────────────────               ────────────────
App + hubs   →    Gamified lessons      →    Lessons completed     →    ↑ language proficiency      →    Revitalised use of
Content           Stories & quizzes          Stories read               ↑ pride / identity                indigenous languages
Councils          Heritage Reporter          Recordings archived        ↑ intergenerational contact       among youth
Schools           challenges                 Items verified             ↑ cross-cultural friendships     Living, community-
Funding           P2P sharing & sync         Packs shared               Communities control a            owned digital archive
                  Custodian training         Custodians active          growing digital archive          Social cohesion & pride
```

**Key assumptions to test:**
1. Game mechanics keep youth engaged beyond the novelty period (week 3+).
2. Elders are willing to be recorded when their grandchildren ask, under clear protocols.
3. Offline P2P actually spreads content between phones and households.
4. Recording elders improves youth language attitudes *more* than lessons alone.

## 2. Indicators

### Reach & engagement (from in-app analytics: opt-in, aggregated)

| Indicator | Pilot target (400 learners) | Source |
|---|---|---|
| Weekly active learners | ≥ 60% of enrolled at week 8 | App |
| Median streak | ≥ 5 days | App |
| Lessons completed per active learner per week | ≥ 4 | App |
| Learners studying a 2nd SA language (not their home language) | ≥ 30% | App |

### Preservation

| Indicator | Target | Source |
|---|---|---|
| Archive items created | ≥ 1,000 (≥ 300 oral histories or songs) | App + server |
| Minutes of elder voices recorded | ≥ 3,000 | App |
| Items with recorded consent | 100% | App (enforced) |
| Items custodian-verified | ≥ 40% of public items | Server |
| Pronunciation recordings for phrasebook | ≥ 90% of phrases in pilot languages | App |
| Languages with a community pack started | ≥ 2 of the 6 "wanted" languages | App |

### Sharing (offline reach)

| Indicator | Target | Source |
|---|---|---|
| Packs shared | ≥ 1 per active learner per month | App counters |
| Items received peer-to-peer | ≥ 2,000 | App counters |
| Share of users who received content without any server sync | ≥ 25% | App (origin = peer, never synced) |

### Learning outcomes

| Indicator | Target | Method |
|---|---|---|
| Vocabulary and comprehension gain | ≥ 20% improvement from pre-test to post-test vs. comparison group | 30-item assessment per language, designed with teachers |
| Self-rated speaking confidence | +1 point on a 5-point scale | Survey |

### Social & cultural outcomes

| Indicator | Target | Method |
|---|---|---|
| Pride in home language (validated attitude scale) | Significant increase vs. baseline | Survey (Likert, translated) |
| Conversations with elders about heritage per week | ↑ vs. baseline | Survey + diary sample |
| Cross-cultural attitudes ("I'd like to learn a language of another SA group") | ↑ vs. baseline | Survey |
| Elder sense of being valued | Qualitative improvement | Interviews (n ≈ 20) |
| Community trust in data handling | ≥ 80% "trust" or "strongly trust" | Elder and council survey |

## 3. Evaluation design

- **Design:** quasi-experimental. 6 pilot schools, matched with 3 comparison schools (same district and quintile). Baseline in July 2027, endline in November 2027.
- **Three arms, where numbers allow:** (A) lessons only, (B) lessons + Heritage Reporter recording, (C) comparison. This tests assumption 4.
- **Qualitative:** focus groups with learners, interviews with elders, teachers and custodians. A most-significant-change stories method.
- **Independent evaluator:** a university partner (for example an education or linguistics department) for credibility with funders and government.
- **Ethics:** guardian consent, learner assent, anonymised analysis, data stored in SA.

## 4. Analytics design (privacy-preserving)

- Counters already live on the device (`progress.counters`, `xpByDay`, `completedUnits`, `phraseStats`).
- v1 adds an **opt-in weekly aggregate ping** with no IDs and no content: `{ week, langStudied[], lessons, minutesRecorded, packsShared, itemsReceived, schoolCode? }`.
- School-level dashboards only show groups of 10 or more learners (k-anonymity).
- The server's `/api/stats` already reports archive totals by language and kind.

## 5. Reporting

| Audience | What | When |
|---|---|---|
| Communities and councils | Archive growth, what was recorded, takedowns | Monthly (WhatsApp summary + an in-person meeting each quarter) |
| Schools | Class engagement, learning gains | End of term |
| Funders | KPIs vs. targets, stories, finances | Quarterly + final |
| Public | Transparency report, open evaluation | Annually |
