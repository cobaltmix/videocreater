# Editing, Pacing, Text, Audio & Upload Specs — Playbook

Scope: long "Every X Explained" compilation videos (20–60+ min, TTS narration, rendered with Remotion). Read this before editing, assembling, rendering, or uploading.

Labels: **[Opinion]** = creator advice or our house choice, not a standard. **[Unverified]** = commonly repeated but no authoritative source found. Everything else has a source link next to it.

Research date: 2026-12-07.

---

## 1. Visual change frequency

**What is actually sourced**
- YouTube's own retention help gives **no** editing-pace or cut-frequency rule. It defines the intro metric as the share of viewers still watching after the first 30 s, says dips mean viewers left or skipped, and suggests putting strong content earlier because audiences shrink over the length of a video ([YouTube Help: key moments / audience retention](https://support.google.com/youtube/answer/9314415)).
- Film research: average shot length in Hollywood films fell from about 8–10 s (1960s) to about 3–4 s (2005) in Cutting et al.'s sample, and Cutting connects this to attention rhythms ([Cornell News](https://news.cornell.edu/node/271563); [PMC 160-film reanalysis](https://pmc.ncbi.nlm.nih.gov/articles/PMC3485803)). This is about feature films, **not** YouTube explainers. Film scholar Barry Salt disputed parts of the analysis ([Cinemetrics](https://cinemetrics.uchicago.edu/article/39af4abd-7e2a-4e93-a002-fa2b9ee084d7)).
- No peer-reviewed or YouTube-published number for "how often an explainer should change the picture" was found. **Do not quote one as fact.**

