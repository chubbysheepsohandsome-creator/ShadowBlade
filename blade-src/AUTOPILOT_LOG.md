# Autopilot log

- 2026-12-02 (manual session) source and tests added for the nightly autopilot.
- 2026-12-02 02:30 (manual) v7: open-world bounty board (3 daily bounties, payout banked) + random ambush events.
- 2026-12-02 04:48 (autopilot) v8: new 雪岭 side quest s6「雪岭的笛声」— deserter NPC 逃兵·十藏 (x13330, by the 雪岭 shrine, with a campfire) asks for his brother's flute; it appears (light pillar + tracker hint) at x14740 only after 雪女·白雪 is slain; returning it plays a soft pentatonic flute phrase and grants 灵符上限 +1 (saved as world.emB) + 800 魂玉. Gates: sbfull/sbprog/sbfix pass, no overlap, no pageerror; new tests/sbq6.py checks the quest on 3 phone sizes. Note: build needs `pip install brotli` for woff2. World pickups at ground level can sit behind the 奥义/药 buttons on SE — candidate for a future run.
