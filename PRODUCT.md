# Product

<!-- impeccable:product-schema 1 -->

## Platform

android

## Users

One person: the owner, using it on their own Samsung (Android 14, One UI 6) to control their own social-media use.
They open it to set rules, start focus sessions, and, most often, meet it at the moment they open a blocked part of
a social app out of habit.

## Product Purpose

Stops mindless scrolling without deleting the social apps. Instead of blocking whole apps, it blocks the
time-wasting sections inside Instagram, TikTok, Facebook (+ Messenger), X and LinkedIn, and runs Pomodoro focus
sessions (60 min work blocks everything, 5 min break blocks nothing). Success: the owner scrolls less and stays
in control, without feeling locked out of messages they need.

## Positioning

Friction in the owner's own words. Every block carries a note saying why they blocked it, and that note is shown
back at the moment they are about to give in (on the block screen, and before any block can be switched off).

## Operating Context

- Normal mode: per-section rules that stay on until changed.
- Focus sessions: Work / Break cycles with a pinned notification countdown; rules are locked while a session runs.
- Every way out costs a short deliberate wait (10 s): turning a block off, "Let me in for 5 min", ending a session early.
- History: a plain list of unblocks, bypasses and sessions.
- Setup needs Android permissions (notifications, restricted settings, Accessibility, battery), explained step by step.

## Capabilities and Constraints

- Android only, sideloaded personal build; React Native (Expo) screens + a native Kotlin blocker.
- Section detection can break when the social apps update.
- No accounts, cloud, stats dashboards, streaks or gamification.
- Design and implementation spec: `docs/superpowers/specs/2026-12-04-focus-blocker-design.md`.

## Brand Commitments

- Name: Focus Social.
- Owner's direction: few cards, few icons.

## Evidence on Hand

No real usage data, notes or history yet; prototypes use clearly made-up sample content.

## Product Principles

- The owner's own words do the persuading; the app stays quiet around them.
- Friction is short and fair: a wait, never a lockout or a lecture.
- Everything important is visible at a glance: what is blocked right now, and why.
- Useful parts of social apps stay usable.
