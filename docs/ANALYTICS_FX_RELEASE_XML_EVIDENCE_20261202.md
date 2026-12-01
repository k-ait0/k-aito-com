# FRB release XML and encrypted evidence follow-up — 2026-12-02 JST

## Actual recovery and checks

The four existing encrypted archives were found in the current local conversation attachment mount. No key access, decryption, publication, transfer to GitHub, or new market observations.

| Archive | Bytes | SHA256 of ZIP | Local check |
|---|---:|---|---|
| K_Aito_Analytics_Fed_H10_Encrypted_13825223543.zip | 96555 | f6f059776d24587acb106cdba56a4e2046bb37e19fcbad7b9d7c156f988d78ba | CRC + declared ciphertext hash/length match |
| K_Aito_Analytics_Fed_DDP_Candidate_Encrypted_13826880503.zip | 2074189 | c70de121f3f12a174ec6d6b286bf1b66630b112c6110c5d141417aaa2 | CRC + declared ciphertext hash/length match |
| K_Aito_Analytics_JP_CPI_Encrypted_13824913073.zip | 99210 | 48a79cddcb5b7364af6bb35138aadbb8e8c4c27879ba3df2b1c50f15e199db28 | CRC + declared ciphertext hash/length match |
| K_Aito_Analytics_CPI_2025_3DP_Encrypted_20261113.zip | 169555 | d65dab15b874f01c0980f001899e4327058d82128c97f698b02ad1a94e7750cb | CRC + length only; no declared ciphertext hash |

All four have a single JSON envelope, decodable Base64 ciphertext, 12-byte nonce/IV and 16-byte GCM tag. These checks are not authenticated decryption, external trust verification or proof that historical plaintext is present and correct. Three envelopes' self-declared ciphertext hashes match their contents; the fourth has no declared ciphertext hash. Existing owner-side restoration records are separate and not repeated. The old FX provenance hash discrepancy remains open.

## Release XML candidate route

Official Board DDP notice (https://www.federalreserve.gov/data/data-download-fred-information.htm) and H.10 release landing page confirm transition to release-page XML. Following the actual XML link returned application/x-zip-compressed, which the web reader cannot process; local direct DNS resolution also failed. No new release ZIP bytes were obtained. Do not infer ZIP member names or SDMX format from the URL. Keep existing active H10 and old DDP draft unchanged.

Added `scripts/audit-analytics-fed-release-xml.py`, Git blob ff33e78aac15ed3935c55a24ce296d09794247d5. It checks externally supplied release ZIP SHA, fixed original HTML SHA, explicit XML member, exact daily JPY series metadata, dates and decimal ND handling, 7005 day equality including missing/extra dates, 14570 frozen daily rows, 670 complete monthly levels, cutoff at 2026-10. Only aggregate metadata emitted; all execution and rights gates false. It checks parity with the fixed HTML, not 1971–1999 value parity with the old DDP original. The latter still requires restored DDP original, canonical reconstruction and comparison; no silent acceptance.

Local Python compilation and synthetic QA: 22/22 pass; exact source blob matches the committed source. Test blob 49502447085b4d4e545c4719c87c445a24ae8bff. Synthetic fixture mirrors counts/calendar, NOT historical FX values; pin substitution occurs only inside test process. Actual release ZIP layout/format, current original comparisons, historical pre-2000 original parity, rights and adoption remain unverified.

Run locally after obtaining authorized private source bytes and a separately pinned capture receipt:
```
python scripts/test-analytics-fed-release-xml.py
python scripts/audit-analytics-fed-release-xml.py --release-zip PATH --release-sha256 PIN --xml-member ACTUAL_MEMBER --active-html FIXED_ORIGINAL_PATH
```
Do not run from the repository with private evidence or export raw values. No public site/engine/workflow change. Preserve all existing source locks.
