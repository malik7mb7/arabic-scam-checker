# Changelog

All notable changes to arabic-scam-checker are listed here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.1.1] - 2026-12-11

### Fixed

- Ordinary domains are no longer reported as brands: `cloud.com`, `pcloud.com` and `apply-now.com` (Apple), `pineapple.com` and `applebees.com` (Apple), `sanadak.com` (Sanad) and `cab-booking.com` (Cairo Amman Bank). Spelling distance is now measured on the letters as written, only for names of 6 letters or more, and only with the same first letter. Inside a longer word, a brand name counts only next to a hyphen or digit or joined to a word such as `secure`, `login` or `my`. The name `cab` was removed from Cairo Amman Bank.
- Official country sites added: Amazon Egypt, United Kingdom, Germany, France and India; Arab Bank and Bank of Jordan country sites listed on their main websites.
- The exact name of a brand under an ending that is not on the list (such as `dhl.com.sa`) now gets the new finding `brand-other-ending`, which says that the ending is not on this tool's list, instead of saying that the site is not the official address.

### Changed

- arabic-kit is now v0.1.2 from GitHub, and `package-lock.json` pins its commit. CI uses `npm ci` and also runs on macOS.
- The command line file is executable.

## [0.1.0] - 2026-12-11

### Added

- `check(message)`: offline check of an SMS or WhatsApp message in Arabic (formal and dialect), Arabizi or English, with the reasons in formal Arabic and English.
- 19 message rules: code and password requests, card details, blocked accounts, data updates, urgency, threats, prizes, parcels, fines, new numbers, money requests, money sent by mistake, jobs, investments, grants, links and organization names.
- Link checks without opening links: look-alike and typo domains of regional banks, government portals, couriers and apps, brand names inside other domains, fake government addresses, mixed scripts, punycode, shorteners, IP addresses, `@` tricks (including `\@` and `#@`), country endings in the middle of an address, services where anyone can publish a page (`wa.me`, `paypal.me`, `github.io`), app downloads and cheap domain endings.
- Text tricks: hidden characters inside words (including variation selectors and tag characters), direction overrides and embeddings, styled letters, mixed-script words, terminal control codes. Spaced letters (`c o d e`) and digits used as letters (`c0de`) are read as words.
- Terminal safety: control characters never reach the command line output, and links in the evidence are defanged.
- `checkLink`, `extractLinks`, `defang`, `refang` and other helpers.
- Command line tool with `--json`, `--lang` and `--file`.
