# 07 · Funding & Sustainability

> Heritage apps often die when the grant runs out. The plan below aims for **diversified income** with a **free core for every learner and community**.

## 1. Model: free core, paid institutional layers

| Free forever | Paid by institutions or sponsors |
|---|---|
| All lessons, stories, recording, P2P sharing, personal archive | **Teacher and school dashboards** (district or provincial contracts) |
| Community archive sync for Public items | **Institutional archive hosting** for museums, universities, municipalities and traditional councils (private instances, custom protocols, exports) |
| Custodian tools for community councils | **Community hub kits**: Raspberry Pi hub + setup + training (CSI-funded) |
| Open data formats and exit rights | **Sponsored language packs**: a company funds building a language pack (credited, never ads inside lessons) |
| | **Licensing** of council-approved content to publishers and broadcasters, with **benefit-sharing to communities** (IK Act aligned) |

**Hard rule:** no advertising to minors and no sale of data, ever.

## 2. Funding pipeline (to research and verify current calls)

Check each funder's current calls, eligibility and deadlines. Programmes change every year.

### South African public sector

| Source | Fit |
|---|---|
| **Department of Sport, Arts and Culture (DSAC)**: heritage, language and Mzansi Golden Economy-type programmes | National language and heritage mandate |
| **National Lotteries Commission**: arts, culture & national heritage sector | Large, multi-year community projects |
| **National Heritage Council (NHC)** | Living heritage, intangible cultural heritage |
| **PanSALB** (including its provincial language committees and the Khoi, Nama and San Language Board) | Language development, legitimacy, content verification |
| **National Arts Council** | Storytelling, music and creative content |
| **Department of Basic Education / provincial education departments** | School rollout, CAPS alignment, Heritage Month in schools |
| **Technology Innovation Agency (TIA)**, **NRF**, **SADiLaR** | Tech innovation grants, research partnerships, language resources |

### Corporate social investment (CSI) & foundations

| Source | Fit |
|---|---|
| Mobile network operators' foundations (Vodacom, MTN, Telkom, Cell C) | **Zero-rated data** for sync, hub connectivity, school programmes |
| Bank and retail CSI (B-BBEE socio-economic development spend) | Sponsor a language pack or a school cohort |
| Local foundations focused on youth, education and social innovation | Seed and pilot grants, innovation awards |

### International

| Source | Fit |
|---|---|
| **UNESCO International Decade of Indigenous Languages (2022–2032)** network | Visibility, partnerships, alignment |
| Tech philanthropy (for example Google.org, Mozilla Foundation, Wikimedia grants) | Open-source and open-knowledge funding, AI for low-resource languages |
| Endangered-language funds (for example Arcadia's ELDP) | **Khoi and San languages** (for example N|uu, which has very few remaining speakers): a natural, high-urgency extension of the platform |
| Development agencies and embassies' cultural funds | Social cohesion programmes |

## 3. Five-year financial sketch (indicative)

| Year | Users (MAU) | Main income | Approx. budget |
|---|---|---|---|
| 2027 (pilot) | 400 → 2k | Grants + seed CSI | R1–3.4M |
| 2028 | 25k | Grants + 1 provincial education contract + 3 sponsored packs | R5M |
| 2029 | 100k | Education contracts, institutional hosting, CSI | R8M |
| 2030 | 250k | ≥ 40% earned income (contracts, hosting, licensing) | R12M |
| 2031 | 500k | ≥ 50% earned income | R16M |

Cost drivers stay low: offline-first design means little server bandwidth. Audio is Opus at 32 kbps, about 14 MB per hour. An archive of 100k recordings averaging 5 minutes is about **120 GB**, which costs very little to store per month on object storage.

## 4. Legal structure

- **Non-profit company (NPC)** with **PBO status** (section 18A tax-deductible donations, which matters to CSI funders) and B-BBEE socio-economic development recognition for donors.
- Optional later: a for-profit subsidiary for institutional hosting and licensing contracts, with profits flowing back to the NPC and community benefit funds.
- Code under an open-source licence (for example AGPL-3.0 for the server and MIT for client libraries). The content licence is set **per item by communities**, not by the company.

## 5. Partnerships to pursue first

1. **2–3 pilot schools** (different provinces and languages). Distribution and evaluation.
2. **African Storybook / Saide**. CC-BY stories in all SA languages ([ASb](https://my.africanstorybook.org/about.php)).
3. **Nal'ibali**. Reading-for-enjoyment network and storytellers.
4. **A university linguistics or African languages department** or **SADiLaR**. Content verification and evaluation.
5. **PanSALB provincial language committees**. Custodian councils and legitimacy.
6. **A mobile operator**. Zero-rated sync endpoint.
7. **Lelapa AI** (or similar). SA-language ASR for draft transcripts, under strict data-sovereignty terms.
8. **Learning Equality (Kolibri)**. Distribute lessons as a Kolibri channel in offline school deployments ([Kolibri](https://blog.learningequality.org/kolibri-v0-15-the-take-home-release-3da83f1df124)).
