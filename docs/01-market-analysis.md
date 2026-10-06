# 01 · Market & Competitor Analysis

> Goal: understand who already works on language learning and heritage preservation, where they stop, and the gap DigiHeritage fills.

## 1. The problem in numbers

- South Africa has **12 official languages**. South African Sign Language became the 12th on 19 July 2023 ([The Presidency](https://www.thepresidency.gov.za/president-cyril-ramaphosa-enact-sign-language-12th-official-language)).
- Census 2022 home languages: isiZulu **24.4%**, isiXhosa **16.3%**, Afrikaans **10.6%**, Sepedi **10%**, English only **8.7%** ([Polity / Stats SA](https://www.polity.org.za/article/sas-population-swells-to-62-million-2022-census-2023-10-10)).
- PanSALB has raised concern about falling numbers of isiNdebele speakers in schools and the reported drop in SASL users in the census ([PanSALB](https://www.pansalb.org/pansalb-expresses-concern-regarding-south-african-sign-language-statistics-2/)).
- Most digital content, and most AI, is built for English. Lelapa AI points out that only about 1 in 10 South Africans speak English at home ([TrendWatching on Vulavula](https://www.trendwatching.com/innovation-of-the-day/vulavula-brings-ai-speech-and-text-powers-to-south-african-languages)).

**What this means:** most people still speak the languages. What's being lost is the *depth*: idioms, praise poetry, songs, recipes, history and stories held by elders that don't get passed on to young people who live in English online.

## 2. Landscape

| Product / project | What it does well | Where it stops (vs. DigiHeritage) |
|---|---|---|
| **Duolingo** (isiZulu) | Gamified learning that people love, huge reach. Zulu and Xhosa were announced with the Trevor Noah Foundation and Nal'ibali ([Travel Noire](https://travelnoire.com/trevor-noah-teams-duolingo-south-africa)) | Small Zulu course, and Xhosa reportedly withdrawn in 2023 ([DuolingoGuides](https://duolingoguides.com/duolingo-xhosa/)). Needs data, gives no community contribution, no culture or oral history, and most SA languages are missing |
| **African Storybook** (Saide) | Thousands of openly licensed picture books in African languages, readable offline. SA languages include isiZulu, isiXhosa, isiNdebele, siSwati, Xitsonga, Tshivenda, Sesotho, Setswana, Sepedi and Afrikaans ([Google Play](https://play.google.com/store/apps/details?id=org.saide.ASbReader&hl=en_US), [ASb](https://my.africanstorybook.org/about.php)) | Early-reading books for ages 2–10. No gamified language learning, no audio archiving, no P2P sharing. **This is a partner and content source (CC-BY), not a competitor** |
| **Nal'ibali** | National reading-for-enjoyment campaign, multilingual stories | Literacy campaign, not an archive or learning game. Possible partner |
| **FirstVoices** (Canada) | Indigenous language archive plus dictionary and keyboard apps. Communities control what is public or private ([YES! Magazine](https://www.yesmagazine.org/social-justice/2020/04/15/technology-indigenous-languages), [UBC](https://indigenous.educ.ubc.ca/indigenous-language-apps/)) | Built for Canadian, US and Australian languages, and not gamified for youth. **Our closest model for community governance** |
| **Mukurtu CMS + Local Contexts TK Labels** | Archive software with cultural protocols and Traditional Knowledge labels set by communities ([Mukurtu](https://mukurtu.org/support/traditional-knowledge-labels-faq/)) | Made for institutions (web CMS), not mobile-first, not offline P2P, no learning layer. **We copy its access-level model** |
| **Kolibri** (Learning Equality) | Offline-first learning platform with peer-to-peer sync over a local network, no internet needed ([Learning Equality](https://blog.learningequality.org/kolibri-v0-15-the-take-home-release-3da83f1df124)) | General education content, no heritage contribution. **Our technical model for offline sync, and a possible distribution channel (a Kolibri channel)** |
| **Lelapa AI – Vulavula** | Speech-to-text, text-to-speech, translation and NER for SA languages ([TrendWatching](https://www.trendwatching.com/innovation-of-the-day/vulavula-brings-ai-speech-and-text-powers-to-south-african-languages)) | An API for businesses, not a consumer product. **Potential AI partner for transcribing recordings** |
| **InHeritage / AR-VR heritage apps** (research) | Immersive experiences | Need expensive hardware and data, so they don't work in rural SA |
| **StoryCorps-style oral history apps** | Simple interview recording | US-centred, cloud-only, no language learning, no cultural access controls |
| **WhatsApp voice notes** (the real incumbent) | Everyone already uses them, and they work over low bandwidth | No structure, search, consent, provenance or permanence. Knowledge disappears in chat history |

## 3. The gap

No single product puts these five things together:

1. **Gamified learning** of *all* SA languages, including the ones the big apps ignore
2. **Community contribution**: youth record elders, and those recordings become learning content (pronunciations, stories, songs)
3. **Cultural protocols**: per-item access (Public / Community / Family / Restricted) plus consent and provenance
4. **Truly offline + P2P**: the app works with no data, and content travels phone-to-phone
5. **Local context**: SA languages, SA stories, SA schools and SA data costs

## 4. Positioning

> **"Duolingo meets FirstVoices, built for a phone with no data."**
> Young people learn their languages through play, and earn their way up by recording and protecting the knowledge of their elders.

### Differentiators to defend

| Differentiator | Why it's hard to copy |
|---|---|
| Community-sourced audio becomes lesson audio | Network effect: every recording improves the product for everyone learning that language |
| Cultural-protocol engine | Earns trust from elders and traditional leaders. Built *with* communities, not bolted on afterwards |
| Offline-first + `.dhpack` P2P | Reaches the users big apps don't serve: rural areas, people with no data, low-end Android phones |
| Custodian verification layer | Quality and authenticity that crowdsourcing alone can't give |
| Partnerships (schools, PanSALB, ASb, Nal'ibali) | Distribution and legitimacy |

## 5. Target segments

| Segment | Need | Entry point |
|---|---|---|
| **Learners 13–25** (primary) | Connect with their identity, cross-cultural friendships, school marks | Lessons, streaks, "Heritage Reporter" challenges |
| **Elders and knowledge holders** | Be heard, pass things on, control how their knowledge is used | Being recorded by their grandchildren. Custodian role |
| **Teachers** (Life Orientation, Home Language, FAL, History) | CAPS-aligned material in African languages, oral history projects | Class packs, assignments |
| **Community and cultural organisations, museums** | Low-cost digitisation | Community hub server, moderation dashboard |
| **Diaspora and urban families** | Teach their kids home languages | Family-access packs |

## 6. Risks seen in the market

- **Big tech moves in** (for example Duolingo adds more SA languages). *Mitigation:* our moat is community content, governance and offline reach, not drills.
- **Projects die after the grant ends.** Many heritage apps disappear once funding stops. *Mitigation:* see [07-funding-sustainability](07-funding-sustainability.md). Open formats mean the archive outlives the app.
- **Fragmentation**: lots of small apps, each with a few hundred users. *Mitigation:* partner (ASb content, Kolibri channel, Vulavula AI) rather than compete.
