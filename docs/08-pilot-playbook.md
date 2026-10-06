# 08 · Pilot Playbook

A step-by-step guide to running DigiHeritage in a school or community. It is written so a teacher or community coordinator can follow it.

## 1. Choose sites

Aim for variety, so you learn how the app works in different conditions:

| Site type | Example | Why |
|---|---|---|
| Urban township school | Gauteng, isiZulu / Sesotho mix | Multilingual peers, decent connectivity |
| Rural school | Eastern Cape (isiXhosa) or Limpopo (Xitsonga / Tshivenḓa / Sepedi) | Tests offline P2P, strong elder knowledge |
| Community centre or library | Any province | Tests use outside school and with mixed ages |

Pick sites with a champion teacher or leader, at least 50% of learners with access to an Android phone (own or family), and support from the principal or community.

## 2. Before launch (4–6 weeks)

- [ ] MoU signed with school or district, plus Information Officer details shared
- [ ] Guardian consent forms (home language) sent and collected
- [ ] Custodian council (3–5 elders + teacher + youth rep) formed. Protocols agreed: what may be recorded, and what is Restricted
- [ ] Starter phrases and stories in the pilot languages verified by custodians
- [ ] Local hub set up (optional but recommended). See §6
- [ ] Baseline survey and language pre-test done ([06](06-impact-measurement.md))
- [ ] Teacher trained (2 hours). See §4

## 3. Launch day (90 minutes)

1. **Welcome by an elder** (10 min): why our languages and stories matter.
2. **Install** (15 min): scan a QR code → open the app → "Add to Home screen". On Android Chrome the app works offline from then on. With a hub, install over the hub's Wi-Fi with no mobile data needed.
3. **First lesson together** (15 min): everyone completes the "Greetings" unit in a language that is *not* their home language, then greets a classmate in it.
4. **Consent & ethics** (15 min): role-play asking an elder for permission, using the consent script ([04 §7](04-data-governance-ethics.md#7-consent-script-template-to-translate-into-each-language)). Discuss what must never be recorded.
5. **First recording** (20 min): in pairs, record each other saying a proverb or a phrasebook word.
6. **Share** (10 min): send a pack to a neighbour via Quick Share / Bluetooth, and import it.
7. **Homework**: "Heritage Reporter mission #1: ask an elder at home about a game they played as a child."

## 4. Teacher guide (summary)

| Week | Classroom activity (20–30 min) | Home mission |
|---|---|---|
| 1 | Launch day | Record an elder: childhood games |
| 2 | Unit 2 + story "Hare and the Drought Well". Discuss Ubuntu | Learn and record a family proverb |
| 3 | Unit 3 (family). Make a class family-word wall | Record a family recipe (Recipe type) |
| 4 | Share circle: play 3 recordings (Public or Community only). Custodian visit | Interview: "What has changed in our community?" |
| 5 | Learn a 2nd language: pair with a classmate who speaks it | Teach a family member 5 words |
| 6 | Story writing: retell an elder's story in your own words | Record a song (with permission) |
| 7 | Custodian review session: elders verify class recordings | Share a pack with a relative |
| 8 | **Showcase**: play the best recordings, award badges, invite families (ideally around **Heritage Day, 24 September**) | – |

CAPS links: Home Language and First Additional Language (listening and speaking, oral tradition), Life Orientation (identity, diversity, social responsibility), History (oral history methodology, Grade 10–12 heritage investigation).

## 5. Weekly support rhythm

- **Monday:** coordinator sends the week's mission over WhatsApp (text + voice note in the home language).
- **Wednesday:** 15-minute check-in with the champion teacher.
- **Friday:** if there's a hub, sync. Coordinator reviews the moderation queue with custodians.
- Keep a **field log**: device problems, questions, what delighted people, what confused them.

## 6. Setting up a local hub (offline school server)

Hardware: Raspberry Pi 4/5 (4 GB) or any old laptop, a 64 GB+ SD card or SSD, and a USB power supply. Optionally a travel router.

```bash
# on the hub (Raspberry Pi OS / Ubuntu, Node ≥ 20)
git clone https://github.com/LulamileMkhungela/DigiHeritage.git
cd DigiHeritage && npm run setup && npm run build
DH_CUSTODIAN_TOKEN=<long-random-secret> npm start     # serves app + API on :8787
```

- Turn on the Pi's Wi-Fi hotspot (or use the router). Learners join it, open `http://<hub-ip>:8787`, install the PWA and sync. **No internet needed.**
- For installable PWAs over the hub, use HTTPS: a local certificate via `mkcert`, or a reverse proxy such as Caddy.
- The hub can later push to the cloud server when it gets connectivity (v1 hub-to-cloud sync).
- Back up `server/data/` weekly to a USB stick kept by the principal.

## 7. Troubleshooting

| Problem | Fix |
|---|---|
| "Microphone error" | Allow mic permission in browser settings. Must be HTTPS or localhost. Otherwise use "attach an audio file" with the phone's recorder app |
| Share button downloads instead of opening share sheet | Desktop or older browser: send the downloaded `.dhpack` via WhatsApp or Bluetooth manually |
| Phone storage full | Share your items to a hub or relative, then delete large recordings. v1 shows storage warnings |
| iPhone users | Install via Safari → Share → Add to Home Screen. Share packs with AirDrop or WhatsApp |
| Import says "altered or damaged" | The file was corrupted in transit, so ask for it to be sent again. Some messengers compress files, so send as a "document" |

## 8. Safeguarding

- Learners never record elders alone in unfamiliar homes. Missions are done with family members.
- No full names, school names or locations of minors in Public items.
- A clear contact for complaints or takedowns, posted in the classroom.
- Custodians and the teacher can pause the pilot at any time.
