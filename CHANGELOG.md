# Changelog

**English** · [Español](CHANGELOG.es.md)

Format based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versioning follows [SemVer](https://semver.org/).

## 0.4.0 - new name and stronger security

### Security
- A person's name is also hidden when it appears without accents ("GARCIA LOPEZ, MARIA"). So are identity numbers without their letter, more passport formats, and addresses and emails written in other ways.
- A document built for it can no longer block the server or exhaust its memory: there are limits on size, pages, text and decompression, and whatever exceeds them is left for manual reading.
- Hidden instructions: detected in more languages, split across lines, with spaced or Cyrillic letters, in hidden Word text and in more invisible characters, which no longer reach Claude. The job offer is always checked, also when loaded with the button.
- Nationality, sex, marital status, children and place of birth are hidden too, so they cannot influence the reading, and so is the name of whoever signs.
- "Check" warns in every task, not only with CVs, when it cannot find the person's name or is unsure of it.
- Claude's main conversation no longer receives document text, or the job offer without delimiters.
- Praise ("ideal candidate") is rejected on saving, just like rejection language.
- The report carries a security policy (CSP): the browser runs no foreign code and makes no requests.
- In blind mode, the report's warnings no longer show file names.
- The "Check" warnings Claude receives when working without the panel no longer include file names.
- On Windows, opening a folder with "&" in its name can no longer run another command.
- A process folder cannot be the input folder itself or a link leading outside it, and copies of documents are readable only by the user.
- A warning if the working folder seems to be synchronised with the cloud.
- Development tools updated (pnpm, Vitest, Tailwind) and Dependabot.

### Fixed
- Long documents (from about 20 pages) did not reach the reader and stayed pending. They are now read in parts, and the server accepts no result until every part has been delivered.
- Names are detected in more layouts: next to the job title, "Currículum de…", on two lines or in a table, in two columns, and in Catalan, Galician and Basque.
- A document with a very long name, or one starting with a dot, is no longer rejected or lost.
- Subfolders and hidden documents, which are not read, now produce a warning. The report no longer offers the text of a document that could not be read.
- A damaged process file does not stop the others from being listed.

### Changed
- The plugin is now called `kaizen-rrhh` (previously `rrhh`) and is installed with `kaizen-rrhh@kaizen-rrhh`. The panel still opens with `/rrhh`. Existing installs move to the new name after updating the marketplace and restarting Claude Code.
- The plugin has its own README, licence and icon, for Anthropic's directory.
- Recipes are loaded only once, and PDFs no longer stay in memory after being read.

## 0.3.1 - first public version

### Changed
- The project is now called **Kaizen RRHH** (previously `lean-rrhh`). The plugin is installed with `rrhh@kaizen-rrhh` and the working folder is `Documentos/kaizen-rrhh`.
- The licence changes from Apache-2.0 to **AGPL-3.0-only**. Every report links to the source code.
- The documentation is in English and Spanish.

### Added
- "Check contributions" recipe (general scheme, 2026), with the calculation in code.
- Defence against hidden instructions in documents and in the job offer (ADR 0007).
- Dragging CVs and the job offer into the chat with the panel open: they are saved in the process and the message does not reach Claude.
- Third-party licence notices in the package and in the report, and CI on Linux and Windows.
- The report shows the categories of sensitive data in each document and the other professional data in a CV.

### Fixed
- Hiding data recognises more formats (identity documents, phones, dates, addresses, IBAN, Social Security numbers, parts of the name) and does not hang on text crafted to block it.
- With the panel open, a dragged document does not reach Claude even if saving fails or there is text next to it. Previously the filter did nothing in versions of Claude Code that mark the origin of each message.
- The titles of the panel and of each task are visible again in the terminal.
- Two documents with the same name no longer overwrite each other when imported.
- Unreadable or unsupported files appear in the report for manual reading.
- A document cannot read or change someone else's: identifiers cannot be guessed and saved readings are not withdrawn.
- "Todo cuadra" (everything matches) only appears if all the employee's contributions are there and there are no warnings.
- A date such as "05/10/2025" is no longer mistaken for a mark out of 10.
- Work-study training contracts and part-time work: it warns instead of calculating with rules that do not apply to them.
- New files and folders are readable only by the user.

## 0.3.0 - internal version

### Changed
- The interface is the `/rrhh` panel (a mod of the plugin) next to the chat: five steps, the buttons call the server directly and Claude starts reading without going through the message box. Header, figures and progress drawn in SVG.
- Documents are added from the panel with the system file picker (or by opening the process folder), and the job offer can be loaded from a file; an `oferta.*` file in the folder is used as the job offer.
- New tools: `listar_carpetas` (for everyone), `crear_carpeta`, `importar_documentos`, `leer_oferta_de_fichero`. `abrir_lanzador`, `abrir_informe` and `datos_informe` are removed.
- The MCP App launcher is removed. Skills and reader always answer in Spanish.

## 0.2.0 - internal version

### Changed
- Everything inside Claude: no API key, Docker or Postgres. Claude reads the documents with the user's plan, shared among `lector-rrhh` subagents.
- Local MCP server in TypeScript, packaged as an MCPB inside the plugin; data in the user's documents folder.
- Five-step launcher with trial, confirmation and progress that lets the user continue if Claude stops.
- The report also opens as an MCP App inside the conversation (`abrir_informe`).
- `procesar` skill and `lector-rrhh` subagent; recipes with a summary and a position in the launcher.
- The Python server with the Batches API is removed.

## 0.1.0 - internal version

### Added
- Repository structure, Apache-2.0 licence and base documentation.
- `rrhh` plugin with the commands `/rrhh:empezar`, `/rrhh:cv`, `/rrhh:extraer` and `/rrhh:documentos`.
- MCP server with recipes, data hiding, batch engine, pilot, cost estimate and HTML reports.
- "Batch launcher" MCP App (`abrir_lanzador`): choose, check, try, confirm the cost and follow the progress inside the conversation.
- Report interface in React + TypeScript + Tailwind (pnpm, Vite), compiled into a single HTML file; multi-stage build in Docker.
- Principles tests: schemas without assessment, rejection language, order of arrival and an MCP server that does not sort.
- Synthetic data: one job offer and 5 CVs.
