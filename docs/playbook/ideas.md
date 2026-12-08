# Picking Topics for "Every X Explained" Videos

Read this before choosing a topic. Last researched: 2026-12-07. YouTube Studio tools change often, so check that a tool still exists before relying on it.

Labels: **[Opinion]** = judgment or creator lore, not verified. **[Unverified]** = claim seen but not confirmed from a primary source. **(vendor)** = the source sells a tool it is describing.

---

## 0. Two rules that come before topic choice

- **Every video must feel distinct, not templated.** Since July 15, 2025, YouTube's YPP policy calls this "inauthentic content": content that is mass-produced, generic, repetitive or templated is not eligible to earn money. The policy names image slideshows, templated storylines, scrolling text with little narration or educational value, and videos that mostly read out text the creator didn't write ([YPP policies](https://support.google.com/youtube/answer/1311392?hl=en)). The same intro and outro are fine if the main content changes. A series is fine if each video has its own focus (same source).
- **July 2026 clarification:** a channel with too much generic/templated content, off-putting/distressing content, or AI personas (AI versions of real people) discussing finance, legal or medical topics cannot monetize ([TechCrunch, 2026-07-20](https://techcrunch.com/2026/07/20/youtube-clarifies-policies-around-ai-slop-and-upsetting-videos/)). The article covers AI personas only, not TTS voices. **[Unverified]** whether TTS narration alone draws extra scrutiny. Neither source says it does. Our safeguard is original scripts with real explanation for each item.

---

## 1. Demand signals (do people want this?)

- **YouTube search autocomplete.** Type the topic stem ("every type of…", "all … explained") into YouTube search and record the suggestions. Guides treat autocomplete suggestions as evidence of real search demand ([Backlinko](https://backlinko.com/hub/youtube/youtube-keyword-research); [vidIQ (vendor)](https://vidiq.com/blog/post/youtube-keyword-research/)). Bulk autocomplete tools exist, e.g. [Keywords Everywhere (vendor)](https://keywordseverywhere.com/tools/youtube-keyword-tool/). Their search-volume numbers are third-party estimates.
- **Google Trends with the YouTube Search filter.** Trends can be filtered to YouTube Search ([TechCrunch, 2017](https://techcrunch.com/2017/11/27/google-trends-now-surfaces-data-from-news-images-youtube-and-shopping-verticals)). Values are relative, normalized and scaled 0–100, and based on a sample of searches. Low-volume terms show as 0 ([Trends FAQ](https://support.google.com/trends/answer/4365533?hl=en)). This means Trends compares topics against each other and shows direction (rising, falling, seasonal). It does not give absolute volume. You can compare multiple terms and set filters per term ([Compare terms](https://support.google.com/trends/answer/4359550)).
- **YouTube Studio Trends tab** (Analytics → Trends). It shows top searches from your audience over the last 28 days, "Breakout videos" from similar creators, audience-interest levels from very low to very high, and **content gaps**. YouTube defines a content gap as "when viewers can't find enough quality search results on YouTube for a specific search" ([Explore trends](https://support.google.com/youtube/answer/11962757)). YouTube says the Studio layout is changing from July 2026 (same page).
- **Inspiration tab: being retired.** YouTube has been gradually deprecating it since August 2026 and points to **Ask Studio** instead ([Inspiration tab help](https://support.google.com/youtube/answer/15575509?hl=en)).
- **Research tab (experimental).** Spotted in August 2026 with "a small number of users". It shows other creators' videos with an outlier multiplier and a "Watched by my viewers" filter. YouTube has announced no wider rollout ([Tubefilter, 2026-08-05](https://www.tubefilter.com/2026/08/05/youtube-research-tab-outlier-multipliers-viewer-comparison-data/)).
- **Wikipedia "List of …" pages and pageviews.** Use [Pageviews Analysis](https://meta.wikimedia.org/wiki/Pageviews_analysis) (pageviews.wmcloud.org) to compare up to 10 pages. **Massviews** can pull every article in a category or every page a list links to, which shows which items in a candidate list people actually look up. Caveat: Topviews can show "inexplicably high" counts from automated traffic, so compare desktop and mobile views. Redirect views are not counted for the target page (same source).
- **Reddit / forums / Q&A.** **[Opinion]** Repeated "what's the difference between all the types of X?" threads are a good sign. No official source quantifies this. Question tools like AnswerThePublic are mentioned in keyword guides ([Backlinko](https://backlinko.com/hub/youtube/youtube-keyword-research)).
- **Evergreen vs trend.** YouTube advises mixing timely topics with "long-lasting videos that can bring in viewers for years to come" ([YouTube Creators](https://www.youtube.com/creators/how-things-work/content-creation-strategy/)). **[Opinion]** Our format suits evergreen topics best.

---

## 2. Outlier videos (proof a topic beats a channel's norm)

**Definition.** An outlier is a video whose views are far above its own channel's baseline. vidIQ: "measures a video's performance relative to the average performance of other videos on the same channel… within a similar timeframe" ([vidIQ help (vendor)](https://support.vidiq.com/en/articles/9660010-uncover-top-performers-outliers)).

**Manual method** ([OutlierKit (vendor)](https://outlierkit.com/resources/how-to-find-outlier-videos/)):
1. Open the channel's Videos tab, sort by newest, and record views for the last 30–50 videos.
2. Compute the baseline. **Use the median, not the mean**, so one old viral hit doesn't inflate it ([Apify actor (vendor)](https://apify.com/zaiq/youtube-outlier-finder)).
3. Flag videos at ≥3x baseline. 5x is strong and 10x+ is a "super outlier" (OutlierKit).
4. Prefer outliers from the last 3–6 months, with a baseline from the last 6–12 months. Older videos have had longer to build up views (OutlierKit).
5. A secondary signal is views divided by subscribers: above 5:1 is strong and below 2:1 is weak (OutlierKit's heuristic, **[Unverified]** beyond that vendor).
6. Record the *topic* that broke out, then check whether the same topic broke out on several channels. One outlier could be luck. A topic that breaks out on several channels is a pattern. **[Opinion]**

**Tools:** vidIQ Outliers (colour tiers <2x / 2–5x / 5–10x / >10x, with filters by subscriber range and publish date; advanced filters are paid) ([vidIQ (vendor)](https://support.vidiq.com/en/articles/9660010-uncover-top-performers-outliers)). OutlierKit (vendor). Apify scrapers (vendor). YouTube's own Research tab, where you have access (Tubefilter, above).

**Format evidence for our niche (estimates, vendor-generated):** OutlierKit's AI-generated analysis of one "Every X Explained" channel lists top videos such as "Every Mental Disorder & Their Effects Explained" (5.7M views, ~29.7x typical), "Every Drug & It's Effect Explained" (5.4M, ~28.1x), "Every Sleeping Position…" (3.9M) and "Every Major Religion… Explained" (2.0M). It credits catalog-style titles that promise complete coverage and "you"-centred hooks ([OutlierKit channel page (vendor)](https://outlierkit.com/channel/everythingprofessor)). Its baseline is the recent median, and revenue figures are estimates (same page). The same vendor warns of copycat channels using AI voiceovers ([search result summary](https://outlierkit.com/channel/justexplainedyt), **[Unverified]**).

---

## 3. Judging competition

Search the exact title phrase in YouTube (logged out or incognito if possible) and record the top ~10 results:

- **Count and age.** If the top results are old, poorly made or only loosely relevant, the topic may be underserved. This matches YouTube's own content-gap definition, "no results, no exact match, or only old or low-quality videos" ([Explore trends](https://support.google.com/youtube/answer/11962757)).
- **Views vs channel size.** Are the top videos outliers on small channels (beatable) or normal uploads on huge channels (hard)? **[Opinion]**
- **Quality and completeness.** Count how many items they cover, look for errors and dated info, and check runtime. If the best video covers 15 items and the topic has 60, that is a gap. **[Opinion]**
- **How search ranks.** YouTube search weighs relevance (title, description, content), engagement (e.g. watch time for that query) and quality (authority signals, which matter more for news, politics and medical topics) ([How YouTube search works](https://support.google.com/youtube/answer/16090438)). Avoid authority-heavy topics like medical and news, where a TTS channel is unlikely to rank. **[Opinion]**
- **Topic decline.** YouTube lists "the topic your videos are focused on is declining in popularity" as one reason views drop ([Performance FAQ](https://support.google.com/youtube/answer/141805?hl=en)). Check the Trends direction first.
- **Old outliers still earning views** are an opening for a fresher, deeper version (ytgrowth.io, seen in search results only, **[Unverified]**).
- **Don't target the same keyword twice.** Your own videos would compete with each other ([Backlinko](https://backlinko.com/hub/youtube/youtube-keyword-research)).

---

## 4. What makes a list topic binge-watchable

Mostly **[Opinion]**. Supporting sources are noted where they exist.

- **Enough items:** at least ~25 real, distinct items for a 20+ minute video, and 50+ for an hour. Thin lists end up padded.
- **Familiar + surprising mix:** open with items viewers recognise, then add obscure ones that make them think "I didn't know that". The "you"-centred hook (things *you* might have or do) appears in top performers ([OutlierKit (vendor)](https://outlierkit.com/channel/everythingprofessor)).
- **Natural ordering:** by size, time, frequency, danger or obscurity (an "iceberg" ordering). Viewers should sense progress.
- **Curiosity per item:** each item needs one concrete hook (a fact, number or consequence). Without one it's a definition dump, which also risks looking "templated" under YPP rules ([YPP policies](https://support.google.com/youtube/answer/1311392?hl=en)).
- **Front-load strong items.** YouTube notes audiences "generally taper off" during a video and suggests moving compelling content earlier. The Intro metric measures how many viewers are still watching after 30 seconds ([Audience retention help](https://support.google.com/youtube/answer/9314415?hl=en)).
- **Evergreen:** the facts won't go stale within a year ([YouTube Creators](https://www.youtube.com/creators/how-things-work/content-creation-strategy/)).
- **Visualisable:** each item can be shown with original visuals, not a slideshow of stock images ([YPP policies](https://support.google.com/youtube/answer/1311392?hl=en)).

---

## 5. Advertiser-safety: topics to avoid or handle carefully

Official page: [Advertiser-friendly content guidelines](https://support.google.com/youtube/answer/6162278) (verified 2026-12-07). Rules apply to "all portions" of a video: title, thumbnail, description and tags. "Context is very important." Categories: inappropriate language, violence, adult content, shocking content, harmful acts and unreliable content, hateful and derogatory content, recreational drugs, firearms, controversial issues, sensitive events, enabling dishonest behaviour, inappropriate content for kids, tobacco, and incendiary/demeaning content (same page).

**Avoid as a whole video topic:**
- Lists that exploit tragedies: "every mass shooting", "every terror attack". Content that "profits from or exploits a sensitive event" gets no ads (same page).
- Graphic war, gore or death lists: graphic depictions of injury or death get no ads "in any context" for war footage (same page).
- Drug how-tos or drug reviews, gun-modification lists, cheating/hacking lists, sexual content (same page).
- Lists whose purpose is to shock (same page).

**OK with care (educational framing, nothing graphic in title or thumbnail):**
- Drugs: "scientific effects of drug use" are ad-eligible when the content doesn't promote or glorify use (same page). **Note the tension:** "Every Drug Explained" is a proven outlier (§2) but sits close to this line.
- Controversial issues (suicide, self-harm, abuse): non-graphic mentions can earn ads, but educational or documentary videos where these are the *main topic* get **limited ads** (same page). Avoid mental-health or medical lists that dwell on self-harm.
- Historical death and violence: non-graphic or obscured material is fine. Describing graphic details of tragedies means limited ads (same page).
- Profanity: "hell" and "damn" are fine. Stronger words in titles or thumbnails mean limited or no ads (same page).

**Self-certification:** YPP creators rate their own videos. Consistently accurate ratings can mean fewer yellow icons, but a wrong rating doesn't protect you ([Self-certification](https://support.google.com/youtube/answer/7687980); [Icon guide](https://support.google.com/youtube/answer/9208564)).

---

## 6. Vetting checklist (do every step, write results in the topic note)

1. **Policy pre-check:** does the topic touch any category in §5? If it is a sensitive event, graphic or promotional, **reject**. If it is a controversial main topic, expect limited ads and justify it or reject.
2. **Autocomplete:** record 3+ YouTube suggestions for the topic stem. None means weak demand.
3. **Trends:** compare against 2–3 alternatives with the YouTube Search filter over 5 years. Note whether it is flat, rising, falling or seasonal.
4. **Wikipedia:** find the "List of…" page or category. Count the items (≥25?). Run Massviews to find which items people look up.
5. **Outliers:** find ≥2 videos on this topic at ≥3x their channel's median, published in the last ~12 months.
6. **Competition:** top 10 results. Record age, views, channel size and item count. Name the gap (fresher, more complete, clearer).
7. **Binge test:** a natural ordering exists, there is a familiar-to-surprising mix, and you can write one hook per item.
8. **Originality:** confirm the script will add real explanation and original visuals, not reading or slideshows ([YPP policies](https://support.google.com/youtube/answer/1311392?hl=en)).
9. **Not a duplicate** of one of our own videos' target keywords.
10. **Decide:** go only if steps 1, 2, 5 and 6 pass.

---

## Sources disagree

- **Outlier threshold:** OutlierKit uses ≥3x ([source](https://outlierkit.com/resources/how-to-find-outlier-videos/)). vidIQ starts colour tiers at 2x ([source](https://support.vidiq.com/en/articles/9660010-uncover-top-performers-outliers)). OutlierKit's own channel pages count ≥1.5x the median ([source](https://outlierkit.com/channel/everythingprofessor)).
- **Baseline:** vidIQ and OutlierKit's guide use the **average**. The Apify actor and OutlierKit's channel pages use the **median** ([Apify](https://apify.com/zaiq/youtube-outlier-finder)).
- **Where the idea tools live:** the Inspiration help page says Content → "Get Inspired", while older coverage placed it under Analytics. It is now being deprecated in favour of Ask Studio ([help](https://support.google.com/youtube/answer/15575509?hl=en)). Trends lives under Analytics ([help](https://support.google.com/youtube/answer/11962757)). "Research" is a separate experiment ([Tubefilter](https://www.tubefilter.com/2026/08/05/youtube-research-tab-outlier-multipliers-viewer-comparison-data/)).
- **Google Trends comparison limits:** a search snippet said 5 groups × 25 terms. The help page I opened says 8 groups × 50 terms ([help](https://support.google.com/trends/answer/4359550)). Trust the help page.
- **AI/TTS:** press coverage implies AI-voice-over-repurposed-media channels are targeted ([search results summary, e.g. TechCrunch 2025](https://techcrunch.com/2025/07/09/youtube-prepares-crackdown-on-mass-produced-and-repetitive-videos-as-concern-over-ai-slop-grows)). The official policy page does not mention TTS. It targets templated or unoriginal content and readings of others' text ([policy](https://support.google.com/youtube/answer/1311392?hl=en)).
