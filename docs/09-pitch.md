# 09 · Pitch Kit

## One-liner

**DigiHeritage is "Duolingo meets a living heritage archive" for South Africa.** Youth learn indigenous languages through play, record their elders' stories, songs and recipes, and share them phone-to-phone, even without data.

## One-page summary

**Problem.** Young South Africans live their digital lives in English. Most still speak their home languages, but the *depth* is slipping away: idioms, praise poetry, songs, recipes and family histories held by elders. Big apps cover only a fraction of our 12 official languages, need data, and treat culture as an afterthought. Communities also worry about who controls recordings of their knowledge.

**Solution.** An offline-first app with three loops:
1. **Learn:** bite-sized gamified lessons and stories in SA languages, with spaced repetition, XP, streaks and badges.
2. **Preserve:** youth become *Heritage Reporters* who record elders with consent. Every item has a community access level (Public / Community / Family / Restricted) and a provenance trail. Community recordings become the audio for lessons.
3. **Share:** heritage packs move phone-to-phone via Quick Share, Bluetooth, WhatsApp or SD card. They sync to a moderated community archive when Wi-Fi is available.

**Why now.** SASL became the 12th official language in 2023. We're in the UNESCO International Decade of Indigenous Languages (2022–2032). SA-language AI is emerging (for example Lelapa AI). Smartphones are now widespread, but data is still expensive.

**Traction (Oct 2026).** A working MVP: 6 languages, 4 stories, recording, P2P packs, a sync server with moderation, and 22 automated tests. Live demo available.

**Differentiation.** Community-sourced audio feeds the lessons (a network effect). A cultural-protocol engine earns elders' trust. It's truly offline and P2P. It covers all SA languages, including ones that big apps ignore.

**Business model.** Free for learners and communities. Income comes from education department contracts (teacher dashboards), institutional archive hosting, CSI-sponsored language packs and community hub kits, plus licensing with benefit-sharing to communities.

**Impact targets (pilot).** 400 learners, 1,000+ archive items, 3,000+ minutes of elder voices, ≥ 20% vocabulary gain, measurable increase in language pride.

**Ask.** R970k (lean) to R3.4M (full) for a 12-month, 3-province pilot launching on **Heritage Day, 24 September 2027**. We are also looking for school, linguistic and telco partners.

## Three-minute pitch script

> **[Hook — 20s]** "Sawubona. In isiZulu it means *I see you*. But how many of our young people can greet their grandmother properly in her language, or sing the songs she sang? Every time an elder passes, a library goes with them."
>
> **[Problem — 30s]** "South Africa has twelve official languages, but our kids' phones speak English. Language apps cover only one or two of our languages, they need data, and they treat culture as an afterthought. Our elders' stories live in WhatsApp voice notes that disappear."
>
> **[Solution — 60s]** "DigiHeritage turns heritage into a game that young people actually want to play. They learn through five-minute lessons and stories, and earn XP. Then they level up by becoming Heritage Reporters: recording gogo's recipe, mkhulu's drum rhythms, a family proverb. Consent and cultural protocols are built in. Sacred knowledge never leaves the phone. Then they share it, phone to phone, over Bluetooth, with no data at all. When the school Wi-Fi is on, public stories sync to a community archive that elders moderate."
>
> **[Demo moment — 30s]** "Here's a learner completing an isiXhosa greeting lesson… here she records her grandmother's umngqusho recipe… and here it arrives on her cousin's phone in another province, with Gogo's voice and the full chain of who recorded and shared it."
>
> **[Why us / moat — 20s]** "Every recording makes the lessons better for everyone. That's a network effect no big app has for our languages. And because communities control their knowledge, elders trust us."
>
> **[Ask — 20s]** "We're piloting in three provinces next year and launching on Heritage Day 2027. We're looking for funding partners, schools and a telco to zero-rate our sync. Help us make sure our languages don't just survive. Help them live. Ngiyabonga."

## Demo script (5 minutes, using this repo)

1. `npm run dev` → open the preview. **Onboard** as "Thandi", learning isiXhosa.
2. **Learn → Unit 1 Greetings**: show the culture note, then complete the lesson. Point out the XP toast, the streak and the *First Words* badge.
3. **Phrasebook → 🎙️ on "Molo"**: record a pronunciation. Back in the lesson, 🔊 now plays a human voice and a *listen* exercise appears.
4. **Stories → Gogo's Three-Legged Pot**: tap a vocab chip, then take the quiz.
5. **Home → Save a recipe**: show the consent gate, recorder, access levels and provenance.
6. **Share → Create pack**: show the share sheet or download. In a second browser profile, **Receive** and import it. Show "Received from Thandi" in provenance.
7. **Share → Sync now**: in another profile, sync and watch the item download from the community archive.
8. **Profile**: badges, weekly chart, impact stats.

## FAQ for judges and funders

- **Isn't this just Duolingo?** No. Duolingo teaches from a fixed course. We *grow* courses and an archive from the community, work offline, and protect cultural protocols.
- **What about accuracy?** Every item shows its verification status. Custodian councils verify, and seed content is marked as draft until verified.
- **What stops sacred knowledge leaking?** The Restricted level is enforced in code at every exit point and re-checked on import and on the server. On top of that we train recorders and use custodian moderation.
- **Who owns the content?** Communities do. We are stewards. No AI training or commercial use happens without collective consent and benefit-sharing.
- **How will you sustain it?** Education contracts, institutional hosting, CSI-sponsored packs and hub kits. The core stays free. Open formats mean the archive outlives us.