**Creator lore (all [Opinion])**
- "Some form of visual change every 5–7 s" (quoted from EditMyReels), "every 10–15 s in the opening", "reset attention every 30–60 s", "first deliberate interrupt at about 25–35 s" ([Pixflow blog](https://pixflow.net/blog/?p=93140)). Other blogs give 10–20 s, 15–30 s, even 90–120 s. They don't agree, and none of them cite data.

**House rules for this channel (all [Opinion])**
- Each list item gets at least one new visual "beat" (new graphic, zoom/pan, diagram step) about every 5–10 s while the narrator is talking. Static frames longer than about 15 s are a defect unless a diagram is being built step by step.
- Every item boundary is a strong visual reset: number/title card plus a change of layout or background.
- Motion should follow the narration (show the thing being described). Don't add random motion just to fill a quota.
- Check real retention graphs after publishing ([YouTube Help](https://support.google.com/youtube/answer/9314415)) and adjust. Our own dips matter more than blog intervals.

---

## 2. On-screen text

**Size and contrast**
- Contrast: at least **4.5:1** for normal text and **3:1** for large text (≥18 pt, or ≥14 pt bold) under WCAG SC 1.4.3. Very thin fonts may need more contrast than that ([W3C WCAG 2.2 Understanding 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)). WCAG was written for web content, so we use it as a proxy for video.
- **[Opinion]** At 1080p, body text ≥ 40 px and titles ≥ 72 px, because many viewers watch on phones. Use a solid or semi-opaque backing box behind text over busy imagery.

**Safe areas**
- ITU-R BT.1848 gives an action-safe margin of 3.5% and a graphics-safe margin of 5% from each frame edge ([ITU-R BT.1848-1 PDF](https://www.itu.int/dms_pubrec/itu-r/rec/bt/R-REC-BT.1848-1-201510-I!!PDF-E.pdf); EBU R95 describes the same two-area concept: [EBU R95](https://tech.ebu.ch/docs/r/r095.pdf)). At 1920×1080, 5% is about 96 px left/right and 54 px top/bottom.
- **[Opinion]** Keep the bottom-right corner clear in the last 5–20 s if we use end screens, and don't put key text in the bottom ~15% where the YouTube player controls and captions overlay it. **[Unverified]**: we found no official pixel spec for player-UI overlap.

**Duration on screen (reading speed)**
- Netflix English subtitles: max **20 characters/second** for adult programs, max 42 characters per line, max 2 lines ([Netflix Timed Text Style Guide](https://partnerhelp.netflixstudios.com/hc/en-us/articles/217350977-English-USA-Timed-Text-Style-Guide)). Minimum event 20 frames (~0.8 s), with a minimum gap of 2 frames between events ([Netflix Subtitle Timing Guidelines](https://partnerhelp.netflixstudios.com/hc/en-us/articles/360051554394-Timed-Text-Style-Guide-Subtitle-Timing-Guidelines)).
- Rule: `min_seconds_on_screen = max(0.8, characters / 20)`. **[Opinion]** Add about 1 s for titles/cards, since viewers also have to read the visual.

**Don't duplicate narration**
- **[Opinion]** Apart from captions, on-screen text should be **keywords, names, numbers, formulas**, not the narration sentence word for word. Reading and listening to the same sentence at different speeds competes for attention.

**Item number / title cards (list videos)**
- **[Opinion]** Every item opens with a card: `#N / Total` plus the item name, on screen ≥ 2 s (above the reading-speed floor). Keep the item name small in a corner for the rest of the segment so viewers who jump in from a chapter know where they are. Use the same card design throughout the video.

**Burned-in captions vs. YouTube closed captions**
- Closed captions can be shown or hidden by the viewer. Open (burned-in) captions are always displayed and can't be turned off. Captions should include the non-speech audio needed to understand the content ([W3C WAI Captions](https://www.w3.org/WAI/media/av/captions/)).
- YouTube says captions serve deaf/hard-of-hearing viewers and other-language viewers. You can upload a timed caption file or a transcript to auto-sync, but YouTube does not recommend auto-sync for videos **over an hour** or with poor audio ([YouTube Help: add subtitles & captions](https://support.google.com/youtube/answer/2734796)).
- **Rule:** always upload a timed caption file (SRT/VTT generated from the TTS script and timings). Our long videos often run past 1 h, so don't rely on auto-sync. The project memory requires burned-in captions on every video **[house rule]**. Burned-in captions don't replace an uploaded closed-caption track, because the CC file can be searched, styled, and translated by viewers.

---

## 3. Sound effects and music

**SFX ([Opinion] throughout; no authoritative frequency standard found)**
- Use SFX for item transitions (a soft whoosh or tick on the title card) and for reveals (answer or paradox twist). Use the same 2–4 sounds throughout the video. Don't put a sound on every motion.
- In a 60-min video with 50+ items, a loud transition sound gets tiring. Keep transition SFX short (<0.5 s) and quieter than the voice, and vary pitch/sample a little.

**Music beds under narration**
- Accessibility benchmark: non-speech background sound **at least 20 dB below** speech (W3C Technique G56, which supports WCAG SC 1.4.7 AAA) ([W3C G56](https://www.w3.org/WAI/WCAG21/Techniques/general/G56.html)).
- Production practice varies. A Mubert blog says Audacity's ducking default is about 12 dB and calls it "not a law of physics" ([Mubert](https://mubert.com/blog/?p=6609)). **[Opinion]** House default: music bed about 18–20 dB below the voice (measure short-term LUFS of voice vs. bed), ducked further during dense explanations.
- **[Opinion]** Avoid vocal music under narration. Change the music track or energy every ~10–15 min, or at section breaks, so it doesn't become a monotonous loop.

**Licensing**
- YouTube Audio Library music and SFX are **not claimed through Content ID**, and Partner Program creators can monetize videos that use them. Creative Commons tracks need attribution in the description; "Attribution not required" tracks don't ([YouTube Help: Audio Library](https://support.google.com/youtube/answer/3376882)). YouTube's page does not address using them off YouTube.
- Content ID claims can block a video, monetize it for the claimant, or track it. Fixes include muting/trimming or **replacing audio with an Audio Library track**. A claim is not a copyright strike ([YouTube Help: Content ID claims](https://support.google.com/youtube/answer/6013276)).
- **Rule:** for every music/SFX file, keep a record of its source and license in the project. Use only Audio Library or properly licensed assets.

---

## 4. Audio loudness targets

**What YouTube officially says:** we found **no** YouTube help page that publishes a loudness target. Treat every specific number below as non-official for YouTube.

- **[Unverified] / widely reported:** YouTube normalizes playback to about **−14 LUFS** integrated, changed in 2019 from an earlier non-LUFS reference ([Production Advice](https://productionadvice.co.uk/youtube-loudness/), which cites a MeterPlugs report). The "Content loudness" value in Stats for Nerds shows the offset from YouTube's reference ([Production Advice: Stats for Nerds](https://productionadvice.co.uk/stats-for-nerds/)). **[Unverified]** Practitioner blogs and forums (e.g. results such as [frame.io guide](https://workflow.frame.io/guide/loudness-for-youtube), which we did not open in full) say YouTube turns loud videos **down** but doesn't turn quiet ones up. If that's true, uploading much quieter than −14 just plays back quieter.
- **Authoritative standards:**
  - EBU R128 (broadcast): −23 LUFS programme loudness, **max true peak −1 dBTP**, measured per ITU-R BS.1770 ([EBU R128 PDF](https://tech.ebu.ch/docs/r/r128-2014.pdf)).
  - AES TD1008 (online streaming): speech and "assorted" content distribution loudness **−18 LUFS** (dialog-gated where measurable) ([Production Advice on TD1008](https://productionadvice.co.uk/td1008/)).
- **House target ([Opinion], based on the above):** integrated **−14 LUFS ±1** (match the reported YouTube reference), true peak **≤ −1 dBTP** (R128 ceiling), measured with a BS.1770 meter, e.g. `ffmpeg -af loudnorm=I=-14:TP=-1:LRA=11` then verify with `ebur128`. Keep loudness range modest (TTS is naturally consistent).
- **Dialogue intelligibility:** voice is always the loudest element. Music bed ≥ 18–20 dB below (see §3). Avoid heavy reverb on TTS, and put a high-pass filter on music beds where they clash with the voice **[Opinion]**.

---

## 5. Chapter markers (official rules)

From [YouTube Help: video chapters](https://support.google.com/youtube/answer/9884579):
- The first timestamp must be **00:00**.
- At least **3** timestamps, in ascending order.
- Each chapter must be at least **10 seconds** long.
- Automatic chapters are on by default for new uploads. Manual chapters in the description override them. Chapters won't show on channels with active strikes or on content that may be inappropriate for some viewers.

**Why they suit list videos [Opinion]:** one chapter per item = natural navigation, viewers can jump to items they care about, and the item cards line up with the chapter boundaries. **Rule:** generate the description timestamps from the same timing data that places the title cards, so they stay in sync. With 50+ items, check that every item is ≥ 10 s. Merge micro-items if needed.

---

## 6. Render / upload specs (official)

From [YouTube Help: recommended upload encoding settings](https://support.google.com/youtube/answer/1722171):
- **Container:** MP4, no edit lists, moov atom at front (fast start).
- **Video:** H.264 High Profile, progressive, 2 consecutive B-frames, closed GOP of half the frame rate, CABAC, variable bitrate, 4:2:0.
- **Frame rate:** same as source/composition (24, 25, 30, 48, 50, 60 common).
- **Bitrate (SDR):** 1080p: 8 Mbps (24–30 fps) / 12 Mbps (48–60 fps). 4K: 35–45 Mbps / 53–68 Mbps.
- **Audio:** AAC-LC (or Opus), stereo, **48 kHz**.
- **Color:** BT.709 (SDR). **Aspect:** 16:9 standard.
- **[Opinion]** For Remotion: render 1920×1080 at 30 fps, H.264, CRF-based output at or above 8 Mbps, audio AAC 48 kHz, plus `+faststart`.

---

## Sources disagree

- **Visual change interval:** blogs say 5–7 s, 10–15 s, 10–20 s, 15–30 s, 30–60 s, 90–120 s ([Pixflow](https://pixflow.net/blog/?p=93140) alone lists several). YouTube publishes none ([YouTube Help](https://support.google.com/youtube/answer/9314415)).
- **Loudness target:** reported YouTube reference −14 LUFS ([Production Advice](https://productionadvice.co.uk/youtube-loudness/)) vs. AES TD1008 −18 LUFS for speech ([Production Advice TD1008](https://productionadvice.co.uk/td1008/)) vs. EBU R128 −23 LUFS broadcast ([EBU](https://tech.ebu.ch/docs/r/r128-2014.pdf)). Earlier YouTube reference was reportedly about −13 and not in LUFS. Telos describes TD1008 as using −17 LUFS for real-time mixed speech/music ([Telos](https://docs.telosalliance.com/docs/understanding-loudness-for-streaming-audio)).
- **Music under voice:** W3C says ≥ 20 dB ([W3C G56](https://www.w3.org/WAI/WCAG21/Techniques/general/G56.html)). Common ducking defaults are about 12 dB ([Mubert](https://mubert.com/blog/?p=6609)).
- **Safe-area numbers:** ITU BT.1848 uses 3.5%/5% margins, while SMPTE RP 2046-2 uses a 90% title-safe area (5% per side) ([SMPTE RP 2046-2](https://pub.smpte.org/latest/rp2046-2/rp2046-2-2009.pdf)). Older 4:3 practice used a 10% margin.

---

## Pre-render / pre-upload checklist

**Picture**
- [ ] No static frame > ~15 s; a new visual beat every ~5–10 s per item **[Opinion]**
- [ ] Every item has a `#N / Total` + name card ≥ 2 s; card style consistent
- [ ] All text inside 5% graphics-safe margin; key text out of bottom ~15%
- [ ] Text contrast ≥ 4.5:1 (≥ 3:1 for large text); text size readable on phone
- [ ] Every text element on screen ≥ max(0.8 s, chars/20)
- [ ] On-screen text = keywords, not narration duplicates (captions excepted)
- [ ] Burned-in captions present (house rule), ≤ 2 lines, ≤ 42 chars/line

**Audio**
- [ ] Integrated loudness −14 LUFS ±1; true peak ≤ −1 dBTP (BS.1770 meter)
- [ ] Music bed ~18–20 dB below voice; no vocal music under narration
- [ ] SFX limited to transitions/reveals, consistent set, not fatiguing
- [ ] Every music/SFX asset is Audio Library or licensed; license log updated; CC attributions copied to description

**Render**
- [ ] MP4 H.264 High, 4:2:0, BT.709, faststart, frame rate = composition
- [ ] 1080p ≥ 8 Mbps (30 fps) / 12 Mbps (60 fps); AAC 48 kHz stereo
- [ ] Watch first 30 s, all item transitions, and the final 20 s at full res

**Upload**
- [ ] Description chapters: start at 00:00, ≥ 3, ascending, each ≥ 10 s, synced to item cards
- [ ] Upload timed SRT/VTT caption file (don't rely on auto-sync for > 1 h videos)
- [ ] After 1–2 days, review retention key moments and note dips for the next video
