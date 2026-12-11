# Changelog

All notable changes to arabic-scam-checker are listed here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- `check(message)`: offline check of an SMS or WhatsApp message in Arabic (formal and dialect), Arabizi or English, with the reasons in formal Arabic and English.
- 19 message rules: code and password requests, card details, blocked accounts, data updates, urgency, threats, prizes, parcels, fines, new numbers, money requests, money sent by mistake, jobs, investments, grants, links and organization names.
- Link checks without opening links: look-alike and typo domains of regional banks, government portals, couriers and apps, brand names inside other domains, fake government addresses, mixed scripts, punycode, shorteners, IP addresses, `@` tricks (including `\@` and `#@`), country endings in the middle of an address, services where anyone can publish a page (`wa.me`, `paypal.me`, `github.io`), app downloads and cheap domain endings.
- Text tricks: hidden characters inside words (including variation selectors and tag characters), direction overrides and embeddings, styled letters, mixed-script words, terminal control codes. Spaced letters (`c o d e`) and digits used as letters (`c0de`) are read as words.
- Terminal safety: control characters never reach the command line output, and links in the evidence are defanged.
- `checkLink`, `extractLinks`, `defang`, `refang` and other helpers.
- Command line tool with `--json`, `--lang` and `--file`.
