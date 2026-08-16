# PitGuard — Demo Day Checklist

Run through this the night before and again 15 minutes before you're on.

## The night before

- [ ] `npx expo start` once on the demo phone's network to confirm the QR-code
      path still works, or better: install a standalone build (`eas build`)
      so there's no dev-server dependency on stage.
- [ ] Full demo run-through, twice back-to-back, using **Full reset to t=0**
      between runs — confirms no state carries over.
- [ ] Confirm the phone's Expo Go / installed build is the current version
      (uninstall and reinstall if in doubt).
- [ ] Charge the phone to 100%. Bring the cable anyway.
- [ ] Record the backup video (see below) and save it somewhere reachable
      without the internet (Photos app / local file), not just a cloud link.

## 15 minutes before

- [ ] **Airplane mode ON.** This is the actual demo condition — verify the
      scenario still plays and Evacuate still fires with zero connectivity.
- [ ] Volume up, ringer/silent switch OFF silent (so the siren is audible).
- [ ] Brightness up, auto-lock timeout set long (Settings → Display →
      Auto-Lock → 5 min or Never for the duration of the demo).
- [ ] Do Not Disturb ON, so an incoming call doesn't interrupt the takeover.
- [ ] App pre-warmed: launch it once, sign in, background it. Cold-start
      lag (if any) happens before you're on stage, not during.
- [ ] Scenario reset to t=0 via Demo Control ("Full reset to t=0").
- [ ] Walk to Role Select and confirm the logo long-press still opens Demo
      Control (this is your only way back in once you sign in and start the
      timeline moving — see root README's demo script for the exact taps).
- [ ] Backup video open and ready to play (see root README) in case the live
      device fails.

## If something goes wrong on stage

- **Frozen/unresponsive**: force-quit and relaunch — cold start to
  role-select is near-instant, and the reset-on-demand design means you
  lose at most a few seconds, not the demo.
- **Evacuate didn't fire on cue**: open Demo Control (logo long-press from
  Role Select) and use **Force Tier → EVACUATE** directly — same takeover,
  skips the countdown.
- **Anything else**: cut to the backup video. Judges forgive a video far
  more readily than a stalled live demo.

## Backup video

- [ ] Recorded, under 90 seconds, matches the demo script in the root
      README.
- [ ] Stored in the repo (or wherever the team keeps demo-day assets) and
      reachable without internet on demo day.
