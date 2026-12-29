---
title: "Security policy"
description: "How to report a vulnerability in private and what Kaizen RRHH protects."
---

Kaizen RRHH handles personal data of applicants and employees. A flaw here can expose someone's CV or payslip, so we take reports seriously.

## Reporting a vulnerability

**Do not open a public issue, pull request or discussion.** Use either of these:

1. **GitHub** (preferred): the *Security* tab of the [repository](https://github.com/Lean-Improvements/kaizen-rrhh/security) → *Report a vulnerability*.
2. **Email**: `security@leanimprovements.es`.

Tell us what happens, how to reproduce it, its impact and the version you used. English and Spanish are both fine. **Never attach real documents**: reproduce the problem with made-up data.

We reply within 5 working days, keep you informed while we fix it, and credit you in the release notes if you wish. Please give us a reasonable time to publish the fix before disclosing it.

## Supported versions

Only the latest published version receives fixes.

## What matters most

- Identifying data reaching Claude without being hidden.
- A document reading or changing another person's document or result.
- A CV or job offer that makes the AI perform actions outside its task.
- Reading or writing files outside the working folder.
- A report that sends data out or runs code hidden in a document.

## What it protects and what it does not

| Risk | What Kaizen RRHH does | What it does not cover |
|---|---|---|
| Claude receiving identifying data | Hides name, contact details, identity documents, age, address, nationality, sex and family situation by patterns before handing over the text | An unusual format can slip through, names above all: "Check" warns when it finds none. Employers, job titles and studies stay in the text and may identify someone |
| A dragged document reaching Claude without being hidden | With the `/rrhh` panel open, the message is stopped even if saving fails | If the panel has not been opened, a file dragged into the chat reaches Claude as it is |
| Hidden instructions in a CV or job offer | The document is delivered as data between random delimiters, the person is warned, and the reader has only three tools and does not know the identifiers of other documents | There is no complete defence against this: check the documents marked with the warning |
| Someone else reading the files | New folders and files are readable only by your user (Linux and macOS) | **They are not encrypted.** Turn on disk encryption (BitLocker, FileVault or LUKS). On Windows, your folder's permissions apply |
| A document built to block the computer | Limits on size (25 MB), pages, text and decompression. Whatever exceeds them is left for manual reading | A very complex PDF can take a while to read |
| Leaks when sharing a report | The report makes no external requests, and its security policy (CSP) stops the browser from making any or running foreign code | The HTML contains the full document and the personal data, **even in blind mode**, which only changes what is shown |

The server is local, talks to Claude over stdio and opens no ports.

## Good practice

- Do not use a working folder synchronised with OneDrive, Google Drive or similar.
- Do not open the same process in two Claude windows at once: there is no locking between them.
- When you close a process, follow the deletion steps in [privacy and GDPR](/kaizen-rrhh/en/uso/privacidad-rgpd/#retention-and-deletion).
